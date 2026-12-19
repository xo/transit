/**
 * @file A small grammar of Gleam
 * @license MIT
 */

// xo writes this grammar from the language tour of Gleam, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each definition and expression. A source file
// is a list of items: keywords, names, type names, attributes, selectors,
// calls, literals, operators and groups in parentheses, brackets or braces.
// The highlight query finds the parts of a definition from the order of
// the items, such as the name after fn.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "fn". The token identifier is the word of
// the grammar. A name that starts with a capital letter is a type_name,
// such as Int, a constructor, such as Ok, or True, False and Nil.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. A tuple is #( and
// the items of a group.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line. A comment that starts with /// documents a definition, and a
// comment that starts with //// documents a module.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'as', 'assert', 'auto', 'case', 'const', 'delegate', 'derive', 'echo',
  'else', 'fn', 'if', 'implement', 'import', 'let', 'macro', 'opaque',
  'panic', 'pub', 'test', 'todo', 'type', 'use',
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
  name: 'gleam',

  extras: $ => [
    /\s/,
    $.comment,
    $.doc_comment,
    $.module_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.type_name,
      $.discard,
      $.attribute,
      $.selector,
      $.call,
      $.string,
      $.number,
      $.operator,
      ':',
      $.list,
      $.array,
      $.block,
      $.tuple,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A list in brackets, as in [1, 2, ..rest].
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, the constructors of a type or the
    // names of an import.
    block: $ => seq('{', elements($), '}'),

    // A tuple, as in #(1, "a").
    tuple: $ => seq('#(', elements($), ')'),

    element: $ => repeat1($._item),

    // The part after a dot: a name, a type name, a call, a number of a
    // tuple, as in pair.0, or the names of an import, as in
    // gleam/option.{type Option, Some}.
    selector: $ => seq(
      '.',
      choice($.identifier, $.type_name, $.call, $.number, $.block),
    ),

    call: $ => seq(
      field('name', choice($.identifier, $.type_name)),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An attribute, as in @external or @deprecated. Its arguments are a
    // group after it.
    attribute: _ => /@[a-z_][a-z0-9_]*/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[nrtf"\\]/,
      /\\u\{[0-9a-fA-F]+\}/,
    ))),

    // An integer or a float, in base 10, 16, 8 or 2, with _ between two
    // digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9_]*([eE]-?[0-9][0-9_]*)?)?/,
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
      /0[oO][0-7][0-7_]*/,
      /0[bB][01][01_]*/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '+.', '-.', '*.', '/.', '==', '!=', '<', '>',
      '<=', '>=', '<.', '>.', '<=.', '>=.', '&&', '||', '|>', '<>', '->',
      '<-', '=', '..', '!', '|', '<<', '>>',
    )),

    // A name that is not used, as in _ or _rest.
    discard: _ => /_[a-z0-9_]*/,

    // The rules come after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    type_name: _ => /[A-Z][A-Za-z0-9]*/,

    identifier: _ => /[a-z][a-z0-9_]*/,

    comment: _ => token(seq('//', optional(seq(/[^\/\n]/, /[^\n]*/)))),

    doc_comment: _ => token(seq('///', optional(seq(/[^\/\n]/, /[^\n]*/)))),

    module_comment: _ => token(seq('////', /[^\n]*/)),
  },
});
