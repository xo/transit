/**
 * @file A small grammar of the Rocq Prover, whose former name is Coq
 * @license MIT
 */

// xo writes this grammar from the reference manual of the Rocq Prover, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// source file is a list of sentences, and each sentence ends with a dot. A
// sentence is a list of items: commands, keywords, names, qualified names,
// literals, operators and groups in parentheses, brackets or braces. The
// grammar does not read the form of each command and term, because a program
// can add its own syntax. A line break is white space.
//
// The words of the commands, such as Theorem or Proof, are not reserved. So
// they are nodes command only at the start of a sentence, and names in every
// other place. The words of the terms and of Ltac, such as match and forall,
// are nodes keyword in every place. Each command and each keyword holds an
// anonymous node with its name. The token identifier is the word of the
// grammar.
//
// A sentence that starts with a name in lower case is a call of a tactic, as
// in intros n. So the highlight query finds a tactic from its place. The
// bullets -, + and * and the braces { and } at the start of a sentence are
// nodes bullet.
//
// A dot with no space after it does not end a sentence. A qualified name, as
// in Nat.add, is a node qualified, which holds a name and a node accessor
// for each part after a dot. A suffix of a number, as in n.+1, is a node
// accessor too.
//
// The grammar needs no external scanner. A comment (* ... *) can hold other
// comments, to a depth of three. A string holds a quote as two quotes.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The words that start a command, and the words that come after them.
const COMMANDS = [
  'Abort', 'About', 'Add', 'Admitted', 'Arguments', 'Axiom', 'Axioms', 'Bind',
  'Canonical', 'Check', 'Class', 'Close', 'CoFixpoint', 'CoInductive',
  'Coercion', 'Combined', 'Compute', 'Conjecture', 'Conjectures',
  'Constraint', 'Constructors', 'Context', 'Corollary', 'Create', 'Declare',
  'Defined', 'Definition', 'Delimit', 'Derive', 'Disable', 'Enable', 'End',
  'Eval', 'Example', 'Existing', 'Extern', 'Extraction', 'Fact', 'Fail',
  'Fixpoint', 'Function', 'Functional', 'Generalizable', 'Global', 'Goal',
  'Hint', 'Hypotheses', 'Hypothesis', 'Identity', 'Implicit', 'Include',
  'Inductive', 'Infix', 'Instance', 'Instances', 'Lemma', 'Let', 'Library',
  'Local', 'Locate', 'Ltac', 'Ltac2', 'ML', 'Module', 'Monomorphic', 'Next',
  'Notation', 'Number', 'Obligation', 'Obligations', 'Opaque', 'Open',
  'Parameter', 'Parameters', 'Polymorphic', 'Primitive', 'Print', 'Printing',
  'Program', 'Projections', 'Proof', 'Property', 'Proposition', 'Qed',
  'Record', 'Recursive', 'Register', 'Relation', 'Remark', 'Require',
  'Reserved', 'Reset', 'Resolve', 'Rewrite', 'Save', 'Scheme', 'Scope',
  'Search', 'SearchPattern', 'SearchRewrite', 'Section', 'Separate', 'Set',
  'Show', 'Solve', 'Strategy', 'Structure', 'SubClass', 'Tactic', 'Test',
  'Theorem', 'Time', 'Timeout', 'Transparent', 'Type', 'Types', 'Undo',
  'Unfold', 'Universe', 'Universes', 'Unset', 'Variable', 'Variables',
  'Variant',
];

