/**
 * @file A small grammar of Lean
 * @license MIT
 */

// xo writes this grammar from the reference manual of Lean 4, for the code
// blocks of Markdown (D145). It also reads the common forms of Lean 3, such
// as begin ... end. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each command and term, because a program can
// add its own syntax. A source file is a list of items: keywords, commands
// with a #, names, qualified names, accessors, literals, attributes,
// operators and groups in brackets. A line break is white space. The
// highlight query finds the parts of a definition from the order of the
// items, such as the name after def or theorem.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "def". The token identifier is the word of
// the grammar. An operator is a node operator. It holds an anonymous node
// for each reserved operator, such as ":=" or "→". A run of ASCII symbols
// is one operator, and each other symbol, such as ≤ or ∑, is an operator of
// its own.
//
// A name holds letters, digits, _, ', !, ?, Greek letters, the letters of
// mathematics, such as ℕ and 𝓝, and subscripts. The letters λ, Π and Σ are
// not part of a name, as in Lean. A name that starts with a capital letter
// is a node type_identifier, because it is a type or a namespace by custom.
// A qualified name, as in Nat.succ, is a node qualified, which holds a node
// module for its prefix, Nat., and the name after it. A field, as in h.symm
// or p.1, is a name and a node accessor.
//
// Lean does not reserve the names of most tactics, so they are identifiers.
// The highlight query finds a tactic from its place, or from a name that is
// always a tactic, such as rw.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or /- ... -/. A block comment can hold other block comments, to a
// depth of three.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abbrev', 'assume', 'at', 'attribute', 'axiom', 'axioms', 'begin', 'break',
  'by', 'calc', 'catch', 'class', 'constant', 'constants', 'continue',
  'declare_syntax_cat', 'decreasing_by', 'def', 'deriving', 'do', 'elab',
  'elab_rules', 'else', 'end', 'example', 'export', 'extends', 'finally',
  'for', 'forall', 'from', 'fun', 'have', 'hiding', 'if', 'import', 'in',
  'include', 'inductive', 'infix', 'infixl', 'infixr', 'initialize',
  'instance', 'lemma', 'let', 'local', 'macro', 'macro_rules', 'match',
  'meta', 'mut', 'mutual', 'namespace', 'nofun', 'nomatch', 'noncomputable',
  'nonrec', 'notation', 'omit', 'opaque', 'open', 'open_locale', 'override',
  'parameter', 'parameters', 'partial', 'postfix', 'prefix', 'private',
  'protected', 'public', 'renaming', 'repeat', 'return', 'scoped', 'section',
  'set_option', 'show', 'structure', 'suffices', 'syntax', 'termination_by',
  'then', 'theorem', 'throw', 'try', 'universe', 'universes', 'unless',
  'unsafe', 'using', 'variable', 'variables', 'where', 'while', 'with',
];

