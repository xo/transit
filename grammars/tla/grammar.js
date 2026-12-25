/**
 * @file A small grammar of TLA+
 * @license MIT
 */

// xo writes this grammar from the book Specifying Systems, the guide of the
// proof language TLA+2 and the manuals of PlusCal, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each definition and formula. A module is a list
// of items: keywords, names, literals, operators, labels of proof steps and
// groups in parentheses, brackets, braces or << and >>. A line of dashes or
// equals signs is a node separator. The grammar has no rule for the
// alignment of /\ and \/. The highlight query finds the parts of a
// definition from the order of the items, such as the name before ==.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "EXTENDS". The token identifier is the word
// of the grammar. An operator is a node operator. It holds an anonymous node
// for each operator, but for an operator that is a word after a backslash,
// such as \in or \cup.
//
// An algorithm of PlusCal is in a comment that starts with --algorithm. It
// is a node algorithm, and it holds items. The words of PlusCal, such as
// while, are keywords only in it, and also in its braces, because the C
// syntax puts statements in braces. An algorithm can also be in a text of
// its own, with no comment around it.
//
// The grammar needs no external scanner. A comment is \* to the end of the
// line, or (* ... *). A block comment can hold other block comments, to a
// depth of three.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'ACTION', 'ASSUME', 'ASSUMPTION', 'AXIOM', 'BY', 'CASE', 'CHOOSE',
  'CONSTANT', 'CONSTANTS', 'COROLLARY', 'DEF', 'DEFINE', 'DEFS', 'DOMAIN',
  'ELSE', 'ENABLED', 'EXCEPT', 'EXTENDS', 'HAVE', 'HIDE', 'IF', 'IN',
  'INSTANCE', 'LAMBDA', 'LEMMA', 'LET', 'LOCAL', 'MODULE', 'NEW', 'OBVIOUS',
  'OMITTED', 'ONLY', 'OTHER', 'PICK', 'PROOF', 'PROPOSITION', 'PROVE',
  'QED', 'RECURSIVE', 'STATE', 'SUBSET', 'SUFFICES', 'TAKE', 'TEMPORAL',
  'THEN', 'THEOREM', 'UNCHANGED', 'UNION', 'USE', 'VARIABLE', 'VARIABLES',
  'WITH', 'WITNESS',
];

// The words of PlusCal.
const PLUSCAL = [
  'algorithm', 'assert', 'await', 'begin', 'call', 'define', 'do', 'either',
  'else', 'elsif', 'end', 'fair', 'goto', 'if', 'macro', 'or', 'print',
  'procedure', 'process', 'return', 'skip', 'then', 'variable', 'variables',
  'when', 'while', 'with',
];

const OPERATORS = [
  '==', '≜', '=', ':', '::', ':=', '::=', '->', '→', '<-', '←', '|->', '↦',
  '.', '!', '@', '\'', '/\\', '\\/', '=>', '<=>', '~>', '-+->', '~', '#',
  '/=', '<', '>', '<=', '=<', '>=', '+', '-', '*', '/', '^', '%', '%%', '&',
  '&&', '|', '||', '++', '--', '**', '//', '^^', '##', '$', '$$', '?', '??',
  '!!', '@@', '...', '..', ':>', '<:', '|-', '-|', '|=', '=|', '[]', '<>',
  '^+', '^*', '^#', '\\',
];

// The letters of a name. TLA+ has names in ASCII only, and the grammar also
// accepts the letters of Latin, Greek and Cyrillic.
const LETTER = 'A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F\\u0386-\\u04FF';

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

module.exports = grammar({
  name: 'tla',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, $.algorithm)),

    _item: $ => choice($._simple, $.object),

    _simple: $ => choice(
      $.keyword,
      $.separator,
      $.step,
      $.boolean,
      $.identifier,
      $.string,
      $.number,
      $.operator,
      ',',
      ';',
      $.list,
      $.array,
      $.tuple,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A line around the name of the module, between two parts of it, or at
    // its end.
    separator: _ => token(choice(/-{4}-*/, /={4}=*/)),

    // The label of a step of a proof, as in <1>2. or <*>.
    step: _ => /<([0-9]+|[*+])>[A-Za-z0-9_]*\.?/,

    // A group in parentheses, such as the arguments of an operator.
    list: $ => seq('(', repeat($._item), ')'),

    // A function, a record or an action in brackets, as in [Next]_vars.
    array: $ => seq('[', repeat($._item), ']'),

    // A set in braces.
    object: $ => seq('{', repeat($._item), '}'),

    // A tuple, as in <<x, y>>.
    tuple: $ => choice(
      seq('<<', repeat($._item), '>>'),
      seq('⟨', repeat($._item), '⟩'),
    ),

    // An algorithm of PlusCal, as in (* --algorithm Swap ... *).
    algorithm: $ => prec.right(seq(
      $.algorithm_start,
      repeat($._statement),
      optional($.algorithm_end),
    )),

    algorithm_start: _ => token(prec(2, /(\(\*+\s*)?--(fair\s+)?algorithm/)),

    algorithm_end: _ => /\*+\)/,

    _statement: $ => choice(
      $._simple,
      alias($._pluscal_keyword, $.keyword),
      alias($.block, $.object),
    ),

    _pluscal_keyword: _ => choice(...PLUSCAL),

    // A block of the C syntax of PlusCal, or a set.
    block: $ => seq('{', repeat($._statement), '}'),

    // A string in double quotes. The content has a precedence above the
    // comment, so that (* in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(3, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(3, /\\[^\n]/)),

    // An integer or a decimal number, or a number in base 2, 8 or 16, as in
    // \b101, \o17 or \hFF.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]+)?/,
      /\\[bB][01]+/,
      /\\[oO][0-7]+/,
      /\\[hH][0-9a-fA-F]+/,
    )),

    boolean: _ => choice('TRUE', 'FALSE'),

    // An operator, such as /\ or \in. The last pattern is a symbol outside
    // ASCII, such as ∧ or ∈.
    operator: _ => choice(
      ...OPERATORS,
      /\\[A-Za-z]+/,
      new RegExp(`[^\\s\\x00-\\x7F${LETTER}⟨⟩]`),
    ),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text. A name can
    // start with a digit, as in 1bMsg.
    identifier: _ => new RegExp(`[0-9]*[${LETTER}][${LETTER}0-9]*`),

    comment: _ => token(choice(
      /\\\*[^\n]*/,
      new RegExp(comment(3)),
    )),
  },
});
