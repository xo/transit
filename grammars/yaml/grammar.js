/**
 * @file A small grammar of YAML
 * @license MIT
 */

// xo writes this grammar from the YAML 1.2.2 specification, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// reads the items of each line: keys before a colon, the dashes of a
// sequence, scalars, anchors, aliases, tags, comments, the markers of a
// document and the directives. It does not nest the items by their
// indentation, so a mapping or a sequence of the block style has no node.
// The collections of the flow style, in brackets and braces, nest.
//
// A plain scalar is a string with no quotes. It is a number, a boolean or
// null when the whole scalar matches the form of the core schema of YAML
// 1.2, such as 42, true or null. So 42 is a number, and 42 apples is a
// string.
//
// The content of a block scalar, after | or >, is one token, from the
// newline after the indicator to the end of the last line of the content.
// The first line that is not empty sets the indentation of the content, and
// the content goes on while each line has at least that indentation or is
// empty. A token cannot count, so the grammar has one token for each
// indentation from 1 to 24 spaces. A block scalar with a deeper indentation
// is read as plain scalars. The grammar does not read the indentation
// indicator of a block scalar, such as |2.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The deepest indentation of the content of a block scalar that the grammar
// reads as one token.
const MAX_INDENT = 24;

// A character of a plain scalar that is not a space, not a colon and not
// the start of a comment, in the block style and in the flow style. The
// flow style also ends a scalar at a comma, a bracket or a brace.
const BLOCK_CHAR = String.raw`[^\s:]|:[^\s]`;
const FLOW_CHAR = String.raw`[^\s:,\[\]{}]|:[^\s,\[\]{}]`;

/**
 * Returns the pattern of a plain scalar. The first character is not an
 * indicator of YAML, but -, ? and : can start a scalar when a character
 * that is not a space follows them, as in -1. A colon that ends the scalar
 * has a space or the end of the line after it, and a # that starts a
 * comment has a space before it.
 *
 * @param {string} first a class of the first characters
 * @param {string} next a class of the characters after -, ? or :
 * @param {string} char the pattern of one later character
 */
function plain(first, next, char) {
  const word = `(${char})*`;
  const later = `(${char.replace('[^\\s:', '[^\\s:#')})`;
  return new RegExp(
    `(${first}|[-?:]${next})${word}([ \\t]+${later}${word})*`,
  );
}

/**
 * Returns the content of a block scalar whose first line has n spaces of
 * indentation.
 *
 * @param {number} n
 */
function blockContent(n) {
  const indent = ' '.repeat(n);
  return token(new RegExp(
    `(\\r?\\n[ \\t]*)*\\r?\\n${indent}[^ \\t\\r\\n][^\\r\\n]*` +
    `((\\r?\\n[ \\t]*)*\\r?\\n${indent}[^\\r\\n]*)*`,
  ));
}

module.exports = grammar({
  name: 'yaml',

  extras: $ => [
    /[ \t\uFEFF]/,
    $.comment,
  ],

  rules: {
    source_file: $ => repeat(choice($._item, $._newline)),

    _item: $ => choice(
      $.directive,
      $.document_start,
      $.document_end,
      '-',
      '?',
      seq($.key, ':'),
      ':',
      $.anchor,
      $.alias,
      $.tag,
      $._scalar,
      $.block_scalar,
      $.flow_sequence,
      $.flow_mapping,
    ),

    // A directive, such as %YAML 1.2.
    directive: _ => /%[^\r\n]*/,

    document_start: _ => token(prec(1, '---')),

    document_end: _ => token(prec(1, '...')),

    // A key of a mapping: the scalar before a colon.
    key: $ => prec(1, $._scalar),

    _scalar: $ => choice(
      $.integer,
      $.float,
      $.boolean,
      $.null,
      $.plain_scalar,
      $.single_quoted_scalar,
      $.double_quoted_scalar,
    ),

    _flow_scalar: $ => choice(
      $.integer,
      $.float,
      $.boolean,
      $.null,
      alias($._flow_plain_scalar, $.plain_scalar),
      $.single_quoted_scalar,
      $.double_quoted_scalar,
    ),

    // A collection of the flow style, such as [a, b] or {a: 1}. It can
    // span lines.
    flow_sequence: $ => seq('[', repeat($._flow_item), ']'),

    flow_mapping: $ => seq('{', repeat($._flow_item), '}'),

    _flow_item: $ => choice(
      ',',
      '?',
      seq(alias($._flow_key, $.key), ':'),
      ':',
      $.anchor,
      $.alias,
      $.tag,
      $._flow_scalar,
      $.flow_sequence,
      $.flow_mapping,
      $._newline,
    ),

    _flow_key: $ => prec(1, $._flow_scalar),

    // A block scalar: the indicator | or >, with the chomping indicator
    // and the indentation indicator, and the lines of its content.
    block_scalar: $ => seq(
      $.block_indicator,
      optional(alias(
        choice(...Array.from({length: MAX_INDENT}, (_, i) => blockContent(i + 1))),
        $.block_content,
      )),
    ),

    block_indicator: _ => /[|>][0-9+-]*/,

    anchor: _ => /&[^\s,\[\]{}]+/,

    alias: _ => /\*[^\s,\[\]{}]+/,

    // A tag, such as !!str, !local or !<tag:yaml.org,2002:str>.
    tag: _ => token(choice(
      /![^\s,\[\]{}]*/,
      /!<[^>\s]*>/,
    )),

    // The scalars of the core schema come before plain_scalar, because the
    // token that comes first wins when two tokens match the same text.
    integer: _ => token(choice(
      /[-+]?[0-9]+/,
      /0o[0-7]+/,
      /0x[0-9a-fA-F]+/,
    )),

    float: _ => token(choice(
      /[-+]?(\.[0-9]+|[0-9]+(\.[0-9]*)?)([eE][-+]?[0-9]+)?/,
      /[-+]?\.(inf|Inf|INF)/,
      /\.(nan|NaN|NAN)/,
    )),

    boolean: _ => token(choice(
      'true', 'True', 'TRUE', 'false', 'False', 'FALSE',
    )),

    null: _ => token(choice('null', 'Null', 'NULL', '~')),

    plain_scalar: _ => token(plain(
      String.raw`[^\s\-?:,\[\]{}#&*!|>'"%@\x60]`,
      String.raw`[^\s]`,
      BLOCK_CHAR,
    )),

    _flow_plain_scalar: _ => token(plain(
      String.raw`[^\s\-?:,\[\]{}#&*!|>'"%@\x60]`,
      String.raw`[^\s,\[\]{}]`,
      FLOW_CHAR,
    )),

    // A quoted scalar ends on its line, so that a quote that does not close
    // does not stop the highlighting of the next lines.
    single_quoted_scalar: _ => /'([^'\r\n]|'')*'/,

    double_quoted_scalar: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\r\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(seq(
      '\\',
      choice(
        /[0abt\tnvfre "\/\\N_LP]/,
        /x[0-9a-fA-F]{2}/,
        /u[0-9a-fA-F]{4}/,
        /U[0-9a-fA-F]{8}/,
        /[^\r\n]/,
      ),
    )),

    comment: _ => /#[^\r\n]*/,

    _newline: _ => /\r?\n/,
  },
});