// The commands that start with a #.
const COMMANDS = [
  '#align', '#align_import', '#check', '#check_failure', '#eval', '#exit',
  '#find', '#guard', '#guard_msgs', '#help', '#lint', '#noalign', '#print',
  '#reduce', '#simp', '#synth', '#where',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = [
  ':', ':=', '=>', '↦', '->', '→', '<-', '←', '|', '..', '.', '@', '·',
  '<;>', '∀', '∃', '∃!', 'Σ', 'Π', '∑', '∏',
];

// The characters of an operator in ASCII.
const SYMBOL = '!#$%&*+\\-/<=>?@\\\\^|~:';

// The letters that start a type, and the other letters outside ASCII. The
// letters λ (U+03BB), Π (U+03A0) and Σ (U+03A3) are not in the lists.
const UPPER = 'A-Z\\u00C0-\\u00D6\\u00D8-\\u00DE\\u0391-\\u039F\\u03A1\\u03A4-\\u03A9ℂℍℕℙℚℝℤ';
const LOWER = 'a-z_\\u00DF-\\u00F6\\u00F8-\\u017F\\u03B1-\\u03BA\\u03BC-\\u03FB\\u1F00-\\u1FFE' +
  '\\u2100-\\u214F\\u{1D49C}-\\u{1D59F}';
const REST = `${UPPER}${LOWER}0-9'!?\\u2080-\\u2089\\u2090-\\u209C\\u1D62-\\u1D6A\\u2C7C`;

/**
 * Returns the pattern of a block comment that opens with /- and closes with
 * -/, and that holds other block comments to the given depth.
 *
 * @param {number} depth
 */
function blockComment(depth) {
  // A part of the comment that does not open or close a comment.
  const plain = '[^/\\-]|/+[^/\\-]|-+[^/\\-]';
  const inner = depth > 1 ? `|/*${blockComment(depth - 1)}` : '';
  return `/-(${plain}${inner})*-+/`;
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

/**
 * Returns a token for a pattern with characters above U+FFFF.
 *
 * @param {string} pattern
 */
function unicode(pattern) {
  return new RegExp(pattern, 'u');
}

module.exports = grammar({
  name: 'lean',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.command,
      $.sorry,
      $.qualified,
      $.type_identifier,
      $.identifier,
      $.accessor,
      $.name_literal,
      $.quoted_token,
      $.string,
      $.interpolated_string,
      $.raw_string,
      $.char,
      $.number,
      $.boolean,
      $.operator,
      ';',
      $.list,
      $.array,
      $.object,
      $.anonymous,
      $.attribute,
    ),

    keyword: _ => choice(...KEYWORDS, 'λ'),

    command: _ => choice(...COMMANDS),

    // A gap in a proof.
    sorry: _ => choice('sorry', 'admit'),

    // A group in parentheses, such as a tuple or an argument (x : Nat).
    list: $ => seq('(', elements($), ')'),

    // A list or an instance argument in brackets.
    array: $ => seq('[', elements($), ']'),

    // A set, a structure or an implicit argument in braces.
    object: $ => seq('{', elements($), '}'),

    // An anonymous constructor, as in ⟨x, h⟩.
    anonymous: $ => seq('⟨', elements($), '⟩'),

    element: $ => repeat1($._item),

    // The attributes of a definition, as in @[simp, inline].
    attribute: $ => seq('@[', elements($), ']'),

    // A qualified name, as in Nat.succ or Mathlib.Data.Nat.Basic. The module
    // is the part up to the last dot. The name is absent in List.{u}.
    qualified: $ => prec.right(seq(
      alias(unicode(`([${UPPER}][${REST}]*\\.)+`), $.module),
      optional(choice(
        alias(token.immediate(unicode(`[${UPPER}][${REST}]*`)), $.type_identifier),
        alias(token.immediate(unicode(`[${LOWER}][${REST}]*|«[^»\\n]*»`)), $.identifier),
      )),
    )),

    // A field, as in h.symm or p.1, or a name in the namespace of the
    // expected type, as in .zero.
    accessor: _ => unicode(`\\.([${UPPER}${LOWER}][${REST}]*|«[^»\\n]*»|[0-9]+)`),

    // A name as a value, as in `Nat.succ or ``List.map.
    name_literal: _ => unicode(`\`\`?[${UPPER}${LOWER}][${REST}]*(\\.[${UPPER}${LOWER}][${REST}]*)*`),

    // A token of a notation of Lean 3, as in ` + `.
    quoted_token: _ => token(prec(1, /`[^`\s(]+`|` ?[^`\sA-Za-z(]+ ?`/)),

    // A string in double quotes, which can span lines. The content has a
    // precedence above the comment, so that -- in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(2, /[^"\\]+/)),
        $.escape_sequence,
        $._backslash,
      )),
      token.immediate('"'),
    ),

    // A string with expressions in it, as in s!"x = {x}".
    interpolated_string: $ => seq(
      alias(/[a-z]!"/, $.string_start),
      repeat(choice(
        token.immediate(prec(2, /[^"\\{]+/)),
        $.interpolation,
        $.escape_sequence,
        $._backslash,
      )),
      token.immediate('"'),
    ),

    interpolation: $ => seq(
      token.immediate(prec(2, '{')),
      repeat(choice($._item, ',')),
      '}',
    ),

    escape_sequence: _ => token.immediate(prec(2, choice(
      /\\[\\"'nrt{]/,
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\\r?\n[ \t]*/,
    ))),

    // A backslash that starts no escape sequence is part of the string.
    _backslash: _ => token.immediate(/\\[^\n]?/),

    // A raw string, as in r"\d" or r#"a"b"#.
    raw_string: _ => token(choice(
      /r"[^"]*"/,
      /r#"([^"]|"+[^"#])*"+#/,
    )),

    // A character in single quotes, as in 'a' or '\n'.
    char: _ => /'([^'\\\n]|\\([\\"'nrt]|x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}))'/,

    // A natural number or a scientific number, in base 10, 16, 8 or 2.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[oO][0-7_]+/,
      /0[bB][01_]+/,
    )),

    boolean: _ => choice('true', 'false'),

    // An operator, such as + or ≤. The last pattern is any symbol that has
    // no other meaning. A token of more than one character is longer, so it
    // wins.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}]+`),
      unicode(`[^\\s\\x00-\\x7F⟨⟩«»${UPPER}${LOWER}]`),
      '\'',
      '`',
    ),

    // A type or a namespace, which starts with a capital letter.
    type_identifier: _ => unicode(`[${UPPER}][${REST}]*`),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text. A name between « and » can hold any character.
    identifier: _ => unicode(`[${LOWER}][${REST}]*|«[^»\\n]*»`),

    comment: _ => token(prec(1, choice(
      /--[^\n]*/,
      new RegExp(blockComment(3)),
    ))),
  },
});
