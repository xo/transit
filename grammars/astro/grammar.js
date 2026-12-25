/**
 * @file A small grammar of the components of Astro
 * @license MIT
 */

// xo writes this grammar from the documentation of the components and the
// template syntax of Astro (D145). It copies no grammar of another project.
// It has the shape of the grammars vue and svelte, but it does not depend on
// them.
//
// The grammar is small and lenient, because it serves a highlighter. A
// component is an optional frontmatter and then a list of items: start tags,
// end tags, text, expressions, entities, comments and a doctype. The grammar
// does not match a start tag with its end tag, so a tag that does not close
// or an end tag that has no start tag is not an error.
//
// The frontmatter is the text between two lines of ---. It holds TypeScript.
//
// An expression is the text between { and }, such as {title}. The braces in
// it can nest to any depth. An expression can hold tags, as in
// {items.map((item) => <li>{item}</li>)}. The grammar reads no tag in an
// expression, because the injection query gives the expression to the
// grammar typescriptlite, which reads the tags as JSX.
//
// The text of <script> and of <style> is raw text up to the end tag of the
// element. A regular expression reads it, so the grammar needs no external
// scanner. The attribute lang of such a start tag is in the field language,
// so that the injection query can give the raw text to the grammar of the
// language that it names.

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

/**
 * Returns the rules of the element name, which holds raw text, such as
 * <script>. The start tag can close itself, as in <script src="a.js" />.
 *
 * @param {string} name
 */
function rawElement(name) {
  const open = $ => seq(
    '<',
    alias($[`_${name}_name`], $.tag_name),
    repeat($._block_attribute),
  );
  return {
    [`${name}_element`]: $ => choice(
      seq(
        alias($[`_${name}_start_tag`], $.start_tag),
        optional(alias($[`_${name}_text`], $.raw_text)),
        alias($[`_${name}_end_tag`], $.end_tag),
      ),
      alias($[`_${name}_self_closing_tag`], $.self_closing_tag),
    ),
    [`_${name}_start_tag`]: $ => seq(open($), '>'),
    [`_${name}_self_closing_tag`]: $ => seq(open($), '/>'),
    [`_${name}_end_tag`]: $ => seq(
      '</',
      alias($[`_${name}_name`], $.tag_name),
      '>',
    ),
  };
}

module.exports = grammar({
  name: 'astro',

  extras: _ => [/\s/],

  rules: {
    document: $ => seq(optional($.frontmatter), repeat($._node)),

    // The frontmatter, which can have no closing --- in a text that a person
    // still writes.
    frontmatter: $ => seq(
      alias($._fence, '---'),
      choice(
        alias($._fence, '---'),
        seq(
          alias($._frontmatter_text, $.raw_text),
          optional(alias($._fence, '---')),
        ),
      ),
    ),

    _fence: _ => token(prec(2, '---')),

    // Lines that do not start with ---.
    _frontmatter_text: _ => token(prec(1,
      /(([^\n-]|-[^\n-]|--[^\n-])[^\n]*\n|-?-?\n)+/,
    )),

    _node: $ => choice(
      $.comment,
      $.doctype,
      $.start_tag,
      $.self_closing_tag,
      $.end_tag,
      $.script_element,
      $.style_element,
      $.expression,
      $.entity,
      $.text,
    ),

    // <!doctype html>, with doctype in any case.
    doctype: $ => seq(
      '<!',
      alias(token(new RegExp(anyCase('doctype'))), $.keyword),
      optional(/[^>\s][^>]*/),
      '>',
    ),

    // A tag with no name is a tag of a fragment, as in <>a</>.
    start_tag: $ => seq(
      '<',
      optional(seq($.tag_name, repeat($._attribute))),
      '>',
    ),

    self_closing_tag: $ => seq('<', $.tag_name, repeat($._attribute), '/>'),

    end_tag: $ => seq('</', optional($.tag_name), '>'),

    // A script element and a style element hold raw text, which the
    // injection query gives to the grammar of its language.
    ...rawElement('script'),

    ...rawElement('style'),

    // The names script and style come before tag_name, because the token
    // that comes first wins when two tokens match the same text. A longer
    // name, such as scripts, is a tag name.
    _script_name: _ => new RegExp(anyCase('script')),

    _style_name: _ => new RegExp(anyCase('style')),

    _script_text: _ => rawText('script'),

    _style_text: _ => rawText('style'),

    tag_name: _ => /[a-zA-Z][^\s/>{}<]*/,

    // An attribute, a directive, or an expression in the place of an
    // attribute, such as {href} or {...props}.
    _attribute: $ => choice($.attribute, $.directive_attribute, $.expression),

    // An attribute of <script> or <style>. The attribute lang is in the
    // field language.
    _block_attribute: $ => choice(
      $._attribute,
      field('language', alias($._lang_attribute, $.attribute)),
    ),

    _lang_attribute: $ => seq(
      alias('lang', $.attribute_name),
      optional(seq('=', $._attribute_value)),
    ),

    attribute: $ => seq(
      $.attribute_name,
      optional(seq('=', $._attribute_value)),
    ),

    _attribute_value: $ => choice(
      $.attribute_value,
      $.quoted_attribute_value,
      $.template_string,
      $.expression,
    ),

    // A directive, such as client:load, class:list={names} or
    // define:vars={{ color }}.
    directive_attribute: $ => seq(
      $.directive_name,
      $.directive_argument,
      optional(seq('=', $._attribute_value)),
    ),

    // The name of a directive, with its colon. It wins over attribute_name,
    // because it has a higher precedence, and the lexer stops at its end.
    directive_name: _ => token(prec(1, choice(
      'client:',
      'server:',
      'set:',
      'is:',
      'class:',
      'define:',
      'transition:',
    ))),

    directive_argument: _ => token.immediate(/[^<>"'/=\s{}]+/),

    attribute_name: _ => /[^<>"'/=\s{}`]+/,

    // A value with no quotes.
    attribute_value: _ => /[^<>"'=\s{}`]+/,

    quoted_attribute_value: $ => choice(
      seq('"', optional(alias(/[^"]+/, $.attribute_value)), '"'),
      seq('\'', optional(alias(/[^']+/, $.attribute_value)), '\''),
    ),

    // A template string as a value, as in id=`post-${id}`.
    template_string: _ => /`([^`\\]|\\[\s\S])*`/,

    expression: $ => seq('{', optional(alias($._balanced, $.raw_text)), '}'),

    // The text of an expression. Each { in it has its }.
    _balanced: $ => repeat1(choice(
      /[^{}\s][^{}]*/,
      seq('{', optional($._balanced), '}'),
    )),

    // A named entity or a character reference. The semicolon is optional,
    // as it is for many named entities in the text of a browser.
    entity: _ => /&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);?/,

    // A comment can hold --, as a browser reads it.
    comment: _ => token(/<!--([^-]|-[^-]|--+[^->])*--+>/),

    // The text between the tags. A < that cannot start a tag and a & that
    // cannot start an entity are text. A { always starts an expression.
    text: _ => token(seq(
      choice(/[^<&{\s]/, /<[\s0-9=]/, /&\s/),
      repeat(choice(/[^<&{]/, /<[\s0-9=]/, /&\s/)),
    )),
  },
});
