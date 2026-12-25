/**
 * @file A small grammar of roff, with the macros of man and mdoc
 * @license MIT
 */

// xo writes this grammar from the manual of GNU troff and from the manual
// pages groff(7), groff_man(7) and mdoc(7), for the code blocks of Markdown
// (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line that starts with a period or an apostrophe is a
// request or a macro with its arguments. Any other line is text. The grammar
// does not know which macro package a page uses, so it reads the macros of
// man and of mdoc in every page. Their names differ, except in a few cases.
//
// Some macros have rules of their own, because their arguments have a font
// or a meaning: the headings, the macros of a font such as .B and .BR, the
// links, and each macro of mdoc. An argument of mdoc can be the name of
// another macro, as in .Op Fl a Ar file. Any other name is a request, and the
// highlight query tells the requests of roff from the other macros.
//
// Text after \fB is bold and text after \fI is italic, up to the next change
// of the font or the end of the line.
//
// Only an ignored block spans more than one line, from .ig to a line with
// two periods. The body of a macro after .de is a list of lines like the
// others. So are the tables of tbl and the formulas of eqn.
//
// The grammar has no extras. A space between two arguments is a token of its
// own.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The macros of mdoc whose arguments have a meaning: the name of the rule,
// and the names of the macros.
const MDOC_CALLS = [
  ['flag', ['Fl', 'Cm', 'Ic']],
  ['parameter', ['Ar', 'Fa', 'Va', 'Vt', 'Ft']],
  ['name', ['Nm', 'Fn', 'Fo']],
  ['path', ['Pa', 'In']],
  ['constant', ['Dv', 'Er', 'Ev']],
  ['strong', ['Sy']],
  ['emphasis', ['Em']],
  ['literal', ['Li', 'Ql', 'Dl', 'D1']],
  ['reference', ['Xr', 'Lk', 'Mt', 'Sx']],
];

// The other macros of mdoc that can be an argument of a macro.
const MDOC_CALLABLE = [
  'Ac', 'Ad', 'An', 'Ao', 'Ap', 'Aq', 'At', 'Bc', 'Bo', 'Bq', 'Brc', 'Bro',
  'Brq', 'Bsx', 'Bx', 'Cd', 'Dc', 'Do', 'Dq', 'Dx', 'Ec', 'En', 'Eo', 'Es',
  'Fc', 'Fx', 'Ms', 'No', 'Ns', 'Nx', 'Oc', 'Oo', 'Op', 'Ot', 'Ox', 'Pc', 'Pf',
  'Po', 'Pq', 'Qc', 'Qo', 'Qq', 'Sc', 'So', 'Sq', 'St', 'Ta', 'Tn', 'Ux', 'Xc',
  'Xo',
];

// The macros of mdoc that only the start of a line can name.
const MDOC_LINE = [
  '%A', '%B', '%C', '%D', '%I', '%J', '%N', '%O', '%P', '%Q', '%R', '%T', '%U',
  '%V', 'Bd', 'Bf', 'Bk', 'Bl', 'Bt', 'Db', 'Dd', 'Dt', 'Ed', 'Ef', 'Ek', 'El',
  'Ex', 'Fd', 'Hf', 'It', 'Lb', 'Lp', 'Nd', 'Os', 'Pp', 'Re', 'Rs', 'Rv', 'Sm',
  'Ud',
];

/**
 * Returns the source of a pattern that matches the name after an escape: one
 * character, two characters after a parenthesis, or a name in brackets.
 *
 * @param {string} one a pattern of a name with one character
 */
function escapeName(one) {
  return `(${one}|\\([^ \\t\\r\\n][^ \\t\\r\\n]|\\[[^\\]\\r\\n]*\\])`;
}

