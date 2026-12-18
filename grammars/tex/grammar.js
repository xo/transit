/**
 * @file A small grammar of TeX and LaTeX
 * @license MIT
 */

// xo writes this grammar from The TeXbook and from the LaTeX manual, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. TeX
// can change the meaning of each character, so no grammar reads every TeX
// file. This grammar reads a file as a list of items: commands, the begin
// and the end of environments, groups in braces, math, special characters
// and text. It does not match \begin with its \end, so an environment that
// does not close is not an error.
//
// A command is a backslash and a name of letters and @, with an optional *,
// or a backslash and one other character, such as \\ or \%. A group in
// braces or an optional argument in brackets that comes right after a
// command, with no space, is an argument of the command. So the highlight
// query finds the title of \section{Title}. A bracket that does not come
// right after a command is text.
//
// Math is in $...$, $$...$$, \(...\) or \[...\]. In math, ^, _ and & are
// operators, and a command takes only arguments in braces, so that
// \left[ is not the start of an optional argument.
//
// The grammar needs no external scanner. A regular expression reads the
// text of a verbatim environment up to its \end, and the text of \verb up
// to the delimiter after \verb. The delimiter is one of a list of
// characters. The injection query gives the text of a minted environment to
// the language that its first argument names.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The environments whose text is verbatim, with the name of the rule of
// each one.
const VERBATIM = [
  ['verbatim', 'verbatim'],
  ['verbatim*', 'verbatim_star'],
  ['Verbatim', 'fancy_verbatim'],
  ['lstlisting', 'lstlisting'],
  ['minted', 'minted'],
];

// The delimiters of \verb.
const VERB_DELIMITERS = '|!+/"\'=-.:;,~^@#`?<>&';

/**
 * Returns s with each character that a regular expression reads in a
 * special way escaped.
 *
 * @param {string} s
 */
function escapeRegExp(s) {
  return s.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
}

/**
 * Returns a token for text that is not empty and does not hold end. The
 * first character of end must not come again in end. As with the raw text
 * of HTML, a text that holds the first character of end, then a part of
 * end, then the first character of end again, ends before the first one.
 *
 * @param {string} end
 */
function rawText(end) {
  const first = escapeRegExp(end[0]);
  let tail = '';
  for (let i = end.length - 1; i >= 1; i--) {
    const c = escapeRegExp(end[i]);
    const other = `[^${first}${c}]`;
    tail = i === end.length - 1 ? other : `(${other}|${c}${tail})`;
  }
  return token(new RegExp(`([^${first}]|${first}+${tail})+`));
}

module.exports = grammar({
  name: 'tex',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    document: $ => repeat($._item),

    _item: $ => choice(
      $._common,
      $.text,
      $.bracket,
    ),

    // The items that can come in text and in an optional argument.
    _common: $ => choice(
      $.command,
      $.begin,
      $.end,
      $.comment_environment,
      ...VERBATIM.map(([, rule]) => $[`${rule}_environment`]),
      $.inline_verbatim,
      $.curly_group,
      $.inline_math,
      $.display_math,
      $.special_character,
      $.parameter,
    ),

    // A command and its arguments.
    command: $ => seq(
      field('name', $.command_name),
      repeat($._argument),
    ),

    _argument: $ => choice(
      alias($._immediate_curly_group, $.curly_group),
      alias($._immediate_bracket_group, $.bracket_group),
    ),

    command_name: _ => /\\([a-zA-Z@]+\*?|[^a-zA-Z@])/,

    // \begin{name} and its arguments.
    begin: $ => seq(
      field('command', '\\begin'),
      '{',
      field('name', $.environment_name),
      '}',
      repeat($._argument),
    ),

    // \end{name}.
    end: $ => seq(
      field('command', '\\end'),
      '{',
      field('name', $.environment_name),
      '}',
    ),

    environment_name: _ => /[a-zA-Z0-9@*:._-]+/,

    // The environment comment of the package verbatim.
    comment_environment: $ => seq(
      alias('\\begin{comment}', $.begin),
      optional(alias(rawText('\\end{comment}'), $.comment)),
      alias('\\end{comment}', $.end),
    ),

    // A verbatim environment. Its begin can take arguments, as in
    // \begin{minted}{python}.
    ...Object.fromEntries(VERBATIM.map(([name, rule]) => [
      `${rule}_environment`,
      $ => seq(
        alias($[`_${rule}_begin`], $.begin),
        optional(alias(rawText(`\\end{${name}}`), $.verbatim)),
        alias(`\\end{${name}}`, $.end),
      ),
    ])),

    ...Object.fromEntries(VERBATIM.map(([name, rule]) => [
      `_${rule}_begin`,
      $ => seq(`\\begin{${name}}`, repeat($._argument)),
    ])),

    // \verb|text|, \verb*|text| or \lstinline|text|.
    inline_verbatim: _ => token(seq(
      /\\(verb\*?|lstinline)/,
      choice(...[...VERB_DELIMITERS].map(d => {
        const e = escapeRegExp(d);
        return new RegExp(`${e}[^${e}\\n]*${e}`);
      })),
    )),

    // A group in braces.
    curly_group: $ => seq('{', repeat($._item), '}'),

    // A group in braces or brackets right after a command, with no space.
    // The precedence of the bracket is above the precedence of the text, so
    // that [ is not the start of a text.
    _immediate_curly_group: $ => seq(
      token.immediate(prec(1, '{')),
      repeat($._item),
      '}',
    ),

    _immediate_bracket_group: $ => seq(
      token.immediate(prec(1, '[')),
      repeat(choice($._common, alias($._bracket_text, $.text))),
      ']',
    ),

    // Math in $...$ or \(...\).
    inline_math: $ => choice(
      seq('$', repeat($._math_item), '$'),
      seq('\\(', repeat($._math_item), '\\)'),
    ),

    // Math in $$...$$ or \[...\].
    display_math: $ => choice(
      seq('$$', repeat($._math_item), '$$'),
      seq('\\[', repeat($._math_item), '\\]'),
    ),

    _math_item: $ => choice(
      alias($._math_command, $.command),
      $.curly_group,
      $.parameter,
      alias(choice('^', '_', '&'), $.operator),
      alias($._math_text, $.text),
    ),

    // A command in math, with its arguments in braces.
    _math_command: $ => seq(
      field('name', $.command_name),
      repeat(alias($._immediate_curly_group, $.curly_group)),
    ),

    // The characters that TeX reads in a special way in text: & between two
    // cells of a table, and ~, a space where a line cannot break.
    special_character: _ => choice('&', '~'),

    // A parameter of a macro, such as #1, or ##.
    parameter: _ => /#[0-9#]/,

    // A bracket in text.
    bracket: _ => choice('[', ']'),

    text: _ => /[^\\{}$%\s&~#\[\]]+/,

    _bracket_text: _ => /[^\\{}$%\s&~#\]]+/,

    _math_text: _ => /[^\\{}$%\s&#^_]+/,

    comment: _ => /%[^\n]*/,
  },
});
