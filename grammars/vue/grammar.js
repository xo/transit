/**
 * @file A small grammar of the single-file components of Vue
 * @license MIT
 */

// xo writes this grammar from the specification of the single-file
// components of Vue and from the syntax of the templates of Vue (D145). It
// copies no grammar of another project. It has the shape of the grammar
// htmllite, but it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// component is a list of items: start tags, end tags, text, interpolations,
// entities and comments. The grammar does not match a start tag with its
// end tag, so a tag that does not close or an end tag that has no start
// tag is not an error. The blocks <template>, <script> and <style> are
// tags too.
//
// The text of <script> and of <style> is raw text up to the end tag of the
// element. A regular expression reads it, so the grammar needs no external
// scanner. The attribute lang of such a start tag is in the field language,
// so that the injection query can give the raw text to the grammar of the
// language that it names, or to a default grammar when it is absent.
//
// An attribute is a plain attribute or a directive, such as v-if, :prop,
// @event or #slot. The injection query gives the value of a directive and
// the text of an interpolation, such as {{ count }}, to the grammar
// javascriptlite.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns a pattern that matches name in any case.
 *
 * @param {string} name
 */
function anyCase(name) {
  let pattern = '';
  for (const c of name) {
    pattern += `[${c.toLowerCase()}${c.toUpperCase()}]`;
  }
  return pattern;
}

/**
 * Returns a token for the raw text of the element name: text that does not
 * hold </name in any case. A < can come before </name, as in a<</script>,
 * but such a text ends before the first <, and the end tag is an error.
 *
 * @param {string} name
 */
function rawText(name) {
  // The part after </: each letter of name in turn, or a character that
  // differs from it.
  let tail = '';
  for (let i = name.length - 1; i >= 0; i--) {
    const c = name[i];
    const other = `[^${c.toLowerCase()}${c.toUpperCase()}<]`;
    const same = `[${c.toLowerCase()}${c.toUpperCase()}]`;
    tail = i === name.length - 1 ? other : `(${other}|${same}${tail})`;
  }
  return token(new RegExp(`([^<]|<+([^/<]|/${tail}))+`));
}

module.exports = grammar({
  name: 'vue',

  extras: _ => [/\s/],

  rules: {
    document: $ => repeat($._node),

    _node: $ => choice(
      $.comment,
      $.start_tag,
      $.self_closing_tag,
      $.end_tag,
      $.script_element,
      $.style_element,
      $.interpolation,
      $.entity,
      $.text,
    ),

    start_tag: $ => seq('<', $.tag_name, repeat($._attribute), '>'),

    self_closing_tag: $ => seq('<', $.tag_name, repeat($._attribute), '/>'),

    end_tag: $ => seq('</', $.tag_name, '>'),

    // A script element holds raw text, which the injection query gives to
    // the grammar javascriptlite or typescriptlite.
    script_element: $ => seq(
      alias($._script_start_tag, $.start_tag),
      optional(alias($._script_text, $.raw_text)),
      alias($._script_end_tag, $.end_tag),
    ),

    _script_start_tag: $ => seq(
      '<',
      alias($._script_name, $.tag_name),
      repeat($._block_attribute),
      '>',
    ),

    _script_end_tag: $ => seq('</', alias($._script_name, $.tag_name), '>'),

    // A style element holds raw text, which the injection query gives to
    // the grammar css, scss or less.
    style_element: $ => seq(
      alias($._style_start_tag, $.start_tag),
      optional(alias($._style_text, $.raw_text)),
      alias($._style_end_tag, $.end_tag),
    ),

    _style_start_tag: $ => seq(
      '<',
      alias($._style_name, $.tag_name),
      repeat($._block_attribute),
      '>',
    ),

    _style_end_tag: $ => seq('</', alias($._style_name, $.tag_name), '>'),

    // The names script and style come before tag_name, because the token
    // that comes first wins when two tokens match the same text. A longer
    // name, such as scripts, is a tag name.
    _script_name: _ => new RegExp(anyCase('script')),

    _style_name: _ => new RegExp(anyCase('style')),

    _script_text: _ => rawText('script'),

    _style_text: _ => rawText('style'),

    tag_name: _ => /[a-zA-Z][^\s/>]*/,

    _attribute: $ => choice($.attribute, $.directive_attribute),

    // An attribute of <script> or <style>. The attribute lang is in the
    // field language.
    _block_attribute: $ => choice(
      $.attribute,
      field('language', alias($._lang_attribute, $.attribute)),
    ),

    _lang_attribute: $ => seq(
      alias('lang', $.attribute_name),
      optional(seq('=', choice($.attribute_value, $.quoted_attribute_value))),
    ),

    attribute: $ => seq(
      $.attribute_name,
      optional(seq(
        '=',
        choice($.attribute_value, $.quoted_attribute_value),
      )),
    ),

    // A directive, such as v-on:click.prevent="go", :href="url",
    // @click="go" or #default="{ item }".
    directive_attribute: $ => seq(
      choice(
        seq(
          $.directive_name,
          optional(seq(token.immediate(prec(2, ':')), $.directive_argument)),
        ),
        seq(alias($._shorthand, $.directive_name), $.directive_argument),
      ),
      optional($.directive_modifiers),
      optional(seq(
        '=',
        choice($.attribute_value, $.quoted_attribute_value),
      )),
    ),

    // The names of the directives win over attribute_name, because they
    // have a higher precedence. The lexer stops at the end of such a name.
    directive_name: _ => token(prec(1, /v-[a-zA-Z0-9-]+/)),

    // The short forms : of v-bind, @ of v-on and # of v-slot. The colon
    // right after the name of a directive has a higher precedence.
    _shorthand: _ => token(prec(1, /[:@#]/)),

    // An argument, such as click, or a dynamic argument, such as [name].
    directive_argument: _ => token.immediate(/[^<>"'/=\s.]+/),

    // The dot wins over attribute_name, which can start with a dot.
    directive_modifiers: $ => repeat1(seq(
      token.immediate(prec(1, '.')),
      $.directive_modifier,
    )),

    directive_modifier: _ => token.immediate(/[^<>"'/=\s.]+/),

    attribute_name: _ => /[^<>"'/=\s]+/,

    // A value with no quotes.
    attribute_value: _ => /[^<>"'=\s]+/,

    quoted_attribute_value: $ => choice(
      seq('"', optional(alias(/[^"]+/, $.attribute_value)), '"'),
      seq('\'', optional(alias(/[^']+/, $.attribute_value)), '\''),
    ),

    // An interpolation, such as {{ count + 1 }}. The expression ends at the
    // first }}.
    interpolation: $ => seq(
      '{{',
      optional(alias(/([^}]|\}[^}])+/, $.raw_text)),
      '}}',
    ),

    // A named entity or a character reference. The semicolon is optional,
    // as it is for many named entities in the text of a browser.
    entity: _ => /&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);?/,

    // A comment can hold --, as a browser reads it.
    comment: _ => token(/<!--([^-]|-[^-]|--+[^->])*--+>/),

    // The text between the tags. A < that cannot start a tag, a & that
    // cannot start an entity and a { that cannot start an interpolation
    // are text.
    text: _ => token(seq(
      choice(/[^<&{\s]/, /<[\s0-9=]/, /&\s/, /\{[^{<&]/),
      repeat(choice(/[^<&{]/, /<[\s0-9=]/, /&\s/, /\{[^{<&]/)),
    )),
  },
});
