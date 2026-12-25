/**
 * @file A small grammar of AsciiDoc
 * @license MIT
 */

// xo writes this grammar from the AsciiDoc language documentation of the
// Asciidoctor project, for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a block: a title, an attribute entry, a
// comment, the title or the attributes of a block, an item of a list, the
// term of a description list, a block macro, the delimiter of a block or a
// line of a paragraph. The grammar does not nest the blocks, so the content
// of an example, of a sidebar, of a quote and of a table is a list of lines
// like the others.
//
// Only a verbatim block spans more than one line: a listing, a literal, a
// passthrough, a comment and a fenced code block. Each one but the fenced
// code block has a form for a delimiter of four characters, and a form for a
// longer one. Each form ends at a delimiter that is at least as long.
//
// A source block is a line such as [source,ruby], and the listing or the
// paragraph after it. The language is a node, so that the injection query
// can give the content to its grammar.
//
// The inline parts of a line are tokens: strong and emphasized text,
// monospace, marks, macros, links, cross references, anchors, attribute
// references, callouts and escapes. They cannot nest or span lines. Any
// other text is hidden.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The verbatim blocks: the name of the rule, and the character of the
// delimiter, escaped for a regular expression.
const VERBATIM = [
  ['listing', '-'],
  ['literal', '\\.'],
  ['passthrough', '\\+'],
  ['comment', '\\/'],
];

// The names of the block macros, such as image in image::logo.png[].
const BLOCK_MACROS = [
  'audio', 'endif', 'gist', 'ifdef', 'ifeval', 'ifndef', 'image', 'include',
  'link', 'mermaid', 'plantuml', 'stem', 'toc', 'video', 'xref',
];

// The names of the inline macros, such as kbd in kbd:[Ctrl+C].
const INLINE_MACROS = [
  'anchor', 'asciimath', 'btn', 'footnote', 'footnoteref', 'icon', 'image',
  'indexterm', 'indexterm2', 'kbd', 'latexmath', 'link', 'mailto', 'menu',
  'pass', 'stem', 'xref',
];

/**
 * Returns the rules of a verbatim block of VERBATIM: the form with four
 * characters c, and the form with more.
 *
 * @param {string} name
 * @param {string} c
 */
function verbatim(name, c) {
  const form = (/** @type {any} */ $, /** @type {RegExp} */ delimiter, /** @type {any} */ content) =>
    prec.right(seq(
      alias(token(prec(4, delimiter)), $.block_delimiter),
      optional($._junk),
      optional(seq(
        $._newline,
        optional(alias(content, $.content)),
        optional(alias(token(prec(6, delimiter)), $.block_delimiter)),
      )),
    ));
  const four = new RegExp(`${c}{4}`);
  const more = new RegExp(`${c}{5}${c}*`);
  // The contents are two rules, so that each form has its own states, and
  // the shorter delimiter is a line of the content of the longer form.
  const lines = (/** @type {any} */ $) =>
    prec.right(repeat1(choice($._verbatim_line, $._newline)));
  return {
    [`${name}_block`]: $ => choice(
      form($, four, $[`_${name}_content`]),
      form($, more, $[`_long_${name}_content`]),
    ),
    [`_${name}_content`]: lines,
    [`_long_${name}_content`]: lines,
  };
}