const KEYWORDS = [
  'as', 'at', 'by', 'cofix', 'else', 'end', 'exists', 'exists2', 'fix',
  'for', 'forall', 'fun', 'if', 'in', 'is', 'lazymatch', 'let', 'match',
  'multimatch', 'return', 'struct', 'then', 'using', 'where', 'with',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = [
  ':', ':=', '=>', '->', '→', '<-', '|', '|-', '⊢', '@', '..', '∀', '∃', 'λ',
];

// The characters of an operator in ASCII.
const SYMBOL = '!#$%&*+\\-/<=>?@\\\\^|~:';

// The first character of a name, and the other characters. The letter λ
// (U+03BB) is a symbol.
const START = 'A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F' +
  '\\u0386-\\u03BA\\u03BC-\\u03FF\\u0400-\\u04FF\\u1F00-\\u1FFE\\u2100-\\u214F\\u{1D400}-\\u{1D7FF}';
const REST = `${START}0-9'\\u2080-\\u209C\\u1D62-\\u1D6A`;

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
 * Returns a token for a pattern with characters above U+FFFF.
 *
 * @param {string} pattern
 */
function unicode(pattern) {
  return new RegExp(pattern, 'u');
}

module.exports = grammar({
  name: 'rocq',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => seq(
      repeat(choice(
        $.sentence,
        $.bullet,
        $.attribute,
        '.',
      )),
      optional(alias($._open_sentence, $.sentence)),
    ),

    // A command or a tactic, up to its dot.
    sentence: $ => seq($._body, choice('.', '...')),

    // The last sentence of a text can have no dot. Every other sentence needs
    // its dot, so that a word such as Variable in a term does not start a
    // sentence.
    _open_sentence: $ => $._body,

    _body: $ => seq(
      choice($._head, $._simple, $._group),
      repeat($._item),
    ),

    // The words of a command. The words after Import and Export name modules,
    // so they are not commands, as in Require Import Program.
    _head: $ => choice(
      seq(optional($._from), repeat1($.command), optional($._import)),
      $._import,
    ),

    // The start of From Coq Require Import List.
    _from: $ => seq(
      alias('From', $.command),
      choice($.qualified, $.identifier),
    ),

    _import: $ => alias($._import_command, $.command),

    _import_command: _ => choice('Import', 'Export'),

    // A bullet, or a brace around the proof of one goal.
    bullet: _ => choice(/-+/, /\++/, /\*+/, '{', '}'),

    // An attribute of a command, as in #[local] or #[export, program].
    attribute: $ => seq('#[', repeat($._item), ']'),

    command: _ => choice(...COMMANDS),

    _item: $ => choice(
      $._simple,
      $._group,
      $.object,
      alias($._bullet_operator, $.operator),
    ),

    _simple: $ => choice(
      $.keyword,
      $.qualified,
      $.identifier,
      $.accessor,
      $.string,
      $.number,
      $.scope,
      $.operator,
      ',',
      ';',
    ),

    keyword: _ => choice(...KEYWORDS),

    _group: $ => choice($.list, $.array),

    // A group in parentheses, as in (n : nat), or a projection, as in
    // r.(field).
    list: $ => seq(choice('(', '.('), repeat($._item), ')'),

    // A list, a pattern or a list of tactics in brackets.
    array: $ => seq('[', repeat($._item), ']'),

    // A record, a set or an implicit argument in braces. After the selector
    // of a goal, as in 2: { auto. }, it holds the dots of its sentences.
    object: $ => seq('{', repeat(choice($._item, '.')), '}'),

    // A qualified name, as in Nat.add or Coq.Lists.List.
    qualified: $ => prec.right(seq(
      $.identifier,
      repeat1(alias($._field, $.accessor)),
    )),

    _field: _ => token.immediate(unicode(`\\.[${START}][${REST}]*`)),

    // A suffix of the library ssreflect, as in n.+1, p.1 or n.-tuple.
    accessor: _ => /\.([+*\/\-]?[0-9]+|-[a-z]+)/,

    // A string in double quotes, which can span lines.
    string: _ => /"([^"]|"")*"/,

    // An integer or a decimal number, in base 10 or 16.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
    )),

    // The key of a scope, as in (x + y)%Z, or a lemma that a pattern
    // applies, as in intros H%Nat.succ_inj.
    scope: _ => /%[A-Za-z_][A-Za-z0-9_']*(\.[A-Za-z_][A-Za-z0-9_']*)*/,

    // An operator, such as + or ≤. The last pattern is any symbol that has
    // no other meaning.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}]+`),
      unicode(`[^\\s\\x00-\\x7F${REST}]`),
      '\'',
      '`',
    ),

    // The characters of a bullet are operators inside a sentence.
    _bullet_operator: _ => choice(/-+/, /\++/, /\*+/),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => unicode(`[${START}][${REST}]*`),

    comment: _ => token(prec(1, new RegExp(comment(3)))),
  },
});
