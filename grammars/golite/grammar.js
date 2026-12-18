/**
 * @file A small grammar of Go
 * @license MIT
 */

// xo writes this grammar from the Go specification, for the code blocks of
// Markdown (D145). It lives next to the fixture grammar go, and it copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A source file is
// a list of items: keywords, names, selectors, calls, literals, operators
// and groups in parentheses, brackets or braces. A line break is white
// space, and ; is an item. The highlight query finds the parts of a
// declaration from the order of the items, such as the name after func or
// type.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "func". The token identifier is the word of
// the grammar. The predeclared names, such as int, len, true and nil, are
// identifiers, because a program can declare them again. The highlight
// query finds them by their names.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */. A string in double quotes has a node for each escape
// sequence. A raw string in back quotes and a rune are tokens.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else',
  'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface',
  'map', 'package', 'range', 'return', 'select', 'struct', 'switch', 'type',
  'var',
];

// The escape sequences of a string and of a rune.
const ESCAPE = choice(
  /\\[abfnrtv\\'"]/,
  /\\[0-7]{3}/,
  /\\x[0-9a-fA-F]{2}/,
  /\\u[0-9a-fA-F]{4}/,
  /\\U[0-9a-fA-F]{8}/,
);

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
  name: 'golite',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.selector,
      $.call,
      $.string,
      $.raw_string,
      $.rune,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the type parameters of a
    // function.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or a composite literal.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a name, a call, or the type of a type
    // assertion, as in x.(T).
    selector: $ => seq('.', choice($.identifier, $.call, $.list)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, ESCAPE)),

    raw_string: _ => /`[^`]*`/,

    rune: _ => token(seq('\'', choice(/[^'\\\n]/, ESCAPE), '\'')),

    // An integer, a floating-point number or an imaginary number, in base
    // 10, 16, 8 or 2, with _ between two digits.
    number: _ => token(seq(
      choice(
        /[0-9](_?[0-9])*(\.([0-9](_?[0-9])*)?)?([eE][+-]?[0-9](_?[0-9])*)?/,
        /\.[0-9](_?[0-9])*([eE][+-]?[0-9](_?[0-9])*)?/,
        /0[xX](_?[0-9a-fA-F])*(\.([0-9a-fA-F](_?[0-9a-fA-F])*)?)?([pP][+-]?[0-9](_?[0-9])*)?/,
        /0[oO](_?[0-7])+/,
        /0[bB](_?[01])+/,
      ),
      optional('i'),
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '&', '|', '^', '<<', '>>', '&^',
      '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '&^=',
      '&&', '||', '<-', '++', '--', '==', '<', '>', '=', '!', '~',
      '!=', '<=', '>=', ':=', '...',
    )),

    identifier: _ => /[A-Za-z_À-￿][A-Za-z0-9_À-￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
