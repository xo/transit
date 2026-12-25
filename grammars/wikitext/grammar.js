/**
 * @file A small grammar of Wikitext, the markup of MediaWiki
 * @license MIT
 */

// xo writes this grammar from the help pages on mediawiki.org about
// formatting, links, tables, templates and parser functions, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a heading, a rule, a redirect, an item of a
// list, a part of a table or a line of text.
//
// A template and a table can span lines and hold each other, so the grammar
// does not nest them. The marks of a template, {{ and }}, the mark | and the
// marks of a table are parts of a line. So a template that does not close is
// not an error. A name and a = after a | is the name of a parameter or of an
// attribute.
//
// Only a link, bold text and italic text hold other parts. Each one ends at
// the end of its line at the latest.
//
// Only a text that is not Wikitext spans more than one line: a comment, and
// the content of the tags syntaxhighlight, source, nowiki, pre, math, chem
// and templatedata.
//
// The grammar has no extras. A space is a token of its own, so that a mark
// such as * is the start of a line.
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

// The tags whose content is not Wikitext: the name of the rule, and the names
// of the tags.
const RAW_TAGS = [
  ['syntaxhighlight', ['syntaxhighlight', 'source']],
  ['nowiki', ['nowiki']],
  ['pre', ['pre']],
  ['math', ['math', 'chem', 'ce']],
  ['json', ['templatedata', 'mapframe', 'maplink', 'graph']],
];

/**
 * Returns the rules of a tag of RAW_TAGS: the element, its content and its
 * tokens. The precedence of the content is above the precedence of the other
 * tokens, so that its text is never a token of Wikitext. Its < is a pattern
 * and not a string, because a string is a node, and an injection leaves out
 * the nodes in the content.
 *
 * @param {string} name
 * @param {string[]} tags
 */
function rawElement(name, tags) {
  const names = `(${tags.map(anyCase).join('|')})`;
  return {
    [`${name}_element`]: (/** @type {any} */ $) => prec.right(seq(
      '<',
      alias($[`_${name}_name`], $.tag_name),
      name === 'syntaxhighlight' ?
        repeat(choice(
          $._space,
          $.language_attribute,
          $.attribute,
        )) :
        optional(choice($._attributes, $._space)),
      optional(choice(
        alias($._empty_end, '/>'),
        seq(
          alias($._tag_end, '>'),
          optional(alias($[`_${name}_content`], $.content)),
          optional(alias($[`_${name}_close`], $.closing_tag)),
        ),
      )),
    )),
    // The name of the element and the name of any other tag have the same
    // precedence, so that the longer one wins, as in <center> and <ce>.
    [`_${name}_name`]: () => token(prec(1, new RegExp(names))),
    [`_${name}_content`]: (/** @type {any} */ $) => prec.right(repeat1(choice(
      token(prec(6, /[^<]+/)),
      token(prec(6, /</)),
    ))),
    [`_${name}_close`]: () => token(prec(7,
      new RegExp(`<\\/${names}[ \\t]*>`),
    )),
  };
}

