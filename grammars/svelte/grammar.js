/**
 * @file A small grammar of the components of Svelte
 * @license MIT
 */

// xo writes this grammar from the documentation of the template syntax of
// Svelte 5 (D145). It copies no grammar of another project. It has the
// shape of the grammar htmllite, but it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// component is a list of items: start tags, end tags, text, expressions,
// the tags of the blocks, special tags, entities and comments. The grammar
// does not match a start tag with its end tag, or {#if} with {/if}, so a
// tag or a block that does not close is not an error.
//
// An expression, such as {count + 1}, is raw text in braces. A regular
// expression reads it, and it can hold braces in two levels, as in
// {{ a: { b: 1 } }}. The tag of a block, such as {#each items as item},
// and a special tag, such as {@html text}, hold a keyword and raw text. The
// injection query gives each raw text to the grammar javascriptlite.
//
// The text of <script> and of <style> is raw text up to the end tag of the
// element, so the grammar needs no external scanner. The attribute lang of
// such a start tag is in the field language, so that the injection query
// can give the raw text to the grammar of the language that it names, or to
// a default grammar when it is absent.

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

// The text of an expression: characters that are not braces, and groups in
// braces, in two levels.
const EXPRESSION = /([^{}]|\{([^{}]|\{[^{}]*\})*\})+/;

module.exports = grammar({
  name: 'svelte',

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
      $.expression,
      $.block_start,
      $.block_branch,
      $.block_end,
      $.special_tag,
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

    // An attribute, a directive, or an expression in the place of an
    // attribute, such as {href} or {...props}.
    _attribute: $ => choice($.attribute, $.directive_attribute, $.expression),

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
      optional(seq('=', $._attribute_value)),
    ),

    _attribute_value: $ => choice(
      $.attribute_value,
      $.quoted_attribute_value,
      $.expression,
    ),

    // A directive, such as on:click|once={go}, bind:value={name} or
    // class:active.
    directive_attribute: $ => seq(
      $.directive_name,
      $.directive_argument,
      optional($.directive_modifiers),
      optional(seq('=', $._attribute_value)),
    ),

    // The name of a directive, with its colon. It wins over attribute_name,
    // because it has a higher precedence, and the lexer stops at its end.
    directive_name: _ => token(prec(1, choice(
      'on:',
      'bind:',
      'class:',
      'style:',
      'use:',
      'transition:',
      'in:',
      'out:',
      'animate:',
      'let:',
    ))),

    directive_argument: _ => token.immediate(/[^<>"'/=\s|{}]+/),

    // The bar wins over attribute_name, which can start with a bar.
    directive_modifiers: $ => repeat1(seq(
      token.immediate(prec(1, '|')),
      $.directive_modifier,
    )),

    directive_modifier: _ => token.immediate(/[^<>"'/=\s|{}]+/),

    attribute_name: _ => /[^<>"'/=\s{}]+/,

    // A value with no quotes.
    attribute_value: _ => /[^<>"'=\s{}]+/,

    // A value in quotes can hold expressions, as in "a {b} c".
    quoted_attribute_value: $ => choice(
      seq('"', repeat(choice(alias(/[^"{]+/, $.attribute_value), $.expression)), '"'),
      seq('\'', repeat(choice(alias(/[^'{]+/, $.attribute_value), $.expression)), '\''),
    ),

    // An expression, such as {count + 1}.
    expression: $ => seq('{', optional(alias(EXPRESSION, $.raw_text)), '}'),

    // The tag that starts a block, such as {#if a > b}, {#each items as
    // item} or {#snippet row(item)}.
    block_start: $ => seq(
      '{#',
      alias($._block_keyword, $.keyword),
      optional(alias(EXPRESSION, $.raw_text)),
      '}',
    ),

    // The tag of a branch of a block, such as {:else if a}, {:then value}
    // or {:catch error}.
    block_branch: $ => seq(
      '{:',
      alias($._block_keyword, $.keyword),
      optional(alias(EXPRESSION, $.raw_text)),
      '}',
    ),

    // The tag that ends a block, such as {/if}.
    block_end: $ => seq('{/', alias($._block_keyword, $.keyword), '}'),

    // A special tag, such as {@html text}, {@const a = 1}, {@render
    // row(item)} or {@debug a}.
    special_tag: $ => seq(
      '{@',
      alias($._block_keyword, $.keyword),
      optional(alias(EXPRESSION, $.raw_text)),
      '}',
    ),

    // The keyword else if is one token.
    _block_keyword: _ => token.immediate(choice(/[a-zA-Z]+/, /else\s+if/)),

    // A named entity or a character reference. The semicolon is optional,
    // as it is for many named entities in the text of a browser.
    entity: _ => /&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);?/,

    // A comment can hold --, as a browser reads it.
    comment: _ => token(/<!--([^-]|-[^-]|--+[^->])*--+>/),

    // The text between the tags. A < that cannot start a tag and a & that
    // cannot start an entity are text. A { always starts an expression or a
    // tag.
    text: _ => token(seq(
      choice(/[^<&{\s]/, /<[\s0-9=]/, /&\s/),
      repeat(choice(/[^<&{]/, /<[\s0-9=]/, /&\s/)),
    )),
  },
});
