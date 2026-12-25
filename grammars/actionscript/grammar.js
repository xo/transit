/**
 * @file A small grammar of ActionScript 3
 * @license MIT
 */

// xo writes this grammar from the language reference of ActionScript 3, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, members, calls, literals, operators and
// groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas, so that an anchor of
// a query can find the first item of a part. The highlight query finds the
// parts of a declaration from the order of the items, such as the name
// after class.
//
// A keyword is a node keyword, which holds an anonymous node with the name
// of the keyword. The words get, set and include are names, because a
// program also uses them as names. The highlight query finds get and set
// after function.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group.
//
// A slash after an operand, such as a name or a closing parenthesis, is a
// division. In another place, a slash starts a regular expression when a
// second slash is on the same line. The angle brackets of a type such as
// Vector.<String> are operators. The grammar reads no XML literal of E4X.
// It needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words, and the words that are keywords only in some places,
// such as each and dynamic. this and super are operands, and they are in
// KEYWORD_OPERANDS.
const KEYWORDS = [
  'as', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default',
  'delete', 'do', 'dynamic', 'each', 'else', 'extends', 'final', 'finally',
  'for', 'function', 'if', 'implements', 'import', 'in', 'instanceof',
  'interface', 'internal', 'is', 'namespace', 'native', 'new', 'override',
  'package', 'private', 'protected', 'public', 'return', 'static', 'switch',
  'throw', 'try', 'typeof', 'use', 'var', 'void', 'while', 'with',
];

const KEYWORD_OPERANDS = ['this', 'super'];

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
  name: 'actionscript',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    program: $ => seq(
      optional($._items),
      repeat(seq(choice(',', ')', ']', '}'), optional($._items))),
    ),

    // A list of items. A _chunk ends in a place where a regular expression
    // can come, and a _run ends after an operand.
    _items: $ => choice(
      seq(repeat1($._chunk), optional($._run)),
      $._run,
    ),

    _chunk: $ => choice(
      $._prefix,
      $._infix,
      seq($._run, choice($._prefix, $._infix)),
    ),

    _run: $ => seq(
      choice($.regex, $._operand),
      repeat($._operand),
    ),

    // The items that a regular expression can follow.
    _prefix: $ => choice(
      $.keyword,
      $.operator,
      $.object,
      '...',
      ':',
      ';',
    ),

    // A division. After an operator such as ++, a slash is a division when
    // no second slash is on the line.
    _infix: $ => alias(choice('/', '/='), $.operator),

    _operand: $ => choice(
      $.identifier,
      alias($._keyword_operand, $.keyword),
      $.number,
      $.string,
      $.boolean,
      $.null,
      $.list,
      $.array,
      $.call,
      $.member,
      $.attribute,
    ),

    keyword: _ => choice(...KEYWORDS),

    _keyword_operand: _ => choice(...KEYWORD_OPERANDS),

    // A group in parentheses, such as a condition.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array, an index or a metadata tag.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as an object or a block.
    object: $ => seq('{', elements($), '}'),

    element: $ => $._items,

    // The name after a dot, as in a.b, a.b() and the * of
    // import flash.display.*, or after ::, as in CONFIG::debug. A group
    // after a dot is a filter of XML, as in list.(@id == 1).
    member: $ => seq(
      choice('.', '::', '..'),
      choice($.identifier, $.call, alias($._member_keyword, $.identifier),
        $.attribute, '*', $.list),
    ),

    // A keyword that is the name of a member, as in map.delete(x).
    _member_keyword: _ => choice(...KEYWORDS),

    // The name of an attribute of XML, as in item.@id.
    attribute: _ => /@[A-Za-z_$*][A-Za-z0-9_$]*/,

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // An integer or a float, in base 10 or 16, such as 10, 1.5e3 or 0xFF.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
    )),

    // A string is in single or double quotes, with a backslash before a
    // quote or another escaped character. It ends at the end of the line.
    string: $ => choice(
      seq('"', repeat(choice($._double_content, $.escape_sequence)),
        token.immediate('"')),
      seq('\'', repeat(choice($._single_content, $.escape_sequence)),
        token.immediate('\'')),
    ),

    _double_content: _ => token.immediate(prec(1, /[^"\\\n]+/)),

    _single_content: _ => token.immediate(prec(1, /[^'\\\n]+/)),

    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /u[0-9a-fA-F]{4}/,
      /x[0-9a-fA-F]{2}/,
      /[^ux]/,
      'u',
      'x',
    )))),

    // A regular expression is a slash, a pattern on one line and a slash,
    // with flags after it. A slash in a class in brackets, as in /[/]/, does
    // not end it. It cannot start with * or /, which start a comment.
    regex: _ => token(seq(
      '/',
      choice(/[^*/\\\[\n]/, /\\[^\n]/, /\[([^\]\\\n]|\\[^\n])*\]/),
      repeat(choice(/[^/\\\[\n]/, /\\[^\n]/, /\[([^\]\\\n]|\\[^\n])*\]/)),
      /\/[a-z]*/,
    )),

    // The operator .< starts the type of the items of a vector, as in
    // Vector.<String>.
    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '%=', '<<=', '>>=', '>>>=', '&=', '|=', '^=',
      '&&=', '||=', '==', '===', '!=', '!==', '<', '<=', '>', '>=', '<<',
      '>>', '>>>', '+', '-', '*', '%', '++', '--', '!', '~', '&', '|', '^',
      '&&', '||', '?', '.<',
    )),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text.
    identifier: _ => /[A-Za-z_$À-῿぀-￿][A-Za-z0-9_$À-῿぀-￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
