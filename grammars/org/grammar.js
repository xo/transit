/**
 * @file A small grammar of Org, the markup of Emacs Org mode
 * @license MIT
 */

// xo writes this grammar from the Org manual and from the description of the
// Org syntax on orgmode.org, for the code blocks of Markdown (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a headline, a keyword such as #+TITLE:, a
// comment, a drawer, a property, an item of a list, a row of a table, the
// start or the end of a block, or a line of a paragraph. The grammar does not
// nest the lines by their indentation or by the level of their headline.
//
// Only a block whose text is not Org spans more than one line: a source
// block, an example, a comment block, an export block and an environment of
// LaTeX. The content of the other blocks, such as #+begin_quote, is a list
// of lines like the others.
//
// The grammar has no extras. A space between two parts of a line is a token
// of its own, so that * at the start of a line starts a headline, and * after
// a space is the bullet of a list.
//
// The inline markup is tokens: bold, italic, underlined and struck text,
// verbatim text and code, links, footnotes, timestamps, targets, macros and
// fragments of LaTeX. They cannot nest or span lines. Any other text is
// hidden.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns the source of a pattern that matches word in small letters and in
 * capital letters.
 *
 * @param {string} word
 */
function anyCase(word) {
  return [...word].map(c => `[${c}${c.toUpperCase()}]`).join('');
}

/**
 * Returns the tokens of the start and of the end of the block name, and the
 * content between them. The precedence of the content is above the precedence
 * of the other tokens, so that its text is never a token of Org. The token of
 * the end comes first, because the token that comes first wins when two
 * tokens match the same text.
 *
 * @param {string} name
 */
function rawBlock(name) {
  return {
    [`_begin_${name}`]: () => token(prec(1,
      new RegExp(`#\\+${anyCase('begin')}_${anyCase(name)}`),
    )),
    [`_end_${name}`]: () => token(prec(6,
      new RegExp(`[ \\t]*#\\+${anyCase('end')}_${anyCase(name)}[ \\t]*`),
    )),
    [`_${name}_body`]: (/** @type {any} */ $) => prec.right(seq(
      $._newline,
      optional(alias($[`_${name}_content`], $.content)),
      optional(alias($[`_end_${name}`], $.block_delimiter)),
    )),
    [`_${name}_content`]: (/** @type {any} */ $) => prec.right(repeat1(
      choice($._raw_line, $._newline),
    )),
  };
}

/**
 * Returns the patterns of a text between two marks c. The first pattern is
 * the markup. The second one is a text such as /usr/bin, where a letter
 * follows the second mark. Such a text is not markup.
 *
 * @param {string} c the mark, escaped for a class and for a pattern
 */
function marked(c) {
  return {
    markup: new RegExp(`${c}[^\\s${c}]([^\\r\\n${c}]*[^\\s${c}])?${c}`),
    text: new RegExp(`${c}[^\\s${c}]+${c}[A-Za-z0-9][^\\s\\[\\]|]*`),
  };
}

const BOLD = marked('\\*');
const ITALIC = marked('\\/');
const UNDERLINE = marked('_');
const VERBATIM = marked('=');
const CODE = marked('~');
const STRIKE = marked('\\+');

