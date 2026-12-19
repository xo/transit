/**
 * @file A small grammar of Pascal, Delphi and Object Pascal
 * @license MIT
 */

// xo writes this grammar from the language guides of Delphi and of Free
// Pascal, for the code blocks of Markdown (D145). It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, names, members, calls, literals, operators and groups in
// parentheses or brackets. The highlight query finds the parts of a
// declaration from the order of the items, such as the name after
// procedure or the type after a colon.
//
// A keyword is a token in any case, as in Pascal. Each keyword is a node
// keyword, which holds an anonymous node with the name of the keyword in
// lower case, such as "begin". The token identifier is the word of the
// grammar, so a word of the list of keywords is always a keyword. The list
// leaves out the words that are keywords only in some places and that a
// program also uses as names, such as read, write, index and name. nil,
// true and false are nodes of their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. A colon and the
// name after it are a node type_annotation, as in x: Integer.
//
// A comment is in braces, in (* and *), or // to the end of the line. A
// comment in braces that starts with $ is a directive of the compiler, as
// in {$mode objfpc}. A string is in single quotes, with '' for a quote, and
// a character can be # and its code, as in #13. The grammar needs no
// external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of Delphi and Free Pascal, and the directives that a
// program does not use as names.
const KEYWORDS = [
  'absolute', 'abstract', 'and', 'array', 'as', 'asm', 'begin', 'case',
  'cdecl', 'class', 'const', 'constructor', 'destructor', 'dispinterface',
  'div', 'do', 'downto', 'dynamic', 'else', 'end', 'except', 'exports',
  'external', 'file', 'finalization', 'finally', 'for', 'forward',
  'function', 'generic', 'goto', 'if', 'implementation', 'in', 'inherited',
  'initialization', 'inline', 'interface', 'is', 'label', 'library', 'mod',
  'not', 'object', 'of', 'on', 'operator', 'or', 'out', 'overload',
  'override', 'packed', 'private', 'procedure', 'program', 'property',
  'protected', 'public', 'published', 'raise', 'record', 'reintroduce',
  'repeat', 'resourcestring', 'set', 'shl', 'shr', 'specialize', 'static',
  'stdcall', 'strict', 'string', 'then', 'threadvar', 'to', 'try', 'type', 'unit',
  'until', 'uses', 'var', 'virtual', 'while', 'with', 'xor',
];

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
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

module.exports = grammar({
  name: 'pascal',

  extras: $ => [
    /\s/,
    $.comment,
    $.directive,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.member,
      $.call,
      $.type_annotation,
      $.string,
      $.number,
      $.boolean,
      $.nil,
      $.operator,
      ';',
      $.list,
      $.array,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the arguments of a call or the
    // parameters of a routine.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or a set.
    array: $ => seq('[', elements($), ']'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b or a.b(). The dot after the last end
    // of a program has no name.
    member: $ => prec.right(seq(
      '.',
      optional(choice($.identifier, $.call)),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A colon, and the type after it, as in x: Integer or function F:
    // string. In a case statement, the item after a colon is a statement.
    type_annotation: $ => prec.right(seq(
      ':',
      optional(field('type', choice($.identifier, $.keyword))),
    )),

    // A string is a list of parts in single quotes and of character codes,
    // such as 'a'#13#10'b'.
    string: _ => token(repeat1(choice(
      /'([^'\n]|'')*'/,
      /#(\$[0-9a-fA-F]+|[0-9]+)/,
    ))),

    // An integer or a real, in base 10, 16, 8 or 2, as in $FF, &17 or %101.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /\$[0-9a-fA-F_]+/,
      /&[0-7_]+/,
      /%[01_]+/,
    )),

    boolean: _ => choice(kw('true'), kw('false')),

    nil: _ => kw('nil'),

    operator: _ => token(choice(
      '+', '-', '*', '/', '=', '<>', '<', '>', '<=', '>=', ':=', '+=', '-=',
      '*=', '/=', '^', '@', '..',
    )),

    // A directive of the compiler, such as {$mode objfpc} or (*$R+*).
    directive: _ => token(choice(
      /\{\$[^}]*\}/,
      /\(\*\$([^*]|\*+[^*)])*\*+\)/,
    )),

    // A comment in braces, in (* and *), or // to the end of the line.
    comment: _ => token(choice(
      /\{[^}]*\}/,
      /\(\*([^*]|\*+[^*)])*\*+\)/,
      /\/\/[^\n]*/,
    )),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text. A name can start with &, so that a keyword can be a name,
    // as in &type.
    identifier: _ => /&?[A-Za-z_][A-Za-z0-9_]*/,
  },
});
