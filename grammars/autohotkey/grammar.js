/**
 * @file A small grammar of AutoHotkey, versions 1 and 2
 * @license MIT
 */

// xo writes this grammar from the documentation of AutoHotkey 1.1 and 2.0,
// for the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. A file
// is a list of lines, because the start of a line gives a meaning to the
// text after it. A line can hold a hotkey, a hotstring, a directive, a
// label, a command or a statement. A statement is a list of items:
// keywords, names, members, calls, literals, operators and groups in
// parentheses or brackets. A brace is an item too, so a block is not a node.
//
// The two versions share the grammar. In version 1, a name at the start of
// a line with a comma after it is a command, as in MsgBox, Hello. So is a
// name with = after it, as in name = text. The text of a command has no
// quotes. It is a list of nodes text, with a variable in signs %, such as
// %name%, an escape sequence, or an expression after a sign % and a space.
// A command with no comma, as in Send {Enter}, is a list of items.
//
// The lines between a line that starts with ( and a line that starts with )
// are one node continuation_section, when no ) is on the first line.
//
// A keyword is a token in any case, as in AutoHotkey. It is a node keyword,
// which holds an anonymous node with the name of the keyword. A call is a
// name with ( right after it, with no space. A string is in double quotes,
// or in single quotes as in version 2. It ends at the end of the line when
// it has no closing quote. The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'And', 'As', 'Break', 'ByRef', 'Case', 'Catch', 'Class', 'Continue',
  'Default', 'Else', 'Extends', 'Finally', 'For', 'Global', 'Gosub', 'Goto',
  'If', 'In', 'Is', 'Local', 'Loop', 'New', 'Not', 'Or', 'Return',
  'Static', 'Switch', 'Throw', 'Try', 'Until', 'While',
];

// The names of the keys that a hotkey can hold are words, or one sign.
const KEY = choice(/[A-Za-z0-9_À-ɏ]+/, /`?[^\sA-Za-z0-9_:`]/);

/**
 * Returns a regular expression that matches word in any case.
 *
 * @param {string} word
 */
function anyCase(word) {
  let pattern = '';
  for (const c of word) {
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    pattern += lower === upper ? c : `[${lower}${upper}]`;
  }
  return pattern;
}

/**
 * Returns a keyword: a token that matches word in any case, as an
 * anonymous node with the name word.
 *
 * @param {string} word
 */
function kw(word) {
  return alias(new RegExp(anyCase(word)), word);
}

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty, and it can hold line breaks.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(
    repeat($._newline),
    optional($.element),
    repeat(seq(',', repeat($._newline), optional($.element))),
  );
}