module.exports = grammar({
  name: 'org',

  extras: _ => [],

  rules: {
    // A line ends at a newline or at the end of the input. A block whose
    // text is not Org holds the newlines in it.
    document: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      $.headline,
      $._space,
      seq(optional($._space), $._body),
      seq($._space, alias($._star_item, $.list_item)),
    ),

    _body: $ => choice(
      $.src_block,
      $.example_block,
      $.comment_block,
      $.export_block,
      seq($.latex_environment, optional($._inlines)),
      $.block_line,
      $.keyword_line,
      $.comment,
      $.drawer,
      $.property_line,
      $.fixed_width,
      $.horizontal_rule,
      $.list_item,
      $.table_rule,
      $.table_row,
      $.paragraph,
    ),

    // A headline, as in ** TODO [#A] Title :tag:.
    headline: $ => seq(
      choice(
        $.stars_1,
        $.stars_2,
        $.stars_3,
        $.stars_4,
        $.stars_5,
        $.stars_6,
      ),
      optional(seq(
        choice($.todo, $.done),
        optional($._space),
      )),
      optional(seq($.priority, optional($._space))),
      optional(seq(
        $._headline_item,
        repeat(choice($._headline_item, $._space)),
      )),
    ),

    _headline_item: $ => choice($._inline, $.tags),

    stars_1: _ => /\*[ \t]+/,
    stars_2: _ => /\*\*[ \t]+/,
    stars_3: _ => /\*\*\*[ \t]+/,
    stars_4: _ => /\*\*\*\*[ \t]+/,
    stars_5: _ => /\*\*\*\*\*[ \t]+/,
    stars_6: _ => /\*\*\*\*\*\*+[ \t]+/,

    // The states of a task that people use most, because a file can define
    // its own.
    todo: _ => choice(
      'TODO', 'NEXT', 'WAITING', 'WAIT', 'HOLD', 'STARTED', 'INPROGRESS',
      'IN-PROGRESS', 'DOING', 'SOMEDAY', 'PROJ', 'COMMENT',
    ),
    done: _ => choice('DONE', 'CANCELLED', 'CANCELED', 'KILL'),

    priority: _ => /\[#[A-Za-z0-9]+\]/,

    tags: _ => /:([A-Za-z0-9_@#%\u0080-\uFFFF]+:)+/,

    // A keyword of the document, as in #+TITLE: Notes.
    keyword_line: $ => seq(
      $.keyword,
      optional($._space),
      optional($.value),
    ),

    keyword: _ => token(prec(1, /#\+[^\s:]+:/)),

    value: _ => /[^\s][^\r\n]*/,

    // A source block, as in #+begin_src python :results output.
    src_block: $ => prec.right(seq(
      alias($._begin_src, $.block_delimiter),
      optional($._space),
      optional(choice(
        alias($._first_arguments, $.arguments),
        seq(
          $.language,
          optional($._space),
          optional(alias($._arguments, $.arguments)),
        ),
      )),
      optional($._src_body),
    )),

    // The content of an export block is in the language after its name.
    export_block: $ => prec.right(seq(
      alias($._begin_export, $.block_delimiter),
      optional($._space),
      optional(seq(
        $.language,
        optional($._space),
        optional(alias($._arguments, $.arguments)),
      )),
      optional($._export_body),
    )),

    example_block: $ => prec.right(seq(
      alias($._begin_example, $.block_delimiter),
      optional($._space),
      optional(alias($._arguments, $.arguments)),
      optional($._example_body),
    )),

    comment_block: $ => prec.right(seq(
      alias($._begin_comment, $.block_delimiter),
      optional($._space),
      optional(alias($._arguments, $.arguments)),
      optional($._comment_body),
    )),

    ...rawBlock('src'),
    ...rawBlock('export'),
    ...rawBlock('example'),
    ...rawBlock('comment'),

    // The start or the end of a block whose content is Org, as in
    // #+begin_quote. The rule comes after the rules of the other blocks,
    // because the token that comes first wins when two tokens match the same
    // text.
    block_line: $ => seq(
      alias($._block_name, $.block_delimiter),
      optional($._space),
      optional(alias($._arguments, $.arguments)),
    ),

    _block_name: _ => token(prec(1,
      new RegExp(`#\\+(${anyCase('begin')}|${anyCase('end')})_[^\\s:]+`),
    )),

    language: _ => /[^\s:"-][^\s]*/,

    // The arguments of a source block with no language.
    _first_arguments: _ => /[:"-][^\r\n]*/,

    _arguments: _ => /[^\s][^\r\n]*/,

    _raw_line: _ => token(prec(6, /[^\r\n]+/)),

    // An environment of LaTeX, as in \begin{align}. It can hold others.
    latex_environment: $ => $._environment,

    _environment: $ => prec.right(seq(
      token(prec(6, /\\begin\{[^{}\r\n]*\}/)),
      repeat(choice(
        $._environment,
        token(prec(6, /[^\\\r\n]+/)),
        token(prec(6, '\\')),
        $._newline,
      )),
      optional(token(prec(6, /\\end\{[^{}\r\n]*\}/))),
    )),

    comment: _ => /#([ \t][^\r\n]*)?/,

    // The start or the end of a drawer.
    drawer: _ => new RegExp(
      `:(${['properties', 'logbook', 'results', 'end'].map(anyCase).join('|')}):`,
    ),

    // A property, as in :ID: 42.
    property_line: $ => seq(
      $.property,
      optional($._space),
      optional($.value),
    ),

    property: _ => /:[^\s:]([^\s:]|:[^\s:])*:/,

    // A line of text with a fixed width, which starts with a colon.
    fixed_width: _ => /:([ \t][^\r\n]*)?/,

    horizontal_rule: _ => /-----+[ \t]*/,

    list_item: $ => seq($.list_marker, optional($._item_text)),

    // A * is a bullet only after a space.
    _star_item: $ => seq(
      alias(/\*[ \t]+/, $.list_marker),
      optional($._item_text),
    ),

    _item_text: $ => choice(
      seq($.checkbox, optional($._space), optional($._item_line)),
      $._item_line,
    ),

    _item_line: $ => choice(
      seq(
        $.term,
        alias($._term_marker, $.term_marker),
        optional($._inlines),
      ),
      $._inlines,
    ),

    list_marker: _ => /([-+]|([0-9]+|[A-Za-z])[.)])[ \t]+/,

    checkbox: _ => /\[[ xX-]\]/,

    // The term of a description list, as in - term :: text.
    term: $ => $._inlines,

    _term_marker: _ => /[ \t]+::[ \t]*/,

    table_rule: _ => /\|-[-+|]*[ \t]*/,

    table_row: $ => seq(
      '|',
      repeat(choice('|', $._inline, $._space)),
    ),

    paragraph: $ => $._inlines,

    _inlines: $ => prec.right(seq(
      $._inline,
      repeat(choice($._inline, $._space)),
    )),

    _inline: $ => choice(
      $.bold,
      $.italic,
      $.underline,
      $.verbatim,
      $.code,
      $.strikethrough,
      $.link,
      $.url,
      $.footnote,
      $.citation,
      $.timestamp,
      $.planning,
      $.cookie,
      $.target,
      $.macro,
      $.inline_call,
      $.export_snippet,
      $.latex_fragment,
      $.entity,
      $._text,
    ),

    bold: _ => BOLD.markup,
    italic: _ => ITALIC.markup,
    underline: _ => UNDERLINE.markup,
    verbatim: _ => VERBATIM.markup,
    code: _ => CODE.markup,
    strikethrough: _ => STRIKE.markup,

    // A link, as in [[https://orgmode.org][Org]]. A link that does not close
    // is not an error.
    link: $ => prec.right(seq(
      '[[',
      optional($.link_target),
      optional(seq('][', optional($.link_description))),
      optional(']]'),
    )),

    link_target: _ => token(prec(1, /([^\[\]\r\n\\]|\\[^\r\n])+/)),

    link_description: _ => token(prec(1, /([^\]\r\n]|\][^\]\r\n])+/)),

    url: _ => /((https?|ftp):\/\/|mailto:|file:|doi:)([^\s\[\]<>|"]*[^\s\[\]<>|"`.,;:!?)])/,

    // A footnote, as in [fn:1] or [fn:: A text].
    footnote: _ => /\[fn:[^\[\]\r\n]*\]/,

    citation: _ => /\[cite(\/[^:\[\]\r\n]*)?:[^\[\]\r\n]*\]/,

    // A date or a range of dates, as in <2024-05-01 Wed 10:00 +1w>.
    timestamp: _ => token(choice(
      /<[0-9]{4}-[0-9]{2}-[0-9]{2}[^<>\r\n]*>(--<[^<>\r\n]*>)?/,
      /\[[0-9]{4}-[0-9]{2}-[0-9]{2}[^\[\]\r\n]*\](--\[[^\[\]\r\n]*\])?/,
    )),

    planning: _ => /(SCHEDULED|DEADLINE|CLOSED|CLOCK):/,

    // The count of the tasks that are done, as in [1/2] or [50%].
    cookie: _ => /\[([0-9]*\/[0-9]*|[0-9]*%)\]/,

    // A target of a link, as in <<name>>, or a radio target.
    target: _ => /<<<?[^<>\r\n]+>?>>/,

    macro: _ => /\{\{\{[^{}\r\n]*\}\}\}/,

    // Code in a line, as in src_python{1 + 1}, or the call of a source block.
    inline_call: _ => token(choice(
      /src_[A-Za-z0-9+-]+(\[[^\]\r\n]*\])?\{[^{}\r\n]*\}/,
      /call_[A-Za-z0-9_-]+(\[[^\]\r\n]*\])?\([^()\r\n]*\)(\[[^\]\r\n]*\])?/,
    )),

    export_snippet: _ => /@@[A-Za-z0-9-]+:([^@\r\n]|@[^@\r\n])*@@/,

    // Math of LaTeX, as in \(x^2\), \[x\] or $x$.
    latex_fragment: _ => token(choice(
      /\\\(([^\\\r\n]|\\[^)\r\n])*\\\)/,
      /\\\[([^\\\r\n]|\\[^\]\r\n])*\\\]/,
      /\$\$[^$\r\n]+\$\$/,
      /\$[^\s$]([^$\r\n]*[^\s$.,;])?\$/,
    )),

    // An entity, as in \alpha or \nbsp{}, or a line break \\.
    entity: _ => /\\([A-Za-z]+(\{\})?|\\)/,

    // Text: a word, a character that starts no token of its own, or a mark
    // that a letter follows. A mark in a word, as in and/or, is text.
    _text: _ => token(choice(
      /[^\s*\/_=~+\[\]<{|\\$@:("]+([*\/_=~+@$]+[^\s*\/_=~+\[\]<{|\\$@:("]+)*/,
      /[*\/_=~+\[\]<{|\\$@:("]/,
      BOLD.text,
      ITALIC.text,
      UNDERLINE.text,
      VERBATIM.text,
      CODE.text,
      STRIKE.text,
    )),

    _space: _ => /[ \t]+/,

    _newline: _ => /\r?\n/,
  },
});
