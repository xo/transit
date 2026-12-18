/**
 * @file A small grammar of SCSS
 * @license MIT
 */

// xo writes this grammar from the documentation of Sass, for the syntax
// SCSS (D145). It copies no grammar of another project. It has the shape of
// the grammar css, but it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// style sheet is a list of rules, at-rules and declarations. A rule is a
// list of selectors and a block. A selector is a flat list of items: names
// of elements, classes, ids, placeholders, attributes, pseudo-classes,
// pseudo-elements, interpolations and combinators. A declaration is a
// property or a variable, a colon, a list of values and the flags, such as
// !default.
//
// A block holds declarations, rules and at-rules, so a rule can nest in
// another rule. In a block, a declaration such as a:b; and a rule such as
// a:b { } start with the same tokens, so the parser reads both until one of
// them fails, at the semicolon or at the brace.
//
// The grammar knows no at-rule by name. The prelude of an at-rule is a list
// of values, colons, operators and groups in parentheses. So @mixin,
// @include, @if, @else, @each, @for, @use and the at-rules of CSS are
// at-rules here, and the highlight query finds their words, such as in and
// through.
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

// A name, such as the name of a variable after $.
const NAME = `(--|-?${NAME_START})${NAME_CHAR}*`;

module.exports = grammar({
  name: 'scss',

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
      $.placeholder,
      $.attribute_selector,
      $.pseudo_class_selector,
      $.pseudo_element_selector,
      $.interpolation,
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

    // A placeholder selector, such as %button, which @extend names.
    placeholder: _ => new RegExp(`%${NAME_CHAR}+`),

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

    // The prelude can name a class and end with a flag, as in
    // @extend .link !optional.
    at_rule: $ => seq(
      $.at_keyword,
      repeat(choice(
        $._value,
        $.class_selector,
        $.flag,
        $.important,
        ':',
        $._comparison,
      )),
      choice(';', $.block),
    ),

    at_keyword: _ => token(seq('@', new RegExp(`-?-?${NAME_START}${NAME_CHAR}*`))),

    declaration: $ => seq($._declaration, ';'),

    _last_declaration: $ => $._declaration,

    _declaration: $ => seq(
      choice(
        alias($.identifier, $.property_name),
        $.variable,
        $.interpolation,
      ),
      ':',
      repeat($._value),
      repeat(choice($.important, $.flag)),
    ),

    important: _ => token(seq('!', /[ \t]*/, /[iI][mM][pP][oO][rR][tT][aA][nN][tT]/)),

    // The flags of a declaration of a variable and of @extend.
    flag: _ => token(seq('!', /[ \t]*/, choice('default', 'global', 'optional'))),

    _value: $ => choice(
      alias($.identifier, $.plain_value),
      $.variable,
      $.interpolation,
      $.placeholder,
      $.color_value,
      $.number_value,
      $.string_value,
      $.call_expression,
      $.parenthesized_value,
      $.grid_value,
      $.nesting_selector,
      ',',
      '/',
      '*',
      '+',
      '-',
      '%',
      '=',
      '==',
      '!=',
      '...',
    ),

    // A group in parentheses, as in ($a + 1) * 2, in a map such as
    // (key: value), or in the query of @media (min-width: 600px).
    parenthesized_value: $ => seq(
      '(',
      repeat(choice($._value, ':', $._comparison)),
      ')',
    ),

    // A list in brackets, or the names of the lines of a grid, as in
    // [full-start].
    grid_value: $ => seq('[', repeat(choice($._value, ':')), ']'),

    _comparison: _ => choice('<', '>', '<=', '>='),

    // A variable, such as $color.
    variable: _ => new RegExp(`\\$${NAME}`),

    // An interpolation, such as #{$name}.
    interpolation: $ => seq('#{', repeat(choice($._value, ':', $._comparison)), '}'),

    call_expression: $ => choice(
      seq(alias($.identifier, $.function_name), $.arguments),
      // A function of a module, such as math.div(10px, 3). A name before
      // a dot is a module, not a value before a class.
      prec(1, seq(
        alias($.identifier, $.module),
        '.',
        alias($.identifier, $.function_name),
        $.arguments,
      )),
      seq(alias($._url, $.function_name), alias($._url_arguments, $.arguments)),
    ),

    arguments: $ => seq(
      token.immediate('('),
      repeat(choice($._value, ':', ';', $._comparison)),
      ')',
    ),

    // The argument of url() can be a string or a text with no quotes. The
    // text wins over a comment, as in url(//example.com/a.png).
    _url_arguments: $ => seq(
      token.immediate('('),
      optional(choice(
        $.string_value,
        $.interpolation,
        alias(token(prec(1, /[^)'"#\s][^)\s]*/)), $.plain_value),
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
      // The unit wins over the operator %.
      optional(alias(token.immediate(prec(1, /[a-zA-Z%]+/)), $.unit)),
    ),

    string_value: _ => token(choice(
      /"([^"\\\n]|\\(.|\n))*"/,
      /'([^'\\\n]|\\(.|\n))*'/,
    )),

    _hash: _ => new RegExp(`#${NAME_CHAR}+`),

    // The rule comes before identifier, because the token that comes first
    // wins when two tokens match the same text.
    _url: _ => /[uU][rR][lL]/,

    identifier: _ => new RegExp(NAME),

    // A comment of CSS, or a comment to the end of the line.
    comment: _ => token(choice(
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      seq('//', /[^\n]*/),
    )),
  },
});