module.exports = grammar({
  name: 'asciidoc',

  extras: _ => [
    /[ \t]/,
  ],

  rules: {
    // A block ends at a newline or at the end of the input. A verbatim block
    // holds the newlines in it. A term at the end of a line holds the
    // newline after it.
    document: $ => seq(
      repeat(choice(
        seq($._line, $._newline),
        alias($._term_line, $.term),
        $._newline,
      )),
      optional($._line),
    ),

    _line: $ => choice(
      $.source_block,
      alias($._source_paragraph, $.source_block),
      ...VERBATIM.map(([name]) => $[`${name}_block`]),
      $.fenced_code_block,
      $.heading,
      $.attribute_entry,
      $.comment,
      $.block_title,
      seq($.block_attributes, optional($.paragraph)),
      seq(
        alias($._structural_delimiter, $.block_delimiter),
        optional($._junk),
      ),
      seq($.thematic_break, optional($.paragraph)),
      $.page_break,
      $.list_item,
      $._text_line,
    ),

    // The lines that can also follow the marker of a list.
    _text_line: $ => choice(
      seq($.term, optional($.paragraph)),
      seq($.admonition, optional($.paragraph)),
      $.block_macro,
      seq(alias($._row_cell_separator, $.cell_separator), optional($.paragraph)),
      $.paragraph,
    ),

    // A title, as in == Title. A title can also start with #, as in
    // Markdown.
    heading: $ => seq(
      choice(
        $.h1_marker,
        $.h2_marker,
        $.h3_marker,
        $.h4_marker,
        $.h5_marker,
        $.h6_marker,
      ),
      optional($._inlines),
    ),

    h1_marker: _ => token(prec(1, /(=|#)[ \t]+/)),
    h2_marker: _ => token(prec(1, /(==|##)[ \t]+/)),
    h3_marker: _ => token(prec(1, /(===|###)[ \t]+/)),
    h4_marker: _ => token(prec(1, /(====|####)[ \t]+/)),
    h5_marker: _ => token(prec(1, /(=====|#####)[ \t]+/)),
    h6_marker: _ => token(prec(1, /(======|######)[ \t]+/)),

    // An attribute entry, as in :toc: left or :!sectnums:.
    attribute_entry: $ => seq(
      $.attribute_name,
      optional($.attribute_value),
    ),

    attribute_name: _ => token(prec(1, /:!?[A-Za-z0-9_][A-Za-z0-9_-]*!?:/)),

    attribute_value: _ => /[^\s][^\r\n]*/,

    comment: _ => token(prec(1, /\/\/[^\r\n]*/)),

    block_title: _ => token(prec(4, /\.[^\s.][^\r\n]*/)),

    // The attributes of a block, as in [NOTE] or [cols="1,2"].
    block_attributes: _ => token(prec(1, /\[("[^"\r\n]*"|[^\]\r\n])*\]/)),

    // The delimiter of a block whose content the grammar reads: an example,
    // a sidebar, a quote, an open block or a table.
    _structural_delimiter: _ => token(prec(1, choice(
      /={4}=*/,
      /\*{4}\**/,
      /_{4}_*/,
      '--',
      /[|,:!]={3}=*/,
    ))),

    // The rest of a line after a delimiter, which AsciiDoc does not allow.
    _junk: _ => /[^\s][^\r\n]*/,

    thematic_break: _ => choice('\'\'\'', '---', '- - -', '***', '* * *'),

    page_break: _ => '<<<',

    // The precedence makes a callout at the start of a line an item.
    list_item: $ => prec(1, seq(
      choice($.list_marker, $.callout),
      optional($.checkbox),
      optional($._text_line),
    )),

    list_marker: _ => token(prec(1, choice(
      /\*+[ \t]+/,
      /\.+[ \t]+/,
      /-[ \t]+/,
      /[0-9]+\.[ \t]+/,
      /[a-zA-Z]\.[ \t]+/,
      /[ivxIVX]+\)[ \t]+/,
    ))),

    checkbox: _ => token(prec(2, /\[[ xX*]\]/)),

    // The term of a description list, as in CPU:: The processor. A space or
    // the end of the line comes after the colons, so that std::vector in a
    // text is not a term. The marker at the end of a line holds the newline.
    term: $ => seq($._inlines, alias($._term_marker, $.term_marker)),
    _term_line: $ => seq(
      $._inlines,
      alias($._term_line_marker, $.term_marker),
    ),

    _term_marker: _ => /(:::?:?|;;)[ \t]+/,
    _term_line_marker: _ => /(:::?:?|;;)[ \t]*\r?\n/,

    admonition: _ => token(prec(1,
      /(NOTE|TIP|IMPORTANT|WARNING|CAUTION):[ \t]+/,
    )),

    // A block macro, as in image::logo.png[Logo] or ifdef::env-github[].
    block_macro: $ => prec.right(seq(
      alias($._block_macro_name, $.macro_name),
      optional(alias($._block_macro_target, $.target)),
      optional($.attribute_list),
      optional($.paragraph),
    )),

    _block_macro_name: _ => token(prec(1, choice(
      ...BLOCK_MACROS.map(name => `${name}::`),
    ))),

    _block_macro_target: _ => token.immediate(prec(1, /[^\s\[\]:][^\r\n\[\]]*/)),

    // A source block: its attributes, and then a listing or a literal block.
    // Lines with a title or with attributes can come between them.
    source_block: $ => prec.right(seq(
      $.source_attributes,
      optional(seq(
        $._newline,
        optional($._block_metadata),
        optional(choice($.listing_block, $.literal_block)),
      )),
    )),

    // A source block whose content is a paragraph.
    _source_paragraph: $ => prec.right(seq(
      $.source_attributes,
      $._newline,
      optional($._block_metadata),
      alias($._source_lines, $.content),
    )),

    _block_metadata: $ => repeat1(seq(
      choice($.block_title, $.block_attributes),
      $._newline,
    )),

    // The attributes of a source block, as in [source,ruby,linenums]. A
    // named attribute, as in [source,subs="verbatim"], is not a language.
    source_attributes: $ => seq(
      alias($._source_open, $.source_style),
      optional($.language),
      optional(alias($._source_rest, $.source_options)),
    ),

    _source_open: _ => token(prec(2,
      /\[((source|listing)([%.#][A-Za-z0-9_-]+)*)?,[ \t]*/,
    )),

    language: _ => /[^\s,\]"'=%]+/,

    _source_rest: _ => token(choice(
      /[,%\]"'][^\r\n]*/,
      /[^\s,\]"'=%]+=[^\r\n]*/,
    )),

    // The lines up to the next blank line. Each token holds the newline
    // after its line.
    _source_lines: $ => prec.right(repeat1($._source_line)),

    _source_line: _ => token(prec(3, /[^\s][^\r\n]*(\r?\n)?/)),

    ...Object.assign({}, ...VERBATIM.map(([name, c]) => verbatim(name, c))),

    // A fenced code block, as in Markdown.
    fenced_code_block: $ => prec.right(seq(
      alias(token(prec(4, '```')), $.block_delimiter),
      optional($.language),
      optional(alias($._source_rest, $.source_options)),
      optional(seq(
        $._newline,
        optional(alias($._lines, $.content)),
        optional(alias(token(prec(6, '```')), $.block_delimiter)),
      )),
    )),

    // The lines of a verbatim block. The precedence of a line is above the
    // precedence of the other tokens, so that its text is never a token of
    // AsciiDoc. A closing delimiter comes first in the grammar, so it wins
    // over a line with the same text.
    _lines: $ => prec.right(repeat1(choice($._verbatim_line, $._newline))),

    _verbatim_line: _ => token(prec(6, /[^\s][^\r\n]*/)),

    paragraph: $ => $._inlines,

    _inlines: $ => prec.right(repeat1($._inline)),

    _inline: $ => choice(
      $.strong,
      $.emphasis,
      $.monospace,
      $.passthrough,
      $.mark,
      $.link,
      $.macro,
      $.email,
      $.cross_reference,
      $.anchor,
      $._reference_link,
      $.callout,
      $.cell_separator,
      $.continuation,
      $.entity,
      $.escape,
      $._text,
    ),

    strong: _ => token(choice(
      /\*[^\s*]([^*\r\n]*[^\s*])?\*/,
      /\*\*([^*\r\n]|\*[^*\r\n])+\*\*/,
      /\*\*\*[^\s*][^*\r\n]*\*\*\*/,
    )),

    emphasis: _ => token(choice(
      /_[^\s_]([^_\r\n]*[^\s_])?_/,
      /__([^_\r\n]|_[^_\r\n])+__/,
    )),

    monospace: _ => token(choice(
      /`[^`\r\n]+`/,
      /``([^`\r\n]|`[^`\r\n])+``/,
    )),

    passthrough: _ => token(choice(
      /\+[^\s+]([^+\r\n]*[^\s+])?\+/,
      /\+\+([^+\r\n]|\+[^+\r\n])+\+\+/,
      /\+\+\+([^+\r\n]|\+[^+\r\n])+\+\+\+/,
    )),

    // Marked text, superscript text and subscript text.
    mark: _ => token(choice(
      /#[^\s#]([^#\r\n]*[^\s#])?#/,
      /##([^#\r\n]|#[^#\r\n])+##/,
      /\^[^\s^]+\^/,
      /~[^\s~]+~/,
    )),

    // A URL, and the text of the link in brackets.
    link: $ => prec.right(seq(
      $.url,
      optional($.attribute_list),
    )),

    url: _ => /(https?|ftp|irc|file):\/\/([^\s\[\]<>"`]*[^\s\[\]<>"`.,;:!?)|])/,

    // An inline macro, as in link:/start[Start] or kbd:[Ctrl+C].
    macro: $ => prec.right(seq(
      $.macro_name,
      optional($.target),
      optional($.attribute_list),
    )),

    macro_name: _ => token(choice(...INLINE_MACROS.map(name => `${name}:`))),

    target: _ => token.immediate(prec(1, /[^\s\[\]:][^\s\[\]]*/)),

    // The text or the attributes of a macro or of a link.
    attribute_list: _ => token.immediate(prec(1,
      /\[("[^"\r\n]*"|\\\]|[^\]\r\n])*\]/,
    )),

    email: _ => /[A-Za-z0-9][A-Za-z0-9.+_-]*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/,

    // A cross reference, as in <<install,Installation>>.
    cross_reference: _ => /<<[^<>\r\n]+>>/,

    // An anchor, as in [[install]], or an item of a bibliography.
    anchor: _ => token(prec(2, choice(
      /\[\[[^\[\]\r\n]+\]\]/,
      /\[\[\[[^\[\]\r\n]+\]\]\]/,
    ))),

    // A reference to an attribute. A path and the text of a link can follow
    // it, as in {url}/docs[Docs].
    _reference_link: $ => prec.right(seq(
      $.attribute_reference,
      optional(alias(token.immediate(prec(1, /\/[^\s\[\]]*/)), $.target)),
      optional($.attribute_list),
    )),

    attribute_reference: _ => /\{[A-Za-z0-9_][A-Za-z0-9_-]*(:[^}\r\n]*)?\}/,

    // The number of a callout, as in <1> or <.>.
    callout: _ => /<([0-9]+|\.)>/,

    // The start of a cell of a table. The numbers of the columns and the
    // rows, the alignment and the style come before it, as in 2+^s|.
    cell_separator: _ => token(choice(
      /[<^>.]*[aehlmsdv]?\|/,
      /[0-9]+(\.[0-9]+)?[+*][<^>.]*[aehlmsdv]?\|/,
    )),

    // A cell that spans rows. Its precedence is above the precedence of the
    // title of a block, which also starts with a period.
    _row_cell_separator: _ => token(prec(5,
      /\.[0-9]+\+[<^>.]*[aehlmsdv]?\|/,
    )),

    // A + on its own attaches the next block to an item of a list. A + at
    // the end of a line breaks the line.
    continuation: _ => '+',

    entity: _ => /&(#[0-9]+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/,

    escape: _ => /\\[^\sA-Za-z0-9]/,

    // Text: a word, a character that starts no token of its own, or a mark
    // that a letter follows. A mark in a word, as in snake_case, is text. A
    // mark that a letter follows does not close, as in *a*b. Its token is
    // longer than the token of strong text.
    _text: _ => token(choice(
      /[^\s*_`#^~<\[\]{&\\|+:;("]+([*_#^~+]+[^\s*_`#^~<\[\]{&\\|+:;("]+)*/,
      /[*_`#^~<\[\]{&\\:;("]/,
      /\*[^\s*]+\*[A-Za-z0-9][^\s\[\]<>]*/,
      /_[^\s_]+_[A-Za-z0-9][^\s\[\]<>]*/,
      /#[^\s#]+#[A-Za-z0-9][^\s\[\]<>]*/,
    )),

    _newline: _ => /\r?\n/,
  },
});
