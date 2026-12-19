/**
 * @file A small grammar of Elm
 * @license MIT
 */

// xo writes this grammar from the syntax guide of Elm 0.19, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression. A source file
// is a list of items: keywords, names, constructors, qualified names,
// accessors, literals, operators and groups in parentheses, brackets or
// braces. The grammar has no layout rule. A line break and the indentation
// are white space, so let, in and of are items like the others. The
// highlight query finds the parts of a declaration from the order of the
// items, such as the name before a colon.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "case". The token identifier is the word of
// the grammar. An operator is a node operator. It holds an anonymous node
// for each reserved operator, such as ":" or "->".
//
// A qualified name is a node qualified, which holds a node module for its
// prefix, such as Html.Attributes., and the name after it. A field access,
// as in model.count, is a name and a node accessor, .count, with no space
// before the dot. An accessor alone, as in .name, is a function.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or {- ... -}. A block comment can hold other block comments, to a
// depth of three. A string in three quotes is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'alias', 'as', 'case', 'else', 'exposing', 'if', 'import', 'in', 'infix',
  'let', 'module', 'of', 'port', 'then', 'type', 'where',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = [':', '=', '|', '->', '\\', '..', '_'];

// The characters of an operator, but the dash and the dot.
const SYMBOL = '!#$%&*+/<=>?@\\\\^|~:';

/**
 * Returns the pattern of a block comment that opens with {- and closes with
 * -}, and that holds other block comments to the given depth.
 *
 * @param {number} depth
 */
function blockComment(depth) {
  // A part of the comment that does not open or close a comment.
  const plain = '[^{\\-]|\\{+[^{\\-]|-+(\\{+[^{\\-]|[^{}\\-])';
  const inner = depth > 1 ? `|-*\\{*${blockComment(depth - 1)}` : '';
  return `\\{-(${plain}${inner})*-+\\}`;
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
  name: 'elm',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.qualified,
      $.constructor,
      $.identifier,
      $.accessor,
      $.string,
      $.char,
      $.number,
      $.operator,
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as a tuple, or an operator in
    // parentheses, as in (+).
    list: $ => seq('(', elements($), ')'),

    // A list in brackets.
    array: $ => seq('[', elements($), ']'),

    // A record, a record type or an update of a record in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A qualified name, as in Html.div, Html.Attributes or List.map. The
    // module is the part up to the last dot before a name.
    qualified: $ => seq(
      alias(/([A-Z][A-Za-z0-9_]*\.)+/, $.module),
      choice(
        alias(token.immediate(/[a-z_][A-Za-z0-9_]*/), $.identifier),
        alias(token.immediate(/[A-Z][A-Za-z0-9_]*/), $.constructor),
      ),
    ),

    // A field of a record, as in .name. After a name with no space, it is
    // a field access, as in model.name.
    accessor: _ => /\.[a-z_][A-Za-z0-9_]*/,

    // A string in double quotes, or in three double quotes, which can span
    // lines. The content has a precedence above the comment, so that -- in
    // a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      seq(
        '"""',
        repeat(choice(
          token.immediate(prec(1, /([^"\\]|"[^"\\]|""[^"\\])+/)),
          $.escape_sequence,
        )),
        token.immediate('"""'),
      ),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[nrt\\"']/,
      /\\u\{[0-9a-fA-F]{4,6}\}/,
    ))),

    // A character in single quotes, as in 'a' or '\n'.
    char: _ => /'([^'\\\n]|\\[nrt\\"']|\\u\{[0-9a-fA-F]{4,6}\})'/,

    // An integer, a floating-point number or a hexadecimal number.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /0x[0-9a-fA-F]+/,
    )),

    // An operator, such as + or |>. Two dashes alone start a comment, so an
    // operator that starts with a dash holds another character.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}][${SYMBOL}\\-.]*`),
      new RegExp(`-[${SYMBOL}.][${SYMBOL}\\-.]*`),
      '-',
    ),

    // A constructor, a type or a module, which starts with a capital letter.
    constructor: _ => /[A-Z][A-Za-z0-9_]*/,

    // The rule comes after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    identifier: _ => /[a-z_][A-Za-z0-9_]*/,

    comment: _ => token(choice(
      /--[^\n]*/,
      new RegExp(blockComment(3)),
    )),
  },
});
