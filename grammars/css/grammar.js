/**
 * @file A small grammar of CSS
 * @license MIT
 */

// xo writes this grammar from the CSS specifications of the W3C, in the
// snapshot of 2025 (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// style sheet is a list of rules, at-rules and declarations. A rule is a
// list of selectors and a block. A selector is a flat list of items: names
// of elements, classes, ids, attributes, pseudo-classes, pseudo-elements
// and combinators. The grammar does not read the structure of a complex
// selector. A declaration is a property, a colon and a list of values.
//
// A block holds declarations, rules and at-rules, so a rule can nest in
// another rule. In a block, a declaration such as a:b; and a rule such as
// a:b { } start with the same tokens, so the parser reads both until one of
// them fails, at the semicolon or at the brace. The style sheet can also
// hold declarations, so that the grammar reads the value of the attribute
// style of HTML.
//
// The prelude of an at-rule is a list of values, colons and groups in
// parentheses, such as the queries of @media. The grammar knows no at-rule
// by name. The syntax of SCSS and of Less is not part of the grammar, but
// their at-rules, such as @include and @var: 1px;, are at-rules here.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// A character of a name: a letter, a digit, _ or -, a character that is
// not ASCII, or an escape.
const NAME_CHAR = /([a-zA-Z0-9_-]|[^\x00-\x7F]|\\[^\n])/.source;

// The first character of a name. A name can also start with - and such a
// character, or with --.
const NAME_START = /([a-zA-Z_]|[^\x00-\x7F]|\\[^\n])/.source;

module.exports = grammar({
  name: 'css',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  conflicts: $ => [
    [$._selector_item, $._declaration],
  ],

  rules: {
    // The last declaration needs no semicolon.
    stylesheet: $ => seq(
      repeat($._statement),
      optional(alias($._last_declaration, $.declaration)),
    ),

    _statement: $ => choice(
      $.rule_set,
      $.at_rule,
      $.declaration,
      ';',
    ),

    rule_set: $ => seq($.selectors, $.block),

    block: $ => seq(
      '{',
      repeat($._statement),
      optional(alias($._last_declaration, $.declaration)),
      '}',
    ),

    // The selectors of a rule, separated by commas.
    selectors: $ => repeat1(choice($._selector_item, ',')),

    _selector_item: $ => choice(
      alias($.identifier, $.tag_name),
      $.universal_selector,
      $.nesting_selector,
      $.class_selector,
      $.id_selector,
      $.attribute_selector,
      $.pseudo_class_selector,
      $.pseudo_element_selector,
      // A selector of a keyframe, such as 50%.
      $.number_value,
      '>',
      '+',
      '~',
      '||',
    ),

    universal_selector: _ => '*',

    nesting_selector: _ => '&',

    class_selector: $ => seq('.', alias($.identifier, $.class_name)),

    id_selector: $ => $._hash,

    attribute_selector: $ => seq(
      '[',
      alias($.identifier, $.attribute_name),
      optional(seq(
        choice('=', '~=', '^=', '$=', '*=', '|='),
        choice($.string_value, alias($.identifier, $.plain_value)),
        // The flag i or s.
        optional(alias($.identifier, $.plain_value)),
      )),
      ']',
    ),

    pseudo_class_selector: $ => seq(
      ':',
      alias($.identifier, $.class_name),
      optional(alias($._selector_arguments, $.arguments)),
    ),

    pseudo_element_selector: $ => seq(
      '::',
      alias($.identifier, $.tag_name),
      optional(alias($._selector_arguments, $.arguments)),
    ),

    // The arguments of a pseudo-class, such as :not(.a, .b) or
    // :nth-child(2n + 1).
    _selector_arguments: $ => seq(
      token.immediate('('),
      repeat(choice($._selector_item, $.string_value, ',', '-')),
      ')',
    ),

    at_rule: $ => seq(
      $.at_keyword,
      repeat(choice($._value, ':', $._comparison)),
      choice(';', $.block),
    ),

    at_keyword: _ => token(seq('@', new RegExp(`-?-?${NAME_START}${NAME_CHAR}*`))),

    declaration: $ => seq($._declaration, ';'),

    _last_declaration: $ => $._declaration,

    _declaration: $ => seq(
      alias($.identifier, $.property_name),
      ':',
      repeat($._value),
      optional($.important),
    ),

    important: _ => token(seq('!', /[ \t]*/, /[iI][mM][pP][oO][rR][tT][aA][nN][tT]/)),

    _value: $ => choice(
      alias($.identifier, $.plain_value),
      $.color_value,
      $.number_value,
      $.string_value,
      $.call_expression,
      $.parenthesized_value,
      $.grid_value,
      ',',
      '/',
      '*',
      '+',
      '-',
      '=',
    ),

    // A group in parentheses, as in calc((1px + 2px) * 3) or in the
    // query of @media (min-width: 600px).
    parenthesized_value: $ => seq(
      '(',
      repeat(choice($._value, ':', $._comparison)),
      ')',
    ),

    // The names of the lines of a grid, as in [full-start].
    grid_value: $ => seq('[', repeat($._value), ']'),

    _comparison: _ => choice('<', '>', '<=', '>='),

    call_expression: $ => choice(
      seq(alias($.identifier, $.function_name), $.arguments),
      seq(alias($._url, $.function_name), alias($._url_arguments, $.arguments)),
    ),

    arguments: $ => seq(
      token.immediate('('),
      repeat(choice($._value, ':', ';')),
      ')',
    ),

    // The argument of url() can be a string or a text with no quotes.
    _url_arguments: $ => seq(
      token.immediate('('),
      optional(choice(
        $.string_value,
        alias(/[^)'"\s][^)\s]*/, $.plain_value),
      )),
      ')',
    ),

    color_value: $ => $._hash,

    // A number with its unit, such as 10px, 1.5em or 50%.
    number_value: $ => seq(
      token(seq(
        optional(/[+-]/),
        /([0-9]+(\.[0-9]+)?|\.[0-9]+)([eE][+-]?[0-9]+)?/,
      )),
      optional(alias(token.immediate(/[a-zA-Z%]+/), $.unit)),
    ),

    string_value: _ => token(choice(
      /"([^"\\\n]|\\(.|\n))*"/,
      /'([^'\\\n]|\\(.|\n))*'/,
    )),

    _hash: _ => new RegExp(`#${NAME_CHAR}+`),

    // The rule comes before identifier, because the token that comes first
    // wins when two tokens match the same text.
    _url: _ => /[uU][rR][lL]/,

    identifier: _ => new RegExp(`(--|-?${NAME_START})${NAME_CHAR}*`),

    comment: _ => token(seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/')),
  },
});
