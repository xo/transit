/**
 * @file A small grammar of Gherkin
 * @license MIT
 */

// xo writes this grammar from the reference of Gherkin in the documentation
// of Cucumber, for the code blocks of Markdown (D145). It copies no grammar
// of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a comment, a line of tags, a header such as
// Feature: or Scenario:, a step, a row of a table or a line of a description.
// Only a doc string spans more than one line. The grammar does not nest the
// scenarios in their feature or the steps in their scenario.
//
// The keywords of a header and of a step are one node keyword, which holds
// an anonymous node with the text of the keyword, such as "Given". The
// grammar reads only the keywords of English. A step keyword starts a step
// only at the start of a line.
//
// The text of a step, a header or a description is a list of words, strings
// in double quotes, numbers and placeholders such as <name>. A cell of a
// table is one token. A doc string opens and closes with """ or ```. The
// content type after the opening delimiter, as in """json, names the
// language of the content.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords that start a header. Each one ends with a colon.
const HEADERS = [
  'Feature:', 'Business Need:', 'Ability:', 'Rule:', 'Background:',
  'Example:', 'Scenario:', 'Scenario Outline:', 'Scenario Template:',
  'Examples:', 'Scenarios:',
];

// The keywords that start a step.
const STEPS = ['Given', 'When', 'Then', 'And', 'But', '*'];

// The delimiters of a doc string, with the name of each form.
const DELIMITERS = [
  ['quotes', '"""'],
  ['backticks', '```'],
];

/**
 * Returns the rules of the doc string with the delimiter d.
 *
 * @param {string} name
 * @param {string} d
 */
function docString(name, d) {
  const close = new RegExp(`${d}[ \\t]*`);
  return {
    [`_${name}_doc_string`]: $ => prec.right(seq(
      alias(token(prec(1, d)), $.delimiter),
      optional($.media_type),
      $._newline,
      optional(alias($[`_${name}_content`], $.content)),
      optional(alias(token(prec(3, close)), $.delimiter)),
    )),
    [`_${name}_content`]: $ => prec.right(repeat1(
      choice($._content_line, $._newline),
    )),
  };
}

module.exports = grammar({
  name: 'gherkin',

  extras: _ => [
    /[ \t﻿]/,
  ],

  rules: {
    // A line ends at a newline or at the end of the input. A doc string
    // holds the newlines in it, and a doc string that does not close runs to
    // the end of the input.
    source_file: $ => seq(
      repeat(choice(
        seq($._line, $._newline),
        $.doc_string,
        $._newline,
      )),
      optional($._line),
    ),

    _line: $ => choice(
      $.comment,
      $.tags,
      $.header,
      $.step,
      $.table_row,
      $.description,
    ),

    // A line of tags, such as @smoke @wip.
    tags: $ => seq(repeat1($.tag), optional($.comment)),

    tag: _ => /@[^\s@#]+/,

    // A header, such as Feature: Login or Scenario Outline: Add <a>.
    header: $ => seq(
      alias($._header_keyword, $.keyword),
      optional(alias($._text, $.title)),
    ),

    _header_keyword: _ => choice(...HEADERS),

    step: $ => seq(
      alias($._step_keyword, $.keyword),
      optional(alias($._text, $.text)),
    ),

    _step_keyword: _ => choice(...STEPS),

    // A row of a table, such as | a | b |.
    table_row: $ => seq(
      '|',
      repeat(seq(optional($.cell), '|')),
      optional($.cell),
    ),

    // A cell of a table. A backslash escapes a | in it.
    cell: _ => /([^|\\\s]|\\.)(([^|\\\r\n]|\\.)*([^|\\\s]|\\.))?/,

    description: $ => $._text,

    _text: $ => prec.right(repeat1(choice(
      $.string,
      $.number,
      $.placeholder,
      $._word,
      $._punctuation,
    ))),

    doc_string: $ => choice(
      ...DELIMITERS.map(([name]) => $[`_${name}_doc_string`]),
    ),

    ...Object.assign({}, ...DELIMITERS.map(([name, d]) =>
      docString(String(name), String(d)))),

    // The content type of a doc string, such as json.
    media_type: _ => /[^\s`"]+/,

    // A line of a doc string. Its precedence is the highest, so that the
    // text of the line is never a token of Gherkin. A closing delimiter comes
    // first in the grammar, so it wins over a line with the same text.
    _content_line: _ => token(prec(3, /[^\r\n]+/)),

    // A string in double quotes, such as an argument of a step.
    string: _ => /"([^"\\\r\n]|\\.)*"/,

    // A placeholder of a scenario outline, such as <amount>.
    placeholder: _ => /<[^<>\s]([^<>\r\n]*[^<>\s])?>/,

    // The rule comes before the rule _word, because the token that comes
    // first wins when two tokens match the same text.
    number: _ => /-?[0-9]+(\.[0-9]+)?/,

    // A comment, # to the end of the line. It can start only a line, so a #
    // in the text of a step is a word.
    comment: _ => /#[^\r\n]*/,

    // A word of text. It cannot start with a character that starts another
    // token, but a character such as @ or # can come in it.
    _word: _ => /[^\s"<`|]+/,

    _punctuation: _ => /["<`|]/,

    _newline: _ => /\r?\n/,
  },
});
