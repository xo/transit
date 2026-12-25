/**
 * @file A small grammar of the PO files of GNU gettext
 * @license MIT
 */

// xo writes this grammar from the chapter "The Format of PO Files" of the
// GNU gettext manual, for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a comment, a keyword such as msgid with its
// string, or a string that continues the string of the line before it. The
// grammar does not join the lines of an entry.
//
// The character after the # gives the kind of a comment: a comment of the
// translator, a comment from the source code (#.), the places of the message
// in the source code (#:), the flags of the message (#,), the message before
// a change (#|) and an entry that is out of use (#~).
//
// A string holds escape sequences and the placeholders of the usual format
// strings, such as %s, %(name)s and {name}. A string that continues another
// one can start with the name of a field of the header, such as
// Content-Type.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The fields of the header entry.
const HEADER_FIELDS = [
  'Project-Id-Version', 'Report-Msgid-Bugs-To', 'POT-Creation-Date',
  'PO-Revision-Date', 'Last-Translator', 'Language-Team', 'Language',
  'MIME-Version', 'Content-Type', 'Content-Transfer-Encoding',
  'Plural-Forms', 'X-[A-Za-z0-9-]+',
];

module.exports = grammar({
  name: 'po',

  extras: _ => [
    /[ \t]/,
  ],

  rules: {
    // A line ends at a newline or at the end of the input.
    source_file: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      $.comment,
      $.extracted_comment,
      $.reference_comment,
      $.flag_comment,
      $.previous_comment,
      $.obsolete_comment,
      $.message_line,
      alias($._continued_string, $.string),
      $._unknown_line,
    ),

    // A line that is none of these, such as a keyword that a person still
    // writes.
    _unknown_line: _ => seq(
      /[^ \t\r\n"#\[]+/,
      optional(/[^ \t\r\n][^\r\n]*/),
    ),

    // A comment of the translator. A line such as #===== is a comment too.
    comment: _ => token(choice(
      /#([^:.,|~=\r\n][^\r\n]*)?/,
      /#=([^ \t\r\n][^\r\n]*)?/,
    )),

    extracted_comment: _ => /#\.[^\r\n]*/,

    // The message before a change, as in #| msgid "old".
    previous_comment: _ => /#\|[^\r\n]*/,

    // An entry that is out of use, as in #~ msgid "old".
    obsolete_comment: _ => /#~[^\r\n]*/,

    // The places of a message in the source code, as in #: main.c:12.
    reference_comment: $ => seq('#:', repeat($.reference)),

    // The Unicode characters FSI and PDI go around a file name with spaces.
    reference: _ => token(choice(
      /[^ \t\r\n\u2068]+/,
      /\u2068[^\u2069\r\n]*\u2069?[^ \t\r\n]*/,
    )),

    // The flags of a message, as in #, fuzzy, c-format. The newest versions
    // of gettext also write flags after #=.
    flag_comment: $ => seq(
      choice('#,', alias(/#=[ \t]+/, '#=')),
      repeat(choice($.flag, ',')),
    ),

    flag: _ => /[^ \t\r\n,]+/,

    // A keyword and its string, as in msgstr[0] "one file".
    message_line: $ => seq(
      $.keyword,
      optional($.plural_index),
      repeat($.string),
    ),

    keyword: _ => choice(
      'domain', 'msgctxt', 'msgid', 'msgid_plural', 'msgstr',
    ),

    plural_index: $ => seq('[', optional($.number), optional(']')),

    number: _ => /[0-9]+|N/,

    // A string that does not close ends at the end of its line.
    string: $ => prec.right(seq(
      '"',
      repeat($._string_part),
      optional(token.immediate('"')),
    )),

    // A string on a line of its own.
    _continued_string: $ => prec.right(seq(
      '"',
      optional($.header_field),
      repeat($._string_part),
      optional(token.immediate('"')),
    )),

    // The colon and the space after it are parts of the token, so that a
    // word such as Language in a message is text.
    header_field: _ => token.immediate(prec(1,
      new RegExp(`(${HEADER_FIELDS.join('|')}):[ \\t]`),
    )),

    _string_part: $ => choice(
      $.escape_sequence,
      $.placeholder,
      token.immediate(/[^"\\%{}$\r\n]+/),
      token.immediate(/[%{}$\\]/),
    ),

    escape_sequence: _ => token.immediate(
      /\\([0-7]{1,3}|x[0-9A-Fa-f]{1,2}|[^\r\n])/,
    ),

    // A part of a format string: %s, %1$d and %-5.2f of C, %(name)s of
    // Python, %1 of Qt, %{name} of Ruby, {name} and ${name}.
    placeholder: _ => token.immediate(choice(
      /%([0-9]+\$)?[-+#0']*([0-9]+|\*)?(\.([0-9]+|\*)?)?(hh?|ll?|[qjztL])?[diouxXeEfFgGaAcspn@]/,
      /%<PRI[diouxX][A-Z0-9]+>/,
      /%\([^()"\\\r\n]+\)[-+#0]*[0-9]*(\.[0-9]+)?[diouxXeEfFgGcrs]/,
      /%L?[0-9]{1,2}/,
      '%%',
      /[%$]?\{[^{}"\\ \t\r\n][^{}"\\\r\n]*\}/,
      '{}',
    )),

    _newline: _ => /\r?\n/,
  },
});
