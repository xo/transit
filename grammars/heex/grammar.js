/**
 * @file A small grammar of the EEx and HEEx templates of Phoenix
 * @license MIT
 */

// xo writes this grammar from the documentation of EEx and of
// Phoenix.Component, for the code blocks of Markdown (D145). It copies no
// grammar of another project. It has the shape of the grammars astro and
// vue, but it does not depend on them.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of items: start tags, end tags, text, tags of EEx in
// <% %>, expressions in { }, entities, comments and a doctype. The grammar
// does not match a start tag with its end tag, so a tag that does not close
// or an end tag that has no start tag is not an error.
//
// The grammar reads the HTML itself and does not give it to htmllite,
// because htmllite does not know the tags of HEEx: a component, such as
// <.form> or <MyApp.card>, and a slot, such as <:col>.
//
// The code in <% %> and in { } is Elixir. The injection query gives it to the
// grammar elixir. The braces in { } can nest to any depth.
//
// The text of <script> and of <style> is raw text up to the end tag of the
// element. It can hold tags of EEx, but a { in it is text, as in HEEx. In a
// template of EEx that is not HEEx, a { is always text. The grammar does not
// know which of the two it reads, so a { in the text starts an expression.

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
 * hold <% or </name in any case. A < can come before </name, as in
 * a<</script>, but such a text ends before the first <, and the end tag is an
 * error.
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
  return token(new RegExp(`([^<]|<+([^/<%]|/${tail}))+`));
}

/**
 * Returns the rules of the element name, which holds raw text, such as
 * <script>.
 *
 * @param {string} name
 */
function rawElement(name) {
  return {
    [`${name}_element`]: $ => seq(
      alias($[`_${name}_start_tag`], $.start_tag),
      repeat(choice(
        alias($[`_${name}_text`], $.raw_text),
        $._eex,
      )),
      alias($[`_${name}_end_tag`], $.end_tag),
    ),
    [`_${name}_start_tag`]: $ => seq(
      '<',
      alias($[`_${name}_name`], $.tag_name),
      repeat($._attribute),
      '>',
    ),
    [`_${name}_end_tag`]: $ => seq(
      '</',
      alias($[`_${name}_name`], $.tag_name),
      '>',
    ),
  };
}