module.exports = grammar({
  name: 'autohotkey',

  extras: $ => [
    /[ \t\r\f\uFEFF\u00A0]/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _newline: _ => /\n/,

    _line: $ => choice(
      seq($.hotkey, optional($._body)),
      seq($.hotstring, optional(choice($.replacement, $._body))),
      $.label,
      seq($.key, $.statement),
      $._body,
    ),

    _body: $ => choice(
      $.directive_line,
      $.command,
      $.assignment,
      $.statement,
      seq($.continuation_section, optional($.statement)),
    ),

    // A hotkey, such as ^!n::, a & b:: or ~LButton up::.
    hotkey: _ => token(prec(1, seq(
      /[~*$<>^!+#]*/,
      KEY,
      optional(seq(/[ \t]+&[ \t]+~?/, KEY)),
      optional(/[ \t]+[uU][pP]/),
      /[ \t]*::/,
    ))),

    // A hotstring, such as ::btw:: or :*?:btw::, and the text after it.
    hotstring: _ => /:[A-Za-z0-9*? \t-]*:([^:\n]|:[^:\n])+::/,

    replacement: _ => /([^\s{;]|\{[ \t]*[^\s;])[^\s]*([ \t]+[^\s;][^\s]*)*/,

    // A label, such as Start:. A name and a colon with an item after them
    // are the key of an object on many lines.
    label: $ => seq(field('name', $.identifier), alias($._colon, ':')),

    key: $ => seq(field('name', $.identifier), alias($._colon, ':')),

    _colon: _ => token(prec(1, ':')),

    // A directive, such as #Include lib.ahk. Its arguments are plain text,
    // but #If and #HotIf take an expression.
    directive_line: $ => choice(
      seq($.directive, optional($._text_arguments)),
      seq(alias($._directive_if, $.directive), optional($.statement)),
    ),

    _directive_if: _ => /#([iI][fF]|[hH][oO][tT][iI][fF])/,

    directive: _ => /#[A-Za-z_]+/,

    // A command of version 1, such as MsgBox, Hello %name%.
    command: $ => seq(
      field('name', choice($.identifier, $.keyword)),
      alias($._command_comma, ','),
      optional($._text_arguments),
    ),

    _command_comma: _ => token(prec(1, ',')),

    // An assignment of version 1, such as name = some text.
    assignment: $ => seq(
      field('name', $.identifier),
      alias($._assign, $.operator),
      optional($._text_arguments),
    ),

    _assign: _ => token(prec(1, '=')),

    // The arguments of a command. Only a comma can come after an expression,
    // so that the text after a sign of the expression is not plain text.
    _text_arguments: $ => choice(
      seq($._text_argument, repeat(seq(',', optional($._text_argument)))),
      repeat1(seq(',', optional($._text_argument))),
    ),

    _text_argument: $ => choice(
      $.forced_expression,
      repeat1(choice(
        $.text,
        alias($._text_number, $.number),
        $.escape_sequence,
        $.variable_reference,
      )),
    ),

    // A list of words. A semicolon after white space starts a comment.
    text: _ => token(prec(-1, choice(
      /[^\s,%`;][^\s,%`]*([ \t]+[^\s,%`;][^\s,%`]*)*/,
      '%',
    ))),

    _text_number: _ => /-?([0-9]+(\.[0-9]+)?|0[xX][0-9a-fA-F]+)/,

    // An expression in the text of a command, as in MsgBox, % a + b. It ends
    // at a comma.
    forced_expression: $ => prec.right(seq(
      alias(token(prec(1, /%[ \t]+/)), '%'),
      repeat1($._item),
    )),

    // A variable in signs %, such as %A_Index%.
    variable_reference: _ => token(prec(1, /%[A-Za-z0-9_@#$À-ɏ]+%/)),

    // The lines of a continuation section. The first line can hold options,
    // and a quote after the last ) closes the string that the section is a
    // part of.
    continuation_section: _ => token(prec(1, seq(
      /\([^()\n]*\n/,
      repeat(choice(/[ \t\r]*\n/, /[ \t]*[^\s)][^\n]*\n/)),
      /[ \t]*\)["']?/,
    ))),

    statement: $ => repeat1(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.number,
      $.variable_reference,
      $.operator,
      ':',
      '{',
      '}',
      $.list,
      $.array,
      alias($._other, $.operator),
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses. A line break in a group is white space.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    element: $ => seq($._item, repeat(choice($._item, $._newline))),

    // The name after a dot, as in a.b or a.b(). A dot with a space before it
    // joins two strings.
    member: $ => prec.right(seq(
      choice(token.immediate(prec(1, '.')), token(prec(1, '?.'))),
      optional(choice($.identifier, $.call, $.variable_reference,
        alias($.keyword, $.identifier))),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double or single quotes. A quote in a string is "" in
    // version 1, and `" in version 2.
    string: $ => choice(
      seq('"', repeat(choice(
        alias($._double_content, $.string_content),
        alias($._string_escape, $.escape_sequence),
      )), optional(token.immediate('"'))),
      seq('\'', repeat(choice(
        alias($._single_content, $.string_content),
        alias($._string_escape, $.escape_sequence),
      )), optional(token.immediate('\''))),
    ),

    _double_content: _ => token.immediate(prec(1, /([^"`\n]|"")+/)),

    _single_content: _ => token.immediate(prec(1, /[^'`\n]+/)),

    _string_escape: _ => token.immediate(prec(1, /`[^\n]?/)),

    // An escape sequence, such as `n or `%.
    escape_sequence: _ => /`[^\n]?/,

    // An integer or a float, in base 10 or 16.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
      /\.[0-9]+/,
    )),

    // The operators have the precedence of the tokens of a command, so that
    // := is not the colon of a label.
    operator: _ => token(prec(1, choice(
      ':=', '+=', '-=', '*=', '/=', '//=', '.=', '|=', '&=', '^=', '<<=',
      '>>=', '>>>=', '??=', '=', '==', '!=', '!==', '<>', '<', '>', '<=',
      '>=', '~=', '+', '-', '*', '/', '//', '**', '++', '--', '!', '~', '&',
      '|', '^', '<<', '>>', '>>>', '&&', '||', '?', '??', '=>',
    ))),

    // A sign that is not a part of another item, such as the \ of a path or
    // a % around an expression. It is an operator.
    _other: _ => token(prec(-2, /[^\s]/)),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_@$À-ɏ぀-￿][A-Za-z0-9_@#$À-ɏ぀-￿]*/,

    // A comment is ; to the end of the line, or it is in /* and */.
    comment: _ => token(prec(1, choice(
      /;[^\n]*/,
      /\/\*([^*]|\*+[^*/])*\*+\//,
    ))),
  },
});
