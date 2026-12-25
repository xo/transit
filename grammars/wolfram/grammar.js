/**
 * @file A small grammar of the Wolfram Language
 * @license MIT
 */

// xo writes this grammar from the documentation of the Wolfram Language, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the precedence of the operators. A source file is a list of items:
// symbols, calls, patterns, slots, literals, operators and groups in
// parentheses, brackets, braces or <| ... |>. A line break is white space.
//
// A call is a symbol and its arguments, as in f[x, y], and it is a node call.
// The brackets after another item, as in f[x][y] or m[[1]], are a group in
// brackets. The grammar has no token for [[ and ]], because the end of
// f[g[x]] also holds ]].
//
// A pattern, as in x_, x_Integer or __, is a node pattern. It holds the name
// of the pattern, a node blank, and the head after it. The name of a symbol
// can hold contexts, as in Developer`ToPackedArray.
//
// An operator is a node operator. It holds an anonymous node for each
// operator that the highlight query finds, such as "->" or ":=".
//
// The grammar needs no external scanner. A comment (* ... *) can hold other
// comments, to a depth of three.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The operators that the highlight query finds by their anonymous nodes.
const NAMED = [
  '=', ':=', '^=', '^:=', '->', ':>', '::', '&', '<<', '>>', '>>>', '/;', ':',
  '/:',
];

// The other operators. The characters of the language can join in many ways,
// so the grammar needs the list of the operators, not a pattern for them.
const OPERATORS = [
  '@', '@@', '@@@', '/@', '//@', '//', '/.', '//.', '/*', '@*', '=.', '==',
  '===', '=!=', '!=', '<=', '>=', '<', '>', '&&', '||', '!', '!!', '+', '-',
  '*', '/', '^', '.', '..', '...', '|', '~', '~~', '<>', '|->', ';;', '?',
  '??', '\'', '**', '+=', '-=', '*=', '/=', '//=', '++', '--', '\\', '$',
  '<->', '@>', '||=',
];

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
 * element can be empty, as in m[[All, 1]] or f[, 1].
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

// A name, with the contexts before it, as in x, $x, Global`x or `Private`x. A
// name that ends with ` is a context.
const SYMBOL = /`?[\p{L}$][\p{L}0-9$]*(`[\p{L}$][\p{L}0-9$]*)*`?/;

module.exports = grammar({
  name: 'wolfram',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.call,
      $.pattern,
      $.symbol,
      $.slot,
      $.out,
      $.string,
      $.number,
      $.named_character,
      $.box,
      $.operator,
      ';',
      $.list,
      $.arguments,
      $.array,
      $.association,
    ),

    // A symbol and its arguments, as in Plot[x, {x, 0, 1}].
    call: $ => prec(1, seq(
      field('function', $.symbol),
      field('arguments', $.arguments),
    )),

    // The arguments of a call, or the index of a part, as in m[[1, 2]].
    arguments: $ => seq('[', elements($), ']'),

    // An expression in parentheses.
    list: $ => seq('(', elements($), ')'),

    // A list, as in {1, 2, 3}.
    array: $ => seq('{', elements($), '}'),

    // An association, as in <|"a" -> 1|>.
    association: $ => seq('<|', elements($), '|>'),

    element: $ => repeat1($._item),

    // A pattern, as in x_, x__Integer, _String or x_. for a default value.
    pattern: $ => prec.right(choice(
      seq(
        field('name', $.symbol),
        alias(token.immediate(/_\.|__?_?/), $.blank),
        optional(field('head', alias(token.immediate(SYMBOL), $.symbol))),
      ),
      seq(
        alias(/_\.|__?_?/, $.blank),
        optional(field('head', alias(token.immediate(SYMBOL), $.symbol))),
      ),
    )),

    symbol: _ => SYMBOL,

    // An argument of a pure function, as in #, #2, ##, ##2 or #name.
    slot: _ => token(choice(
      /##?[0-9]*/,
      /#[\p{L}$][\p{L}0-9$]*/,
    )),

    // An earlier result, as in %, %% or %5.
    out: _ => /%+|%[0-9]+/,

    // A string, which can span lines.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    // An escape, as in \n, \[Alpha] or \:03b1.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\\[[A-Za-z0-9]+\]/,
      /\\:[0-9a-fA-F]{4}/,
      /\\\.[0-9a-fA-F]{2}/,
      /\\\|[0-9a-fA-F]{6}/,
      /\\[0-7]{3}/,
      /\\[\s\S]/,
    ))),

    // A number, as in 1, 2.5, .5, 1.5*^10, 16^^FF, or 1.5`20 with a precision.
    number: _ => token(choice(
      /([0-9]+(\.[0-9]*)?|\.[0-9]+)(``?([+-]?[0-9]+(\.[0-9]*)?)?)?(\*\^[+-]?[0-9]+)?/,
      /[0-9]+\^\^[0-9a-zA-Z]+(\.[0-9a-zA-Z]*)?(``?([0-9]+(\.[0-9]*)?)?)?(\*\^[+-]?[0-9]+)?/,
    )),

    // A character by its name or its code, as in \[Alpha], \[Rule] or \:03b1.
    named_character: _ => token(choice(
      /\\\[[A-Za-z0-9]+\]/,
      /\\:[0-9a-fA-F]{4}/,
    )),

    // The marks of a box, as in \(x\^2\) or \!\(...\).
    box: _ => /\\[!()*^_@%\/&`+,<>]/,

    // A character that is not in ASCII and is not a letter, such as →, is an
    // operator too.
    operator: _ => choice(
      ...NAMED,
      token(choice(...OPERATORS, /[^\x00-\x7F\p{L}\s]/)),
    ),

    // A comment, or the #! line of a script.
    comment: _ => token(choice(
      new RegExp(comment(3)),
      /#![ \t]?\/[^\n]*/,
    )),
  },
});
