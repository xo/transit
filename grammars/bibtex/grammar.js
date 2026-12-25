/**
 * @file A small grammar of BibTeX and BibLaTeX
 * @license MIT
 */

// xo writes this grammar from the documentation of BibTeX and from the
// manual of BibLaTeX, for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A file
// is a list of entries. An entry is a type such as @article, and a body in
// braces or in parentheses. The body is a flat list of a key, fields and
// commas, so a comma that is not there is not an error. The grammar knows no
// type and no field by name, except the types @string, @preamble and
// @comment, which have forms of their own.
//
// A value is a list of parts with # between them. A part is a text in
// braces, a text in quotes, a number or the name of an abbreviation. A text
// can hold groups in braces, commands of TeX such as \"o or \emph, and math.
//
// BibTeX reads each text between two entries as a comment. A line of such a
// text is a node text, and a line that starts with % is a node comment. A %
// in a value is a part of the text.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns a token of the type of an entry, such as @string. BibTeX does not
 * tell a capital letter from a small letter in it.
 *
 * @param {string} name
 */
function type(name) {
  const letters = [...name].map(c => `[${c}${c.toUpperCase()}]`).join('');
  return new RegExp(`@[ \\t]*${letters}`);
}

module.exports = grammar({
  name: 'bibtex',

  extras: _ => [/\s/],

  conflicts: $ => [
    [$.field],
  ],

  rules: {
    source_file: $ => repeat(choice(
      $.comment_entry,
      $.preamble,
      $.string_definition,
      $.entry,
      $.comment,
      $.text,
    )),

    // The text after @comment, as JabRef writes it, is in braces.
    comment_entry: $ => prec.right(seq(
      type('comment'),
      optional($._comment_group),
    )),

    _comment_group: $ => seq(
      '{',
      repeat(choice(/[^{}\s][^{}]*/, $._comment_group)),
      '}',
    ),

    preamble: $ => seq(
      alias(type('preamble'), $.entry_type),
      choice(
        seq('{', optional($._value), '}'),
        seq('(', optional($._value), ')'),
      ),
    ),

    // An abbreviation, as in @string{acm = "ACM Press"}.
    string_definition: $ => seq(
      alias(type('string'), $.entry_type),
      $._body,
    ),

    entry: $ => seq($.entry_type, $._body),

    entry_type: _ => /@[ \t]*[A-Za-z]+/,

    _body: $ => choice(
      seq('{', repeat($._item), '}'),
      seq('(', repeat($._item), ')'),
    ),

    _item: $ => choice(
      alias($._name, $.key),
      $.field,
      $.comment,
      ',',
    ),

    // A field with no value is a field that a person still writes. A name
    // after = is the value, or the name of the next field if a = follows it.
    // So the parser tries both.
    field: $ => seq(
      field('name', alias($._name, $.field_name)),
      '=',
      optional($._value),
    ),

    _value: $ => prec.right(seq(
      $._part,
      repeat($._next_part),
    )),

    _next_part: $ => prec.right(seq('#', optional($._part))),

    _part: $ => choice(
      $.braced_text,
      $.quoted_text,
      $.number,
      prec.dynamic(1, alias($._name, $.abbreviation)),
    ),

    braced_text: $ => seq('{', repeat($._text_item), '}'),

    quoted_text: $ => seq(
      '"',
      repeat(choice(
        alias($._quoted_word, $.text_content),
        $.command,
        $.math,
        $.group,
        '$',
      )),
      '"',
    ),

    // A group in braces in a value, as in {The {GNU} manual}.
    group: $ => seq('{', repeat($._text_item), '}'),

    _text_item: $ => choice(
      $.text_content,
      $.command,
      $.math,
      $.group,
      '$',
    ),

    text_content: _ => /[^{}\\$\s][^{}\\$]*/,

    _quoted_word: _ => /[^{}\\$"\s][^{}\\$"]*/,

    // A command of TeX, such as \emph, \& or \".
    command: _ => /\\([A-Za-z]+|[^A-Za-z])/,

    // Math, as in $x^{2}$. It can hold one level of braces.
    math: _ => /\$([^${}\\]|\\[^{}]|\\[{}]|\{[^${}]*\})+\$/,

    number: _ => /[0-9]+/,

    // A key, the name of a field or the name of an abbreviation. A key can
    // hold a pair of parentheses, as in smith(2020).
    _name: _ => /([^\s,{}()="#%\\]|\([^\s,{}()="#%\\]*\))+/,

    comment: _ => /%[^\n]*/,

    // A line of text between two entries.
    text: _ => /[^@%\s][^\n]*/,
  },
});
