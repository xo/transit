/**
 * @file A small grammar of OCaml
 * @license MIT
 */

// xo writes this grammar from the OCaml manual, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each definition and expression. A source file
// is a list of items: keywords, names, constructors, qualified names,
// labels, literals, attributes, extensions, operators and groups in
// parentheses, brackets or braces. A line break is white space, and ; and
// ;; are items. The highlight query finds the parts of a definition from the
// order of the items, such as the name after let or type.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "let". The token identifier is the word of
// the grammar. An operator is a node operator. It holds an anonymous node
// for each reserved operator, such as "->" or "|".
//
// A qualified name is a node qualified, which holds a node module for its
// prefix, such as List., and the name after it, if there is one, as in
// List.map or List.(x). A type variable, as in 'a, and a character literal,
// as in 'a', are tokens. The character literal has the higher precedence.
//
// The grammar needs no external scanner. A comment (* ... *) can hold other
// comments, to a depth of three. A quoted string {id|...|id} ends at the
// first | that a name and } follow, so it does not compare the two names.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'assert', 'asr', 'begin', 'class', 'constraint', 'do',
  'done', 'downto', 'else', 'end', 'exception', 'external', 'for', 'fun',
  'function', 'functor', 'if', 'in', 'include', 'inherit', 'initializer',
  'land', 'lazy', 'let', 'lor', 'lsl', 'lsr', 'lxor', 'match', 'method',
  'mod', 'module', 'mutable', 'new', 'nonrec', 'object', 'of', 'open', 'or',
  'private', 'rec', 'sig', 'struct', 'then', 'to', 'try', 'type', 'val',
  'virtual', 'when', 'while', 'with',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = ['->', '|', ':', '::', '=', '<-', ':=', '..', '.', '~', '?'];

// The characters of an operator.
const SYMBOL = '!$%&*+\\-./:<=>?@^|~#';

/**
 * Returns the pattern of a comment that holds other comments to the given
 * depth.
 *
 * @param {number} depth
 */
function comment(depth) {
  // A part of the comment that does not open or close a comment.
  const plain = '[^(*]|\\(+[^(*]|\\*+(\\(+[^(*]|[^()*])';
  const inner = depth > 1 ? `|\\**\\(*${comment(depth - 1)}` : '';
  return `\\(\\*(${plain}${inner})*\\*+\\)`;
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
  name: 'ocaml',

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
      $.type_variable,
      $.tag,
      $.label,
      $.string,
      $.quoted_string,
      $.char,
      $.number,
      $.boolean,
      $.operator,
      ';',
      ';;',
      $.list,
      $.array,
      $.object,
      $.attribute,
      $.extension,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as a tuple or the type of a module.
    list: $ => seq('(', elements($), ')'),

    // A list in brackets. An array [| ... |] holds | as operators.
    array: $ => seq('[', elements($), ']'),

    // A record in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // An attribute, as in [@inline] or [@@deriving show].
    attribute: $ => seq(
      field('name', alias(/\[@@?@?[A-Za-z_][A-Za-z0-9_'.]*/, $.attribute_name)),
      elements($),
      ']',
    ),

    // An extension, as in [%test] or [%%version 1].
    extension: $ => seq(
      field('name', alias(/\[%%?[A-Za-z_][A-Za-z0-9_'.]*/, $.attribute_name)),
      elements($),
      ']',
    ),

    // A qualified name, as in List.map, Map.Make or List.(x). The module is
    // the part up to the last dot.
    qualified: $ => prec.right(seq(
      alias(/([A-Z][A-Za-z0-9_']*\.)+/, $.module),
      optional(choice(
        alias(token.immediate(/[a-z_][A-Za-z0-9_']*/), $.identifier),
        alias(token.immediate(/[A-Z][A-Za-z0-9_']*/), $.constructor),
      )),
    )),

    // A type variable, as in 'a or '_weak.
    type_variable: _ => /'[A-Za-z_][A-Za-z0-9_']*/,

    // A polymorphic variant, as in `Red.
    tag: _ => /`[A-Za-z_][A-Za-z0-9_']*/,

    // A label of an argument, as in ~x or ?x.
    label: _ => /[~?][a-z_][A-Za-z0-9_']*/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that (* in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
        $._backslash,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[\\"'ntbr ]/,
      /\\[0-9]{3}/,
      /\\x[0-9a-fA-F]{2}/,
      /\\o[0-3][0-7]{2}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\\r?\n[ \t]*/,
    ))),

    // A backslash that starts no escape sequence is part of the string.
    _backslash: _ => token.immediate(/\\[^\n]?/),

    // A quoted string, as in {|text|} or {id|text|id}.
    quoted_string: _ => /\{[a-z_]*\|([^|]|(\|[a-z_]*)+[^a-z_}|])*(\|[a-z_]*)+\}/,

    // A character in single quotes, as in 'a' or '\n'. It has a precedence
    // above the type variable, because the text 'a' also matches the
    // pattern of a type variable.
    char: _ => token(prec(1, /'([^'\\\n]|\\([\\"'ntbr ]|[0-9]{3}|x[0-9a-fA-F]{2}|o[0-3][0-7]{2}))'/)),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits, and a suffix for the type of an integer.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9][0-9_]*)?[lLn]?/,
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*(\.[0-9a-fA-F_]*)?([pP][+-]?[0-9][0-9_]*)?[lLn]?/,
      /0[oO][0-7][0-7_]*[lLn]?/,
      /0[bB][01][01_]*[lLn]?/,
    )),

    boolean: _ => choice('true', 'false'),

    // An operator, such as + or |>.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}]+`),
    ),

    // A constructor or a module, which starts with a capital letter.
    constructor: _ => /[A-Z][A-Za-z0-9_']*/,

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[a-z_][A-Za-z0-9_']*/,

    comment: _ => token(new RegExp(comment(3))),
  },
});
