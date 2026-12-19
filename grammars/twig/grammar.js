/**
 * @file A small grammar of Twig
 * @license MIT
 */

// xo writes this grammar from the documentation of Twig 3, for the code
// blocks of Markdown (D145). It copies no grammar of another project. It
// has the shape of the grammar jinja, but it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, expressions in {{ }}, statements in {% %} and
// comments in {# #}. The grammar does not match a statement, such as
// {% if %}, with its end, such as {% endif %}. The injection query gives the
// text to the grammar htmllite as one document.
//
// A delimiter can have a - or a ~ next to it, as in {%- if x ~%}, which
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
// the name of a tag of an extension, is a name, and the highlight query
// colors it as a keyword.
//
// The grammar needs no external scanner. A block {% verbatim %} ends at the
// first {% endverbatim %}. A token reads such a block when the text in it
// holds no {%. Else the tags of the block are statements.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'apply', 'as', 'autoescape', 'block', 'cache', 'deprecated', 'do',
  'else', 'elseif', 'embed', 'endapply', 'endautoescape', 'endblock',
  'endcache', 'endembed', 'endfor', 'endif', 'endmacro', 'endsandbox',
  'endset', 'endwith', 'ends', 'extends', 'flush', 'for', 'from', 'guard',
  'endguard', 'if', 'ignore', 'import', 'in', 'include', 'is', 'macro',
  'matches', 'missing', 'not', 'only', 'or', 'sandbox', 'set', 'starts',
  'types', 'use', 'with', 'b-and', 'b-or', 'b-xor',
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
 * Returns a regular expression for a block of a tag such as
 * {% verbatim %}: the start tag, the text up to the end tag, and the end
 * tag. The text holds no {%.
 *
 * @param {string} name
 */
function block(name) {
  const tag = n => `\\{%[-~]?\\s*${n}\\s*[-~]?%\\}`;
  return new RegExp(`${tag(name)}([^{]|\\{+[^{%])*\\{*${tag('end' + name)}`);
}

module.exports = grammar({
  name: 'twig',

  extras: _ => [/\s/],

  word: $ => $.identifier,

  rules: {
    template: $ => repeat(choice(
      $.text,
      $.expression,
      $.statement,
      $.verbatim_block,
      $.comment,
    )),

    // The text between the tags. A { that does not start a tag is text.
    // The text does not start with white space.
    text: _ => token(seq(
      choice(/[^{\s]/, /\{[^{%#]/),
      repeat(choice(/[^{]/, /\{[^{%#]/)),
    )),

    expression: $ => seq(
      choice('{{', '{{-', '{{~'),
      repeat(choice($._item, ',')),
      choice('}}', '-}}', '~}}'),
    ),

    statement: $ => seq(
      choice('{%', '{%-', '{%~'),
      repeat(choice($._item, ',')),
      choice('%}', '-%}', '~%}'),
    ),

    // A block {% verbatim %}, which holds text that Twig does not read.
    verbatim_block: _ => token(block('verbatim')),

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
      $.hash,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a macro.
    list: $ => seq('(', elements($), ')'),

    array: $ => seq('[', elements($), ']'),

    hash: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot, as in user.name or user.name(), or after ?., as
    // in user?.name.
    attribute: $ => seq(choice('.', '?.'), choice($.identifier, $.call)),

    // A filter, as in name|upper or price|round(2).
    filter: $ => seq('|', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes can hold an interpolation, as in "#{x}".
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /([^"\\#]|#[^"\\{])+/)),
          $.escape_sequence,
          $.interpolation,
          token.immediate('#'),
        )),
        token.immediate('"'),
      ),
      token(/'([^'\\]|\\(.|\n))*'/),
    ),

    escape_sequence: _ => token.immediate(/\\(.|\n)/),

    interpolation: $ => seq(
      token.immediate('#{'),
      repeat(choice($._item, ',')),
      '}',
    ),

    number: _ => token(/[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?/),

    operator: _ => token(choice(
      '+', '-', '*', '/', '//', '%', '**', '~', '=', '==', '!=', '===',
      '!==', '<', '>', '<=', '>=', '<=>', '..', '?', '?:', '??', '=>',
    )),

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => token(/\{#([^#]|#+[^#}])*#+\}/),
  },
});
