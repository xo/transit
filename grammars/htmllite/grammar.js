/**
 * @file A small grammar of HTML
 * @license MIT
 */

// xo writes this grammar from the HTML Living Standard of WHATWG (D145). It
// copies no grammar of another project. The fixture grammar html of
// tree-sitter/tree-sitter-html is in grammars/html, and this grammar does
// not replace it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// document is a list of items: start tags, end tags, text, entities,
// comments and the doctype. The grammar does not match a start tag with its
// end tag, so a tag that does not close or an end tag that has no start
// tag is not an error.
//
// The text of <script> and of <style> is raw text up to the end tag of the
// element. A regular expression reads it, so the grammar needs no external
// scanner. The injection query gives the raw text to the grammars
// javascriptlite and css.
//
// The names of the tags and of the attributes are in any case.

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
  name: 'htmllite',

  extras: _ => [/\s/],

  rules: {
    document: $ => repeat($._node),

    _node: $ => choice(
      $.doctype,
      $.comment,
      $.start_tag,
      $.self_closing_tag,
      $.end_tag,
      $.script_element,
      $.style_element,
      $.entity,
      $.text,
    ),

    // <!DOCTYPE html>, with DOCTYPE in any case.
    doctype: _ => seq(
      '<!',
      alias(token(new RegExp(anyCase('doctype'))), 'DOCTYPE'),
      optional(/[^>\s][^>]*/),
      '>',
    ),

    start_tag: $ => seq('<', $.tag_name, repeat($.attribute), '>'),

    self_closing_tag: $ => seq('<', $.tag_name, repeat($.attribute), '/>'),

    end_tag: $ => seq('</', $.tag_name, '>'),

    // A script element holds raw text, which the injection query gives to
    // the grammar javascriptlite.
    script_element: $ => seq(
      alias($._script_start_tag, $.start_tag),
      optional(alias($._script_text, $.raw_text)),
      alias($._script_end_tag, $.end_tag),
    ),

    _script_start_tag: $ => seq(
      '<',
      alias($._script_name, $.tag_name),
      repeat($.attribute),
      '>',
    ),

    _script_end_tag: $ => seq('</', alias($._script_name, $.tag_name), '>'),

    // A style element holds raw text, which the injection query gives to
    // the grammar css.
    style_element: $ => seq(
      alias($._style_start_tag, $.start_tag),
      optional(alias($._style_text, $.raw_text)),
      alias($._style_end_tag, $.end_tag),
    ),

    _style_start_tag: $ => seq(
      '<',
      alias($._style_name, $.tag_name),
      repeat($.attribute),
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

    attribute: $ => seq(
      $.attribute_name,
      optional(seq(
        '=',
        choice($.attribute_value, $.quoted_attribute_value),
      )),
    ),

    attribute_name: _ => /[^<>"'/=\s]+/,

    // A value with no quotes.
    attribute_value: _ => /[^<>"'=\s]+/,

    quoted_attribute_value: $ => choice(
      seq('"', optional(alias(/[^"]+/, $.attribute_value)), '"'),
      seq('\'', optional(alias(/[^']+/, $.attribute_value)), '\''),
    ),

    // A named entity or a character reference. The semicolon is optional,
    // as it is for many named entities in the text of a browser.
    entity: _ => /&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);?/,

    // A comment can hold --, as a browser reads it.
    comment: _ => token(/<!--([^-]|-[^-]|--+[^->])*--+>/),

    // The text between the tags. A < that cannot start a tag and a & that
    // cannot start an entity are text.
    text: _ => token(seq(
      choice(/[^<&\s]/, /<[\s0-9=]/, /&\s/),
      repeat(choice(/[^<&]/, /<[\s0-9=]/, /&\s/)),
    )),
  },
});
