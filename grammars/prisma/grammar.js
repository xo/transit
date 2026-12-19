/**
 * @file A small grammar of the schema language of Prisma
 * @license MIT
 */

// xo writes this grammar from the reference of the Prisma schema, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each block. A schema is a list of items:
// keywords, names, attributes, calls, literals, the punctuation and groups
// in parentheses, brackets or braces. A line break ends a field, so a group
// in braces, such as the body of a model, holds its items in nodes line,
// one for each line that is not empty. The highlight query finds the parts
// of a block from the order of the items, such as the name after model, or
// the name of a field at the start of a line.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "model". The token identifier is the word of
// the grammar. A keyword is also a common name of a field, as in
// type String, so the highlight query finds a keyword at the start of a
// line as the name of a field. The scalar types, such as String and Int,
// and the words true, false and null are identifiers, and the highlight
// query finds them by their names.
//
// An attribute is @ or @@ and a name, as in @id, @db.VarChar or @@map, with
// its arguments in parentheses right after it. A call is a name with ( right
// after it, with no space, as in env("URL"). A group in parentheses or
// brackets holds its items in nodes element, one for each part between two
// commas, and it can span lines.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'datasource', 'enum', 'generator', 'model', 'type', 'view',
];

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty, and a line break is white space in it.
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
  name: 'prisma',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
    $.doc_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, $._newline, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.attribute,
      $.call,
      $.string,
      $.number,
      '=',
      '?',
      '!',
      ':',
      '.',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    _newline: _ => /\n/,

    // A group in parentheses, such as the arguments of an attribute.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as a list type, as in Post[], or a list of
    // fields, as in [authorId].
    array: $ => seq('[', elements($), ']'),

    // A group in braces: the body of a block. It holds one node line for
    // each line that is not empty.
    block: $ => seq(
      '{',
      optional($.line),
      repeat(seq($._newline, optional($.line))),
      '}',
    ),

    line: $ => repeat1(choice($._item, ',')),

    element: $ => repeat1(seq($._item, repeat($._newline))),

    // An attribute of a field or of a block, as in @default(now()) or
    // @@index([a, b]).
    attribute: $ => seq(
      field('name', $.attribute_name),
      optional(seq(token.immediate('('), elements($), ')')),
    ),

    attribute_name: _ => /@@?[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/,

    // A function, as in env("DATABASE_URL") or autoincrement().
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

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[^u\n]/,
      /\\u[0-9a-fA-F]{4}/,
    ))),

    number: _ => /-?[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A comment, // to the end of the line.
    comment: _ => token(seq('//', optional(seq(/[^\/\n]/, /[^\n]*/)))),

    // A doc comment, /// to the end of the line.
    doc_comment: _ => token(seq('///', /[^\n]*/)),
  },
});