module.exports = grammar({
  name: 'roff',

  extras: _ => [],

  rules: {
    // A line ends at a newline or at the end of the input. An ignored block
    // holds the newlines in it.
    document: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      alias($._comment_line, $.comment),
      $.block_end,
      $.control_line,
      $._text_line,
    ),

    // A comment at the start of a line, as in .\" or '\" t.
    _comment_line: _ => token(prec(2, /[.'][ \t]*\\+["#][^\r\n]*/)),

    // The end of the body of a macro, as in a line with two periods.
    block_end: _ => token(prec(1, /\.\.[ \t]*/)),

    _text_line: $ => prec.right(repeat1($._text_part)),

    control_line: $ => prec.right(seq(
      $.control,
      optional($._command),
    )),

    control: _ => token(prec(1, /[.'][ \t]*/)),

    _command: $ => choice(
      $.conditional,
      $.ignored_block,
      $.definition,
      $.assignment,
      $.title,
      $.section,
      $.subsection,
      $.bold_macro,
      $.italic_macro,
      $._font_macro,
      $.link_macro,
      $._mdoc_line,
      $.request,
      // A line that starts with an escape, as in .\} or .\$1.
      prec.right(seq($._escape, repeat($._text_part))),
    ),

    // A request or a macro with no rule of its own.
    request: $ => seq(
      alias($._request_name, $.macro_name),
      optional($._arguments),
    ),

    // A condition, as in .if n .br or .ie \n(.g \{\. The command after it can
    // follow a continued line, so it can be on the next line.
    conditional: $ => prec.right(choice(
      seq(
        alias(choice('if', 'ie', 'while'), $.macro_name),
        optional(seq(
          $._space,
          optional(seq(
            optional($.test),
            $.condition,
            optional(seq($._space, optional($._body))),
          )),
        )),
      ),
      prec.right(1, seq(
        alias('el', $.macro_name),
        optional($._space),
        optional($._body),
      )),
    )),

    // The test for a name: d for a definition, r for a register, and so on.
    test: _ => /!?[dmrFcS][ \t]+/,

    condition: $ => $._word,

    _body: $ => choice(
      seq(alias($._block_open, $.brace), optional($._body)),
      $.control_line,
      $._text_line,
    ),

    // The start of a block, with the continued line after it.
    _block_open: _ => token(prec(1, /\\\{[ \t]*(\\\r?\n[ \t]*)?/)),

    // The text from .ig to a line with two periods.
    ignored_block: $ => prec.right(seq(
      alias('ig', $.macro_name),
      optional($._arguments),
      optional(seq(
        $._newline,
        optional(alias($._ignored, $.comment)),
        optional(alias($._ignored_end, $.block_end)),
      )),
    )),

    _ignored: $ => prec.right(repeat1(choice($._ignored_line, $._newline))),

    _ignored_end: _ => token(prec(6, /\.\.[ \t]*/)),
    _ignored_line: _ => token(prec(6, /[^\r\n]+/)),

    // The definition of a macro, as in .de Vb.
    definition: $ => seq(
      alias(choice('de', 'de1', 'dei', 'dei1', 'am', 'am1', 'ami', 'ami1'),
        $.macro_name),
      optional(seq(
        $._space,
        optional(seq($.identifier, optional($._arguments))),
      )),
    ),

    // The definition of a string or of a register, as in .ds Aq ' or
    // .nr rF 0.
    assignment: $ => seq(
      alias(choice('ds', 'ds1', 'as', 'as1', 'nr', 'als', 'aln', 'rn'),
        $.macro_name),
      optional(seq(
        $._space,
        optional(seq(
          alias($.identifier, $.variable_name),
          optional($._arguments),
        )),
      )),
    ),

    identifier: $ => $._word,

    // The title of a page, as in .TH LS 1.
    title: $ => seq(
      alias(choice('TH', 'TL'), $.macro_name),
      optional($._arguments),
    ),

    // A heading. Sh and Ss are macros of mdoc.
    section: $ => seq(
      alias(choice('SH', 'Sh', 'NH'), $.macro_name),
      optional($._arguments),
    ),

    subsection: $ => seq(
      alias(choice('SS', 'Ss'), $.macro_name),
      optional($._arguments),
    ),

    bold_macro: $ => seq(
      alias(choice('B', 'SB'), $.macro_name),
      optional($._arguments),
    ),

    italic_macro: $ => seq(
      alias('I', $.macro_name),
      optional($._arguments),
    ),

    // The macros with two fonts set their arguments in one font and the
    // other in turn, as in .BR ls (1).
    _font_macro: $ => choice(
      seq(alias('BI', $.macro_name), optional($._bold_italic)),
      seq(alias('IB', $.macro_name), optional($._italic_bold)),
      seq(alias('BR', $.macro_name), optional($._bold_roman)),
      seq(alias('RB', $.macro_name), optional($._roman_bold)),
      seq(alias('IR', $.macro_name), optional($._italic_roman)),
      seq(alias('RI', $.macro_name), optional($._roman_italic)),
    ),

    ...Object.fromEntries([
      ['bold', 'italic'],
      ['italic', 'bold'],
      ['bold', 'roman'],
      ['roman', 'bold'],
      ['italic', 'roman'],
      ['roman', 'italic'],
    ].map(([first, second]) => [
      `_${first}_${second}`,
      (/** @type {any} */ $) => seq(
        $._space,
        optional(choice(
          $.comment,
          seq(
            alias($._word, $[`${first}_argument`]),
            optional($[`_${second}_${first}`]),
          ),
        )),
      ),
    ])),

    // A link, as in .UR https://example.com or .MT ann@example.com.
    link_macro: $ => seq(
      alias(choice('UR', 'MT'), $.macro_name),
      optional($._arguments),
    ),

    // A line of mdoc: a macro with its arguments, and the macros that its
    // arguments name.
    _mdoc_line: $ => prec.right(seq(
      choice(
        ...MDOC_CALLS.map(([name]) => $[`${name}_call`]),
        $.macro_call,
        alias($._line_call, $.macro_call),
      ),
      repeat(choice(
        ...MDOC_CALLS.map(([name]) => $[`${name}_call`]),
        $.macro_call,
      )),
    )),

    ...Object.fromEntries(MDOC_CALLS.map(([name, macros]) => [
      `${name}_call`,
      (/** @type {any} */ $) => prec.right(seq(
        alias(
          macros.length > 1 ? token(choice(...macros)) : macros[0],
          $.macro_name,
        ),
        optional($._arguments),
      )),
    ])),

    macro_call: $ => prec.right(seq(
      alias($._callable, $.macro_name),
      optional($._arguments),
    )),

    _line_call: $ => prec.right(seq(
      alias($._line_macro, $.macro_name),
      optional($._arguments),
    )),

    _callable: _ => token(choice(...MDOC_CALLABLE)),
    _line_macro: _ => token(choice(...MDOC_LINE)),

    // The rule comes after the rules with the names of macros, because the
    // token that comes first wins when two tokens match the same text.
    _request_name: _ => /[^ \t\r\n\\"]+/,

    _arguments: $ => prec.right(repeat1(choice(
      $._space,
      $.argument,
      $.comment,
    ))),

    argument: $ => $._word,

    // An argument: parts in quotes and parts with no space.
    _word: $ => prec.right(repeat1(choice(
      $._quoted,
      $._word_part,
    ))),

    // A quote that does not close ends at the end of the line.
    _quoted: $ => prec.right(seq(
      '"',
      repeat($._quoted_part),
      optional('"'),
    )),

    _quoted_part: $ => choice(
      $._quoted_plain,
      alias($._quoted_bold, $.bold),
      alias($._quoted_italic, $.italic),
      $.font,
    ),

    _quoted_plain: $ => choice(
      $._escape,
      $._word_text,
      $._space,
      '""',
    ),

    _word_part: $ => choice(
      $._word_plain,
      alias($._word_bold, $.bold),
      alias($._word_italic, $.italic),
      $.font,
    ),

    _word_plain: $ => choice(
      $._escape,
      $._word_text,
    ),

    _word_text: _ => /[^ \t\r\n\\"]+/,

    _text_part: $ => choice(
      $._text_plain,
      $.bold,
      $.italic,
      $.font,
      $.comment,
    ),

    _text_plain: $ => choice(
      $._escape,
      $._text,
      $._space,
    ),

    _text: _ => /[^ \t\r\n\\]+/,

    // The text after a change of the font. It has one form in a line of text,
    // one in quotes and one in an argument with no quotes, because each form
    // ends at another character.
    ...Object.fromEntries([
      ['', '_text_plain'],
      ['_quoted_', '_quoted_plain'],
      ['_word_', '_word_plain'],
    ].flatMap(([prefix, part]) => ['bold', 'italic'].map(name => [
      `${prefix}${name}`,
      (/** @type {any} */ $) => prec.right(seq(
        alias($[`_${name}_font`], $.font),
        repeat($[part]),
      )),
    ]))),

    // A change of the font, as in \fB, \f(CB or \f[I]. The fonts 2 and 3 are
    // italic and bold.
    _bold_font: _ => /\\+f([B34]|\((CB|BI)|\[(B|CB|BI|CBI)\])/,
    _italic_font: _ => /\\+f([I2]|\(CI|\[(I|CI)\])/,
    font: _ => new RegExp(`\\\\+f${escapeName('[^ \\t\\r\\n(\\[]')}`),

    _escape: $ => choice(
      $.special_character,
      $.variable,
      $.parameter,
      $.brace,
      $.escape,
      $._backslash,
    ),

    // A character by its name, as in \(em, \[u2014] or \C'em'.
    special_character: _ => token(choice(
      /\\\([^ \t\r\n][^ \t\r\n]/,
      /\\\[[^\]\r\n]*\]/,
      /\\[CN]'[^'\r\n]*'/,
    )),

    // A string, as in \*(lq, or a register, as in \n(.g or \n+[count]. In the
    // body of a macro, each one has two backslashes.
    variable: _ => token(choice(
      new RegExp(`\\\\+\\*${escapeName('[^ \\t\\r\\n(\\[]')}`),
      new RegExp(`\\\\+[ngkV][+-]?${escapeName('[^ \\t\\r\\n(\\[]')}`),
    )),

    // An argument of a macro, as in \$1 or \\$@.
    parameter: _ => new RegExp(`\\\\+\\$${escapeName('[0-9*@^]')}`),

    brace: _ => /\\[{}]/,

    // Any other escape: a size, a color, a motion, a character such as \- or
    // \&, or a continued line.
    escape: _ => token(choice(
      /\\s([+-]?[0-9]|[1-3][0-9]|[+-]?\([+-]?[0-9][0-9]|[+-]?\[[^\]\r\n]*\]|[+-]?'[^'\r\n]*')/,
      new RegExp(`\\\\[mMFOY]${escapeName('[^ \\t\\r\\n(\\[]')}`),
      /\\[ABDHLRSXZbhlovwx]'[^'\r\n]*'/,
      /\\[^\r\n"#{}]/,
      /\\\r?\n/,
    )),

    // A backslash at the end of the input.
    _backslash: _ => '\\',

    comment: _ => /\\+["#][^\r\n]*/,

    _space: _ => /[ \t]+/,

    _newline: _ => /\r?\n/,
  },
});