module.exports = grammar({
  name: 'wikitext',

  extras: _ => [],

  rules: {
    // A line ends at a newline or at the end of the input. A comment and the
    // elements of RAW_TAGS hold the newlines in them.
    document: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      $.heading,
      seq($.horizontal_rule, optional($._inlines)),
      $.list_item,
      seq($.redirect, optional($._inlines)),
      seq(optional($._space), $._table_line),
      $._inlines,
    ),

    // A heading, as in == Title ==.
    heading: $ => seq(
      choice(
        $.h1_marker,
        $.h2_marker,
        $.h3_marker,
        $.h4_marker,
        $.h5_marker,
        $.h6_marker,
      ),
      repeat(choice(
        $._part,
        ']',
        alias($._equals, $.heading_end),
      )),
    ),

    h1_marker: _ => token(prec(1, '=')),
    h2_marker: _ => token(prec(1, '==')),
    h3_marker: _ => token(prec(1, '===')),
    h4_marker: _ => token(prec(1, '====')),
    h5_marker: _ => token(prec(1, '=====')),
    h6_marker: _ => token(prec(1, /======+/)),

    horizontal_rule: _ => token(prec(1, /-----*/)),

    // An item of a list, as in * One, ## Two, : Indent or ; Term.
    list_item: $ => seq(
      $.list_marker,
      optional(choice($._table_line, $._inlines)),
    ),

    list_marker: _ => token(prec(1, /[*#:;]+[ \t]*/)),

    redirect: _ => token(prec(1,
      new RegExp(`#[ \\t]*${anyCase('redirect')}:?`),
    )),

    // The parts of a table that start a line: {| and |} around the table, |-
    // before a row, |+ before the caption and ! before the cells of a header.
    // The | before the other cells is a part of a text.
    _table_line: $ => choice(
      seq(
        alias($._table_start, $.table_mark),
        optional($._attributes),
        optional($._inlines),
      ),
      seq(
        alias($._row_start, $.table_mark),
        optional($._attributes),
        optional($._inlines),
      ),
      seq(
        alias(choice($._table_end, $._caption_start), $.table_mark),
        optional($._inlines),
      ),
      seq(
        alias($._header_start, $.table_mark),
        optional($._named_values),
        optional($._inlines),
      ),
      seq(
        alias($._pipe_template_end, '}}'),
        optional($._inlines),
      ),
      seq(
        alias($._pipe_parameter_end, '}}}'),
        optional($._inlines),
      ),
    ),

    _table_start: _ => token(prec(1, '{|')),
    _table_end: _ => token(prec(1, '|}')),
    _row_start: _ => token(prec(1, /\|--*/)),
    _caption_start: _ => token(prec(1, '|+')),
    _header_start: _ => token(prec(1, '!')),

    // A | at the start of a line and the end of a template after it, which is
    // not the end of a table.
    _pipe_template_end: _ => token(prec(1, '|}}')),
    _pipe_parameter_end: _ => token(prec(1, '|}}}')),

    _attributes: $ => prec.right(seq(
      repeat1(seq(optional($._space), $.attribute)),
      optional($._space),
    )),

    // An attribute of a tag or of a table, as in class="wikitable".
    attribute: $ => prec.right(seq(
      $.attribute_name,
      optional(seq(
        alias($._assign, '='),
        optional($.attribute_value),
      )),
    )),

    // The attribute of a syntaxhighlight tag that names the language.
    language_attribute: $ => prec.right(seq(
      alias($._lang, $.attribute_name),
      optional(seq(
        alias($._assign, '='),
        optional(choice(
          seq($._quote, optional($.language), optional($._quote)),
          $.language,
        )),
      )),
    )),

    _lang: _ => token(prec(1, new RegExp(anyCase('lang')))),

    _quote: _ => token(prec(1, /["']/)),

    language: _ => token(prec(1, /[^ \t\r\n"'<>\/=]+/)),

    // The value comes before the name, because the token that comes first wins
    // when two tokens match the same text.
    attribute_value: _ => token(prec(1, choice(
      /"[^"\r\n]*"/,
      /'[^'\r\n]*'/,
      /[^ \t\r\n"'<>=|{}\[\]]+/,
    ))),

    attribute_name: _ => token(prec(1, /[A-Za-z_:][A-Za-z0-9_:.-]*/)),

    _assign: _ => token(prec(1, /[ \t]*=[ \t]*/)),

    _inlines: $ => prec.right(repeat1(choice($._part, $._equals, ']'))),

    // The parts of a text. A link and an external link end at a ], so a ] is
    // not a part here.
    _part: $ => choice(
      $.bold,
      $.italic,
      $.bold_italic,
      $._base,
    ),

    _base: $ => choice(
      $.link,
      $.external_link,
      $.url,
      $._template_start,
      '}}',
      $._parameter_start,
      '}}}',
      $._separator,
      $.comment,
      ...RAW_TAGS.map(([name]) => $[`${name}_element`]),
      $.tag,
      $.closing_tag,
      $.behavior_switch,
      $.signature,
      $.entity,
      $._text,
      $._space,
    ),

    // Bold and italic text. A text that does not close ends at the end of its
    // line, as MediaWiki does it.
    bold: $ => prec.right(seq(
      '\'\'\'',
      repeat(choice($._base, $._equals, alias($._inner_italic, $.italic))),
      optional(choice('\'\'\'', '\'\'\'\'\'')),
    )),

    italic: $ => prec.right(seq(
      '\'\'',
      repeat(choice($._base, $._equals, alias($._inner_bold, $.bold))),
      optional(choice('\'\'', '\'\'\'\'\'')),
    )),

    _inner_italic: $ => prec.right(seq(
      '\'\'',
      repeat(choice($._base, $._equals)),
      optional('\'\''),
    )),

    _inner_bold: $ => prec.right(seq(
      '\'\'\'',
      repeat(choice($._base, $._equals)),
      optional('\'\'\''),
    )),

    // Text that is bold and italic. One of the two can end before the other.
    bold_italic: $ => prec.right(seq(
      '\'\'\'\'\'',
      repeat(choice($._base, $._equals)),
      optional(choice(
        '\'\'\'\'\'',
        seq(
          '\'\'\'',
          repeat(choice($._base, $._equals)),
          optional('\'\''),
        ),
        seq(
          '\'\'',
          repeat(choice($._base, $._equals)),
          optional('\'\'\''),
        ),
      )),
    )),

    // A link to a page or a file, as in [[Help:Links|the help]].
    link: $ => prec.right(seq(
      '[[',
      optional($.link_target),
      repeat(choice($._part, $._equals, ']')),
      optional(prec(1, seq(']', ']'))),
    )),

    link_target: _ => token(prec(1, /[^ \t|\[\]{}<>\r\n][^|\[\]{}<>\r\n]*/)),

    // A link to another site, as in [https://example.com the site].
    external_link: $ => prec.right(seq(
      '[',
      choice($.url, alias($._relative_url, $.url)),
      repeat(choice($._part, $._equals)),
      optional(']'),
    )),

    // A period or a comma at the end of a URL is text.
    url: _ => token(choice(
      /(https?|ftps?|ircs?|git|ssh|news):\/\/([^ \t\r\n\[\]<>"|{}']*[^ \t\r\n\[\]<>"|{}'.,;:!?)])/,
      /(mailto|tel):[^ \t\r\n\[\]<>"|{}']+/,
    )),

    _relative_url: _ => /\/\/[^ \t\r\n\[\]<>"|{}']+/,

    // The start of a template, as in {{Infobox or {{#if:.
    _template_start: $ => prec.right(seq(
      '{{',
      optional($._space),
      optional(alias($._template_modifier, $.function_name)),
      optional(choice($.function_name, $.template_name)),
    )),

    _template_modifier: _ => token(prec(2,
      /(subst|safesubst|msg|msgnw|raw|int):/,
    )),

    // The name of a parser function, with the colon after it.
    function_name: _ => token(prec(2, choice(
      /#[A-Za-z]+:?/,
      /(lc|uc|lcfirst|ucfirst|formatnum|padleft|padright|plural|grammar|gender|localurl|fullurl|filepath|canonicalurl|urlencode|anchorencode|ns|nse|DISPLAYTITLE|DEFAULTSORT):/,
    ))),

    template_name: _ => token(prec(1, /[^ \t|{}\[\]<>#\r\n][^|{}\[\]<>#\r\n]*/)),

    // The start of a parameter of a template, as in {{{1|.
    _parameter_start: $ => prec.right(seq('{{{', optional($.parameter))),

    parameter: _ => token(prec(1, /[^|{}\[\]<>\r\n]+/)),

    // A mark between two arguments or two cells. A name with its = can follow
    // it, as in | name = Ann or | style="color: red" | text.
    _separator: $ => prec.right(seq(
      choice('|', '||', '!!'),
      optional(choice($._named_values, $._space)),
    )),

    _named_values: $ => prec.right(seq(
      optional($._space),
      $.parameter_name,
      optional(seq(
        alias($._quoted_value, $.attribute_value),
        optional(choice($._named_values, $._space)),
      )),
    )),

    parameter_name: _ => token(prec(1,
      /[^ \t|=\[\]{}<>'"&:\r\n][^|=\[\]{}<>'"&:\r\n]*=/,
    )),

    _quoted_value: _ => token(prec(1, /[ \t]*"[^"|\r\n]*"/)),

    // A comment. It can span lines.
    comment: _ => token(prec(2, /<!--([^-]|-[^-]|--+[^->])*--+>/)),

    ...Object.assign({}, ...RAW_TAGS.map(
      ([name, tags]) => rawElement(
        /** @type {string} */ (name), /** @type {string[]} */ (tags),
      ),
    )),

    // Any other tag, as in <ref name="a"> or <br />.
    tag: $ => prec.right(seq(
      '<',
      $.tag_name,
      optional(choice($._attributes, $._space)),
      optional(choice(alias($._tag_end, '>'), alias($._empty_end, '/>'))),
    )),

    // The end of a tag, with the space before it.
    _tag_end: _ => token(prec(1, /[ \t]*>/)),
    _empty_end: _ => token(prec(1, /[ \t]*\/>/)),

    tag_name: _ => token(prec(1, /[A-Za-z][A-Za-z0-9]*/)),

    closing_tag: _ => /<\/[A-Za-z][^<>\r\n]*>?/,

    // A switch such as __NOTOC__.
    behavior_switch: _ => /__[A-Z]+__/,

    // A signature or a date: three, four or five tildes.
    signature: _ => token(choice('~~~', '~~~~', '~~~~~')),

    entity: _ => /&(#[0-9]+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/,

    // Text: a word, or a character that starts no token of its own. The
    // associativity makes a [ before a URL and a < before a name the start of
    // a link and of a tag.
    _text: _ => prec.right(choice(
      /[^ \t\r\n'\[\]{}<>|=&~_:][^ \t\r\n'\[\]{}<>|=&~:]*/,
      /['{}&~_:]/,
      '[',
      '<',
      '>',
    )),

    _equals: _ => /=+/,

    _space: _ => /[ \t]+/,

    _newline: _ => /\r?\n/,
  },
});