module.exports = grammar({
  name: 'heex',

  extras: _ => [/\s/],

  rules: {
    template: $ => repeat($._node),

    _node: $ => choice(
      $._eex,
      $.doctype,
      $.html_comment,
      $.start_tag,
      $.self_closing_tag,
      $.end_tag,
      $.script_element,
      $.style_element,
      $.expression,
      $.entity,
      $.text,
      alias($._special_text, $.text),
    ),

    _eex: $ => choice(
      $.comment,
      $.eex_tag,
      alias($._escaped_eex, $.text),
    ),

    // A comment, such as <%!-- a --%>, or the old form <%# a %>.
    comment: _ => token(choice(
      /<%!--([^-]|-[^-]|--+[^-%]|--+%[^>])*--+%>/,
      /<%#([^%]|%+[^%>])*%+>/,
    )),

    // A tag of EEx, such as <%= @name %>. The tags <%| and <%/ are for an
    // engine of a program.
    eex_tag: $ => seq(
      choice('<%', '<%=', '<%|', '<%/'),
      optional($.eex_code),
      '%>',
    ),

    // Elixir up to the first %>.
    eex_code: _ => token(/([^%]|%+[^%>])+/),

    // A tag that EEx gives to the output, as in <%%= 1 %>.
    _escaped_eex: _ => token(/<%%([^%]|%+[^%>])*%+>/),

    // An expression, such as {@name}.
    expression: $ => seq(
      '{',
      optional(alias($._balanced, $.expression_code)),
      '}',
    ),

    // The text of an expression. Each { in it has its }, but a string can
    // hold a { or a } on its own.
    _balanced: $ => repeat1(choice(
      /[^{}\s"'][^{}"']*/,
      /"([^"\\]|\\[\s\S])*"/,
      /'([^'\\]|\\[\s\S])*'/,
      /["']/,
      seq('{', optional($._balanced), '}'),
    )),

    // <!DOCTYPE html>, with DOCTYPE in any case.
    doctype: _ => seq(
      '<!',
      alias(token(new RegExp(anyCase('doctype'))), 'DOCTYPE'),
      optional(/[^>\s][^>]*/),
      '>',
    ),

    start_tag: $ => seq('<', $._name, repeat($._attribute), '>'),

    self_closing_tag: $ => seq('<', $._name, repeat($._attribute), '/>'),

    end_tag: $ => seq('</', $._name, '>'),

    // A script element and a style element hold raw text, which the
    // injection query gives to the grammars javascriptlite and css.
    ...rawElement('script'),

    ...rawElement('style'),

    // The names script and style come before tag_name, because the token
    // that comes first wins when two tokens match the same text. A longer
    // name, such as scripts, is a tag name.
    _script_name: _ => new RegExp(anyCase('script')),

    _style_name: _ => new RegExp(anyCase('style')),

    _script_text: _ => rawText('script'),

    _style_text: _ => rawText('style'),

    _name: $ => choice(
      $.component_name,
      $.slot_name,
      $.tag_name,
    ),

    // The name of a component: a function of the module, as in <.form>, or a
    // function of another module, as in <MyApp.card>. It comes before
    // tag_name, because the first token wins.
    component_name: _ => token(choice(
      /\.[a-z_][A-Za-z0-9_]*[?!]?/,
      /([A-Z][A-Za-z0-9_]*\.)+[a-z_][A-Za-z0-9_]*[?!]?/,
    )),

    // The name of a slot, as in <:col>.
    slot_name: _ => /:[a-z_][A-Za-z0-9_]*[?!]?/,

    tag_name: _ => /[a-zA-Z][^\s/>{}<]*/,

    // An attribute, an expression that gives attributes, such as {@rest}, or
    // a tag of EEx in the place of an attribute.
    _attribute: $ => choice(
      $.attribute,
      $.special_attribute,
      $.expression,
      $._eex,
    ),

    attribute: $ => seq(
      $.attribute_name,
      optional(seq('=', $._attribute_value)),
    ),

    // An attribute that HEEx itself reads, such as :let={f} or :if={@user}.
    special_attribute: $ => seq(
      $.special_name,
      optional(seq('=', $._attribute_value)),
    ),

    special_name: _ => token(choice(
      ':let', ':for', ':if', ':key', ':type', ':name',
    )),

    _attribute_value: $ => choice(
      $.attribute_value,
      $.quoted_attribute_value,
      $.expression,
      $.eex_tag,
    ),

    attribute_name: _ => /[^<>"'/=\s{}]+/,

    // A value with no quotes.
    attribute_value: _ => /[^<>"'=\s{}]+/,

    // A value in quotes. A { in it is text, but it can hold tags of EEx.
    quoted_attribute_value: $ => choice(
      seq(
        '"',
        repeat(choice(
          alias(/([^"<]|<[^"%<])+/, $.attribute_value),
          alias('<', $.attribute_value),
          $._eex,
        )),
        '"',
      ),
      seq(
        '\'',
        repeat(choice(
          alias(/([^'<]|<[^'%<])+/, $.attribute_value),
          alias('<', $.attribute_value),
          $._eex,
        )),
        '\'',
      ),
    ),

    // A named entity or a character reference. The semicolon is optional,
    // as it is for many named entities in the text of a browser.
    entity: _ => /&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);?/,

    // A comment of HTML, which can hold --, as a browser reads it.
    html_comment: _ => token(/<!--([^-]|-[^-]|--+[^->])*--+>/),

    // The text between the tags. A < that cannot start a tag and a & that
    // cannot start an entity are text.
    text: _ => token(seq(
      choice(/[^<&{\s]/, /<[^A-Za-z.:!\/%<{]/, /&[\s&]/),
      repeat(choice(/[^<&{]/, /<[^A-Za-z.:!\/%<{]/, /&[\s&]/)),
    )),

    // A binary of Elixir in the text, as in <<1, 2>>, and a & before a
    // character that starts no entity.
    _special_text: _ => token(choice('<<', '&')),
  },
});
