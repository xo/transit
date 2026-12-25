/**
 * @file A small grammar of Mustache
 * @license MIT
 */

// xo writes this grammar from the manual and the specification of Mustache,
// for the code blocks of Markdown (D145). It copies no grammar of another
// project. It has the shape of the grammar handlebars, but it does not
// depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, tags in {{ }} and comments. The grammar does
// not match a section, such as {{#items}}, with its end, such as {{/items}}.
// The injection query gives the text to the grammar htmllite as one
// document.
//
// A sign after the {{ gives the kind of the tag:
//
//   - {{x}}, {{&x}} and {{{x}}} are a node variable.
//   - {{#x}} and {{^x}} are a node section_start.
//   - {{/x}} is a node section_end.
//   - {{>x}} is a node partial. {{>*x}} is one with a dynamic name.
//   - {{<x}} is a node parent, which includes a template with blocks.
//   - {{$x}} is a node block, which a parent can replace.
//   - {{=<% %>=}} is a node set_delimiter.
//
// White space can come before and after the sign. A name is a path, such as
// person.name. The single dot names the context. A tag can hold more than
// one name, because some implementations give arguments or filters to a tag.
//
// The grammar needs no external scanner. So it does not know the delimiters
// that {{=<% %>=}} sets, and the tags with these delimiters are text.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'mustache',

  extras: _ => [/\s/],

  rules: {
    template: $ => repeat(choice(
      $.text,
      // A { at the end of the text.
      alias('{', $.text),
      $.variable,
      $.section_start,
      $.section_end,
      $.partial,
      $.parent,
      $.block,
      $.set_delimiter,
      $.comment,
    )),

    // The text between the tags. A { that does not start a tag is text.
    // The text does not start with white space.
    text: _ => token(seq(
      choice(/[^{\s]/, /\{[^{]/),
      repeat(choice(/[^{]/, /\{[^{]/)),
    )),

    variable: $ => choice(
      seq('{{', optional('&'), repeat($._item), '}}'),
      seq('{{{', repeat($._item), '}}}'),
    ),

    section_start: $ => seq('{{', choice('#', '^'), repeat($._item), '}}'),

    section_end: $ => seq('{{', '/', repeat($._item), '}}'),

    partial: $ => seq('{{', '>', optional('*'), repeat($._item), '}}'),

    parent: $ => seq('{{', '<', optional('*'), repeat($._item), '}}'),

    block: $ => seq('{{', '$', repeat($._item), '}}'),

    // The tag that changes the delimiters, as in {{=<% %>=}}.
    set_delimiter: $ => seq(
      '{{',
      '=',
      $.delimiter,
      $.delimiter,
      '=',
      '}}',
    ),

    delimiter: _ => /[^\s={}]+/,

    _item: $ => choice(
      $.path,
      $.string,
      '|',
    ),

    // A name, or names with a dot between them, as in person.name. The
    // tag {{.}} names the context.
    path: $ => choice(
      seq(
        $.identifier,
        repeat(seq(
          token.immediate('.'),
          alias($._immediate_identifier, $.identifier),
        )),
      ),
      $.context,
    ),

    context: _ => '.',

    // A name can hold any character that is not a sign of a tag, such as
    // the / of the name of a partial.
    identifier: _ => /[^\s{}.#^\/<>$&!=*|"'][^\s{}.|=]*/,

    _immediate_identifier: _ => token.immediate(/[^\s{}.|=]+/),

    string: _ => token(choice(/"[^"{}]*"/, /'[^'{}]*'/)),

    // A comment ends at the first }}.
    comment: _ => token(/\{\{!([^}]|\}[^}])*\}\}/),
  },
});
