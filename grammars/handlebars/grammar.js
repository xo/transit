/**
 * @file A small grammar of Handlebars
 * @license MIT
 */

// xo writes this grammar from the language guide of Handlebars, for the
// code blocks of Markdown (D145). It also reads the templates of Mustache,
// whose tags Handlebars extends. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, tags in {{ }} and comments. The grammar does
// not match a block, such as {{#if}}, with its end, such as {{/if}}. The
// injection query gives the text to the grammar htmllite as one document.
//
// A tag starts with {{ and ends with }}, and a ~ can come next to a
// delimiter, as in {{~#if x~}}, to remove the white space around the tag.
// A sign after the {{ gives the kind of the tag:
//
//   - {{x}} and {{&x}} are a node mustache.
//   - {{{x}}} is a node mustache too, which does not escape its value.
//   - {{#x}}, {{^x}}, {{#>x}} and {{#*x}} are a node block_start.
//   - {{/x}} is a node block_end.
//   - {{>x}} is a node partial.
//
// A tag holds a list of items: paths, such as person.name or ../title,
// data, such as @index, literals, hash pairs, such as key=value,
// subexpressions in parentheses and the parameters of a block, as in
// as |item index|. The highlight query finds the parts of a tag from the
// order of the items, such as the name of the helper first.
//
// The grammar needs no external scanner. A comment {{! }} ends at the
// first }}, and a comment {{!-- --}} ends at the first --}}.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that a segment of a path can hold.
const SEGMENT = /[^\s!"#%&'()*+,./;<=>@\[\\\]^`{|}~]+/.source;

module.exports = grammar({
  name: 'handlebars',

  extras: _ => [/\s/],

  rules: {
    template: $ => repeat(choice(
      $.text,
      $.mustache,
      $.block_start,
      $.block_end,
      $.partial,
      $.comment,
    )),

    // The text between the tags. A { that does not start a tag is text, and
    // so is \{{, which Handlebars does not read.
    // The text does not start with white space.
    text: _ => token(seq(
      choice(/[^{\s\\]/, /\{[^{]/, /\\\{\{/, /\\[^{]/),
      repeat(choice(/[^{\\]/, /\{[^{]/, /\\\{\{/, /\\[^{]/)),
    )),

    mustache: $ => choice(
      seq(
        $._open,
        optional(token.immediate('&')),
        optional(alias('else', $.keyword)),
        repeat($._item),
        $._close,
      ),
      // The tag {{.}} names the context. The . is the same token as the .
      // in a path, so that the parser reads the . of a.b as a part of the
      // path.
      seq($._open, alias(token.immediate('.'), $.path), $._close),
      seq(
        alias(token(/\{\{~?\{/), '{{{'),
        repeat($._item),
        alias(token(/\}~?\}\}/), '}}}'),
      ),
    ),

    block_start: $ => seq(
      $._open,
      choice(
        token.immediate('#'),
        token.immediate('^'),
        token.immediate('#>'),
        token.immediate('#*'),
      ),
      repeat($._item),
      optional($.block_params),
      $._close,
    ),

    block_end: $ => seq(
      $._open,
      token.immediate('/'),
      repeat($._item),
      $._close,
    ),

    partial: $ => seq(
      $._open,
      token.immediate('>'),
      repeat($._item),
      $._close,
    ),

    _open: _ => alias(token(/\{\{~?/), '{{'),

    _close: _ => alias(token(/~?\}\}/), '}}'),

    // The parameters of a block, as in {{#each items as |item index|}}.
    block_params: $ => seq(
      alias('as', $.keyword),
      '|',
      repeat(alias(token(SEGMENT_RE()), $.identifier)),
      '|',
    ),

    _item: $ => choice(
      $.path,
      $.data,
      $.string,
      $.number,
      $.pair,
      $.subexpression,
    ),

    // A path, as in name, person.name, ../title, this/name or
    // [first name].
    path: $ => seq(
      optional($.parent),
      $.identifier,
      repeat(seq(
        choice(token.immediate('.'), token.immediate('/')),
        alias(token.immediate(SEGMENT_RE()), $.identifier),
      )),
    ),

    // The start of a path that names a parent context, as in ../ or ./.
    parent: _ => /(\.\.\/)+|\.\//,

    // A segment of a path, or a segment in brackets, as in [first name].
    identifier: _ => new RegExp(`${SEGMENT}|\\[[^\\]\\n]*\\]`),

    // A name of data, as in @index or @root.title.
    data: $ => seq(
      /@[A-Za-z_][A-Za-z0-9_]*/,
      repeat(seq(
        token.immediate('.'),
        alias(token.immediate(SEGMENT_RE()), $.identifier),
      )),
    ),

    // A hash pair, as in class="active".
    pair: $ => seq(
      field('key', alias($.identifier, $.key)),
      token.immediate('='),
      choice($.path, $.data, $.string, $.number, $.subexpression),
    ),

    // A subexpression, as in (concat a b).
    subexpression: $ => seq('(', repeat($._item), ')'),

    string: _ => token(choice(
      /"([^"\\]|\\(.|\n))*"/,
      /'([^'\\]|\\(.|\n))*'/,
    )),

    // A number wins over a segment of a path of the same length.
    number: _ => token(prec(1, /-?[0-9]+(\.[0-9]+)?/)),

    // A comment, {{! a note }} or {{!-- a note --}}. A long comment can
    // hold }}.
    comment: _ => token(choice(
      /\{\{~?!([^}]|\}[^}])*\}\}/,
      /\{\{~?!--([^-]|-[^-]|--+[^-}~])*--+~?\}\}/,
    )),
  },
});

/**
 * Returns the regular expression of a segment of a path.
 */
function SEGMENT_RE() {
  return new RegExp(SEGMENT);
}
