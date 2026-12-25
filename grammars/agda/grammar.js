/**
 * @file A small grammar of Agda
 * @license MIT
 */

// xo writes this grammar from the user manual of Agda, for the code blocks
// of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression. A source file
// is a list of items: keywords, names, qualified names, literals, reserved
// operators, holes, pragmas and groups in parentheses or braces. The grammar
// has no layout rule. A line break and the indentation are white space. The
// highlight query finds the parts of a declaration from the order of the
// items, such as the name before a colon.
//
// A name of Agda holds almost every character. White space and the
// characters . ; { } ( ) @ " end a name, so x+y, _+_, [] and ≤-refl are
// names. An operator such as + is a name too, and the highlight query finds
// it from its characters. A colon needs white space around it, as in Agda.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "where". A reserved operator is a node
// operator, which holds an anonymous node such as "→". The token identifier
// is the word of the grammar, so a keyword inside a name is not a keyword.
//
// A qualified name is a node qualified, which holds a node module for its
// prefix, such as Data.Nat., and the name after it.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or {- ... -}. A block comment can hold other block comments, to a
// depth of three. A pragma {-# ... #-} is a node of its own. The pragma
// FOREIGN is a node foreign, so that the query of the injections finds its
// code.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'coinductive', 'constructor', 'data', 'do', 'eta-equality',
  'field', 'forall', 'hiding', 'import', 'in', 'inductive', 'infix',
  'infixl', 'infixr', 'instance', 'interleaved', 'let', 'macro', 'module',
  'mutual', 'no-eta-equality', 'opaque', 'open', 'overlap', 'pattern',
  'postulate', 'primitive', 'private', 'public', 'quote', 'quoteTerm',
  'record', 'renaming', 'rewrite', 'syntax', 'tactic', 'unfolding',
  'unquote', 'unquoteDecl', 'unquoteDef', 'using', 'variable', 'where',
  'with',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = [
  '=', '|', '->', '→', ':', '?', '\\', 'λ', '∀', '..', '...', '.', '@', '\'',
];

// The characters that a name cannot hold.
const SPECIAL = '\\s.;{}()@"\\\\⦃⦄';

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

module.exports = grammar({
  name: 'agda',

  extras: $ => [
    /\s/,
    $.comment,
    $.pragma,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice(
      $.keyword,
      $.qualified,
      $.identifier,
      $.string,
      $.char,
      $.number,
      $.operator,
      $.hole,
      ';',
      $.list,
      $.object,
      $.instance,
      $.foreign,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, as in (x : A) or (x + y).
    list: $ => seq('(', repeat($._item), ')'),

    // A group in braces, as in the implicit argument {x : A} or in record
    // { x = 1 }. A group in two braces is a group in a group.
    object: $ => seq('{', repeat($._item), '}'),

    // An instance argument, as in ⦃ eq : Eq A ⦄.
    instance: $ => seq('⦃', repeat($._item), '⦄'),

    // A qualified name, as in Data.Nat, List.map or Nat._+_. The module is
    // the part up to the last dot.
    qualified: $ => prec.right(seq(
      alias(new RegExp(`([^${SPECIAL}'][^${SPECIAL}]*\\.)+`), $.module),
      optional(alias(
        token.immediate(new RegExp(`[^${SPECIAL}']+[^${SPECIAL}]*`)),
        $.identifier,
      )),
    )),

    // A hole, as in {! x !}. The hole ? is an operator.
    hole: _ => token(prec(1, /\{!([^!]|!+[^!}])*!+\}/)),

    // A string in double quotes. The content has a precedence above the
    // comment, so that -- in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(2, /[^"\\\n]+/)),
        $.escape_sequence,
        $._backslash,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(2, choice(
      /\\[abfnrtv\\"'&]/,
      /\\[0-9]+/,
      /\\x[0-9a-fA-F]+/,
      /\\o[0-7]+/,
      /\\[A-Z][A-Z0-9]{1,2}/,
    ))),

    // A backslash that starts no escape sequence is part of the string.
    _backslash: _ => token.immediate(/\\[^\n]?/),

    // A character in single quotes, as in 'a' or '\n'.
    char: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // An integer or a floating-point number. The rule comes before the rule
    // identifier, because the token that comes first wins when two tokens
    // match the same text. So 1 is a number, and 1+n is a name.
    number: _ => token(choice(
      /-?[0-9][0-9_]*(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /-?0x[0-9a-fA-F_]+/,
      /-?0b[01_]+/,
    )),

    operator: _ => choice(...RESERVED),

    // A name, such as suc, _+_, ≤-refl or x₁.
    identifier: _ => new RegExp(`[^${SPECIAL}'][^${SPECIAL}]*`),

    // The code of another language, as in {-# FOREIGN GHC import Data.Text
    // #-}. The backend names the language of the code.
    foreign: $ => seq(
      alias(token(prec(3, /\{-#\s*FOREIGN/)), $.pragma_start),
      field('backend', alias(token.immediate(/\s+[A-Za-z]+/), $.backend)),
      field('code', optional($.code)),
      alias(token.immediate(/#+-\}/), $.pragma_end),
    ),

    code: _ => token.immediate(prec(1, /\s([^#]|#+[^#\-]|#+-[^}#])*/)),

    comment: _ => token(prec(1, choice(
      /--[^\n]*/,
      new RegExp(blockComment(3)),
    ))),

    // A pragma, as in {-# OPTIONS --safe #-}.
    pragma: _ => token(prec(2, /\{-#([^#]|#+[^#\-]|#+-[^}#])*#+-\}/)),
  },
});
