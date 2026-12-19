/**
 * @file A small grammar of Jinja
 * @license MIT
 */

// xo writes this grammar from the template designer documentation of
// Jinja, for the code blocks of Markdown (D145). It also reads the
// templates of Django, which have the same tags. It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, expressions in {{ }}, statements in {% %} and
// comments in {# #}. The grammar does not match a statement, such as
// {% if %}, with its end, such as {% endif %}. The injection query gives the
// text to the grammar htmllite as one document.
//
// A delimiter can have a - or a + next to it, as in {%- if x -%}, which
// controls the white space around the tag.
//
// The grammar does not read the form of each statement. An expression and
// a statement hold a list of items: keywords, names, calls, attributes,
// filters, literals, operators and groups in parentheses, brackets or
// braces. A group holds its items in nodes element, one for each part
// between two commas. The highlight query finds the parts of a statement
// from the order of the items, such as the name after block or macro.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "for". The token identifier is the word of
// the grammar. The first name of a statement that is not a keyword, such as
// url or load of Django, is a name, and the highlight query colors it as a
// keyword.
//
// The grammar needs no external scanner. A block {% raw %} and a block
// {% comment %} of Django end at the first {% endraw %} or
// {% endcomment %}. A token reads such a block when the text in it holds no
// {%. Else the tags of the block are statements.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'autoescape', 'block', 'break', 'call', 'context',
  'continue', 'do', 'elif', 'else', 'endautoescape', 'endblock', 'endcall',
  'endfilter', 'endfor', 'endif', 'endmacro', 'endset', 'endtrans',
  'endwith', 'extends', 'filter', 'for', 'from', 'if', 'ignore', 'import',
  'in', 'include', 'is', 'macro', 'missing', 'not', 'or', 'pluralize',
  'recursive', 'required', 'scoped', 'set', 'trans', 'with', 'without',
];

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

/**
 * Returns a regular expression for a block of a tag such as {% raw %}: the
 * start tag, the text up to the end tag, and the end tag. The text holds no
 * {%.
 *
 * @param {string} name
 */
function block(name) {
  const tag = n => `\\{%[-+]?\\s*${n}\\s*[-+]?%\\}`;
  return new RegExp(`${tag(name)}([^{]|\\{+[^{%])*\\{*${tag('end' + name)}`);
}

module.exports = grammar({
  name: 'jinja',

  extras: _ => [/\s/],

  word: $ => $.identifier,

  rules: {
    template: $ => repeat(choice(
      $.text,
      $.expression,
      $.statement,
      $.raw_block,
      $.comment,
    )),

    // The text between the tags. A { that does not start a tag is text.
    // The text does not start with white space.
    text: _ => token(seq(
      choice(/[^{\s]/, /\{[^{%#]/),
      repeat(choice(/[^{]/, /\{[^{%#]/)),
    )),

    expression: $ => seq(
      choice('{{', '{{-', '{{+'),
      repeat(choice($._item, ',')),
      choice('}}', '-}}', '+}}'),
    ),

    statement: $ => seq(
      choice('{%', '{%-', '{%+'),
      repeat(choice($._item, ',')),
      choice('%}', '-%}', '+%}'),
    ),

    // A block {% raw %}, which holds text that Jinja does not read.
    raw_block: _ => token(block('raw')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.call,
      $.attribute,
      $.filter,
      $.string,
      $.number,
      $.operator,
      ':',
      $.list,
      $.array,
      $.dict,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a macro.
    list: $ => seq('(', elements($), ')'),

    array: $ => seq('[', elements($), ']'),

    dict: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot, as in user.name or items.append(x).
    attribute: $ => seq('.', choice($.identifier, $.call)),

    // A filter, as in name|upper or price|round(2). A filter of Django
    // takes its argument after a colon, as in value|default:"none".
    filter: $ => seq('|', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    string: _ => token(choice(
      /"([^"\\]|\\(.|\n))*"/,
      /'([^'\\]|\\(.|\n))*'/,
    )),

    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[oO][0-7_]+/,
      /0[bB][01_]+/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '//', '%', '**', '~', '=', '==', '!=', '<', '>',
      '<=', '>=',
    )),

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A comment {# #}, or a block {% comment %} of Django.
    comment: _ => token(choice(
      /\{#([^#]|#+[^#}])*#+\}/,
      block('comment'),
    )),
  },
});
