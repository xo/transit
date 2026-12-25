/**
 * @file A small grammar of the schema language of Cap'n Proto
 * @license MIT
 */

// xo writes this grammar from the documentation of the schema language of
// Cap'n Proto, for the code blocks of Markdown (D145). It copies no grammar
// of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration. A file is a list of items:
// keywords, names, ordinals, literals, operators, the punctuation and
// groups in parentheses, brackets or braces. A line break is white space.
// The highlight query finds the parts of a declaration from the order of
// the items, such as the name of a field before its ordinal.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "struct". The token identifier is the word
// of the grammar. A keyword is also a common name of a field, as in
// struct @3 :Bool. So the highlight query finds a keyword before an ordinal
// or a colon as the name of a field. The values true, false, void, inf and
// nan are identifiers, and the highlight query finds them by their names.
//
// The language makes the name of a type start with a capital letter, and
// each other name with a small letter. The highlight query uses that rule.
// An identifier can hold dots, as in Foo.Bar, and it can start with a dot,
// as in .Foo or in import "a.capnp".Foo.
//
// A group in parentheses or brackets holds its items in nodes element, one
// for each part between two commas, so that an anchor of a query can find
// the first item of a part. A group in braces, such as the body of a
// struct, holds its items with no element.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'annotation', 'const', 'embed', 'enum', 'extends', 'group', 'import',
  'interface', 'stream', 'struct', 'union', 'using',
];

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
  name: 'capnp',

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
      $.ordinal,
      $.string,
      $.data,
      $.number,
      '->',
      '=',
      '-',
      '+',
      '*',
      '$',
      ':',
      ';',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses: the parameters of a type or of a method, the
    // value of an annotation, or a struct in a value.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets: a list in a value, or the parameters of a
    // generic method.
    array: $ => seq('[', elements($), ']'),

    // A group in braces: the body of a struct, a union, a group, an enum or
    // an interface.
    block: $ => seq('{', repeat(choice($._item, ',')), '}'),

    element: $ => repeat1($._item),

    // The number of a field, as in @0, or an ID of 64 bits, as in
    // @0xdbb9ad1f14bf0b36.
    ordinal: _ => /@(0[xX][0-9a-fA-F]+|[0-9]+)?/,

    // A string in double quotes, or a block of text in back quotes, which
    // goes on to the end of the line. The content has a precedence above
    // the comment, so that # in a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      token(seq('`', /[^\n]*/)),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[^x0-7]/,
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{1,2}/,
    ))),

    // Bytes in base 16, as in 0x"a1 40 33".
    data: _ => /0x"[0-9a-fA-F\s]*"/,

    // An integer in base 10, 16 or 8, or a floating-point number.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
    )),

    identifier: _ => /\.?[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/,

    comment: _ => /#[^\n]*/,
  },
});
