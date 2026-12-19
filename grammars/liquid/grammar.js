/**
 * @file A small grammar of Liquid
 * @license MIT
 */

// xo writes this grammar from the documentation of the template language
// Liquid of Shopify, for the code blocks of Markdown (D145). It copies no
// grammar of another project. It has the shape of the grammar jinja, but it
// does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, objects in {{ }}, tags in {% %} and comments.
// The grammar does not match a tag, such as {% if %}, with its end, such as
// {% endif %}. The injection query gives the text to the grammar htmllite
// as one document.
//
// A delimiter can have a - next to it, as in {%- if x -%}, which removes
// the white space around the tag.
//
// The grammar does not read the form of each tag. An object and a tag hold
// a list of items: keywords, names, attributes, filters, literals,
// operators and ranges in parentheses. The highlight query finds the parts
// of a tag from the order of the items, such as the name after assign.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "for". The token identifier is the word of
// the grammar. A name can hold a - and end with a ?, as in first-name or
// empty?. The first name of a tag that is not a keyword, such as the name
// of a tag of Shopify, is a name, and the highlight query colors it as a
// keyword. The tag {% liquid %} holds tags with no delimiters, one on each
// line, which are items here too.
//
// The grammar needs no external scanner. A block {% raw %} and a block
// {% comment %} end at the first {% endraw %} or {% endcomment %}. A token
// reads such a block when the text in it holds no {%. Else the tags of the
// block are tags here. A comment can also be a tag that starts with #, as
// in {% # a note %}.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'assign', 'break', 'by', 'capture', 'case', 'contains',
  'continue', 'cycle', 'decrement', 'echo', 'else', 'elsif', 'endcapture',
  'endcase', 'endfor', 'endif', 'endtablerow', 'endunless', 'for', 'if',
  'in', 'include', 'increment', 'layout', 'limit', 'liquid', 'offset',
  'or', 'render', 'reversed', 'tablerow', 'unless', 'when', 'with',
];

/**
 * Returns a regular expression for a block of a tag such as {% raw %}: the
 * start tag, the text up to the end tag, and the end tag. The text holds no
 * {%.
 *
 * @param {string} name
 */
function block(name) {
  const tag = n => `\\{%-?\\s*${n}\\s*-?%\\}`;
  return new RegExp(`${tag(name)}([^{]|\\{+[^{%])*\\{*${tag('end' + name)}`);
}

module.exports = grammar({
  name: 'liquid',

  extras: _ => [/\s/],

  word: $ => $.identifier,

  rules: {
    template: $ => repeat(choice(
      $.text,
      $.object,
      $.tag,
      $.raw_block,
      $.comment,
    )),

    // The text between the tags. A { that does not start a tag is text.
    // The text does not start with white space.
    text: _ => token(seq(
      choice(/[^{\s]/, /\{[^{%]/),
      repeat(choice(/[^{]/, /\{[^{%]/)),
    )),

    // An object, as in {{ product.title | upcase }}.
    object: $ => seq(
      choice('{{', '{{-'),
      repeat($._item),
      choice('}}', '-}}'),
    ),

    tag: $ => seq(
      choice('{%', '{%-'),
      repeat($._item),
      choice('%}', '-%}'),
    ),

    // A block {% raw %}, which holds text that Liquid does not read.
    raw_block: _ => token(block('raw')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.attribute,
      $.index,
      $.filter,
      $.string,
      $.number,
      $.operator,
      $.range,
      ',',
      ':',
    ),

    keyword: _ => choice(...KEYWORDS),

    // The part after a dot, as in product.title.
    attribute: $ => seq('.', $.identifier),

    // An index, as in items[0] or settings["color"].
    index: $ => seq('[', repeat($._item), ']'),

    // A filter, as in title | upcase or price | plus: 1, 2.
    filter: $ => seq('|', $.identifier),

    // A range, as in (1..5).
    range: $ => seq('(', repeat($._item), ')'),

    string: _ => token(choice(
      /"[^"]*"/,
      /'[^']*'/,
    )),

    number: _ => token(seq(optional('-'), /[0-9]+(\.[0-9]+)?/)),

    operator: _ => token(choice(
      '=', '==', '!=', '<>', '<', '>', '<=', '>=', '..',
    )),

    // A name does not end with -, so that x-}} ends with -}}.
    identifier: _ => /[A-Za-z_]([A-Za-z0-9_-]*[A-Za-z0-9_])?\??/,

    // A block {% comment %}, or a tag that starts with #.
    comment: _ => token(choice(
      block('comment'),
      /\{%-?[ \t]*#([^%]|%+[^%}])*%+\}/,
    )),
  },
});
