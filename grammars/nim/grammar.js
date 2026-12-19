/**
 * @file A small grammar of Nim
 * @license MIT
 */

// xo writes this grammar from the manual of Nim, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement, and it does
// not read the indentation, so a block is a list of items like the others.
// A source file is a list of items: keywords, names, pragmas, member
// accesses, calls, literals, operators and groups in parentheses, brackets
// or braces. A group holds its items in nodes element, one for each part
// between two commas, so that an anchor of a query can find the first item
// of a part. The highlight query finds the parts of a declaration from the
// order of the items, such as the name after proc.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "proc". The token identifier is the word of
// the grammar. The names of the basic types, such as int and string, and
// the values true and false are identifiers, and the highlight query finds
// them by their names.
//
// A call is a name with ( right after it, with no space. The mark * of an
// export, as in proc area*(s: Shape), is an operator, so the name and the
// parameters are a name, an operator and a group. A pragma is a group
// between {. and .}, as in {.inline.}.
//
// The grammar needs no external scanner. A comment is # to the end of the
// line, or #[ ... ]#. A comment ## or ##[ ... ]## documents a declaration.
// A comment #[ ... ]# can nest in Nim, but here it ends at the first ]#.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'addr', 'and', 'as', 'asm', 'bind', 'block', 'break', 'case', 'cast',
  'concept', 'const', 'continue', 'converter', 'defer', 'discard',
  'distinct', 'div', 'do', 'elif', 'else', 'end', 'enum', 'except',
  'export', 'finally', 'for', 'from', 'func', 'if', 'import', 'in',
  'include', 'interface', 'is', 'isnot', 'iterator', 'let', 'macro',
  'method', 'mixin', 'mod', 'nil', 'not', 'notin', 'object', 'of', 'or',
  'out', 'proc', 'ptr', 'raise', 'ref', 'return', 'shl', 'shr', 'static',
  'template', 'try', 'tuple', 'type', 'using', 'var', 'when', 'while',
  'xor', 'yield',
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
  name: 'nim',

  extras: $ => [
    /\s/,
    $.comment,
    $.doc_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.character,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
      $.pragma,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a procedure or a
    // tuple.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index, an array or the parameters of
    // a generic.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a set or a table.
    block: $ => seq('{', elements($), '}'),

    // A pragma, as in {.inline, raises: [].}.
    pragma: $ => seq('{.', elements($), choice('.}', '}')),

    element: $ => repeat1($._item),

    // The part after a dot: a name or a call, as in a.b or a.b(c).
    member: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes, with escape sequences, a raw string, as in
    // r"C:\path", or a string in triple quotes. A name before a string, as
    // in fmt"x", is a name and a string.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      token(/[rR]"([^"\n]|"")*"/),
      token(seq('"""', /([^"]|"[^"]|""[^"])*/, /"""+/)),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[pPrRcClLfFeEaAbBvVtT\\"'nN]/,
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[0-9]+/,
    ))),

    character: _ => token(seq(
      '\'',
      choice(/[^'\\\n]/, /\\[^\n]/, /\\x[0-9a-fA-F]{2}/, /\\[0-9]+/),
      '\'',
    )),

    // An integer or a float, in base 10, 16, 8 or 2, with _ between digits
    // and a suffix of its type, as in 1'i32, 1u8 or 1.5'f32.
    number: _ => token(seq(
      choice(
        /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
        /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
        /0[ocC][0-7][0-7_]*/,
        /0[bB][01][01_]*/,
      ),
      optional(/'?[iIuUfFdD][0-9]*/),
    )),

    // An operator, as in +, ==, .., ..< or $. The characters of an operator
    // can make a new operator, as in |>.
    operator: _ => token(choice(
      /[=+\-*\/<>@$~&%|!?^\\][=+\-*\/<>@$~&%|!?^\\]*/,
      /\.\.[=+\-*\/<>@$~&%|!?^\\.]*/,
    )),

    // A name, or a name in back quotes, as in `+`.
    identifier: _ => /[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*|`[^`\n]+`/,

    // A comment, # to the end of the line, or #[ ... ]#.
    comment: _ => token(choice(
      seq('#', optional(seq(/[^#\[\n]/, /[^\n]*/))),
      seq('#[', /([^\]]|\][^#])*/, ']#'),
    )),

    // A doc comment, ## to the end of the line, or ##[ ... ]##.
    doc_comment: _ => token(choice(
      seq('##', optional(seq(/[^\[\n]/, /[^\n]*/))),
      seq('##[', /([^\]]|\][^#]|\]#[^#])*/, ']##'),
    )),
  },
});
