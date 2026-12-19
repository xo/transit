/**
 * @file A small grammar of Sass
 * @license MIT
 */

// xo writes this grammar from the documentation of Sass, for the indented
// syntax (D145). It copies no grammar of another project. It has the shape
// of the grammar scss, but it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// style sheet is a list of lines. A line is a list of selectors, a
// declaration, an at-rule, or the use or the definition of a mixin in the
// short form, as in +reset or =reset. The indent of a line gives the
// nesting in Sass, but the grammar does not read it, so a line does not
// nest in another line.
//
// A selector is a flat list of items: names of elements, classes, ids,
// placeholders, attributes, pseudo-classes, pseudo-elements,
// interpolations and combinators. A list of selectors can go on to the
// next line after a comma. A declaration is a property or a variable, a
// colon, a list of values and the flags, such as !default.
//
// A list of selectors such as a:hover and a declaration such as a: b start
// with the same tokens, so the parser reads both up to the end of the line,
// and the selector wins when both fit. A colon with a space after it, as in
// color: red, starts the values of a declaration.
//
// The grammar knows no at-rule by name. The prelude of an at-rule is a list
// of values, colons, operators and groups in parentheses. So @mixin,
// @include, @if, @else, @each, @for, @use and the at-rules of CSS are
// at-rules here, and the highlight query finds their words, such as in and
// through.
//
// The grammar needs no external scanner. A comment /* */ that does not
// close on its line goes on to the end of the line.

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
  name: 'sass',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
  ],

  conflicts: $ => [
    [$._selector_item, $._declaration_start],
  ],

  rules: {
    // The last line needs no newline.
    stylesheet: $ => seq(
      repeat(choice(seq($._line, $._newline), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      $.selectors,
      $.declaration,
      $.at_rule,
    ),

    _newline: _ => /\n/,

    // The selectors of a rule, separated by commas. A comma at the end of a
    // line goes on to the next line.
    selectors: $ => prec.dynamic(1, seq(
      repeat1($._selector_item),
      repeat(seq(',', optional($._newline), repeat1($._selector_item))),
    )),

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

    // A pseudo-class, as in a:hover. The name comes right after the colon.
    pseudo_class_selector: $ => seq(
      ':',
      alias($._immediate_identifier, $.class_name),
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

    // An at-rule, or a mixin in the short form: +name uses it, as
    // @include does, and =name defines it, as @mixin does. The prelude can
    // name a class and end with a flag, as in @extend .link !optional.
    at_rule: $ => seq(
      choice($.at_keyword, $.mixin),
      repeat(choice(
        $._value,
        $.class_selector,
        $.flag,
        $.important,
        ':',
        $._comparison,
      )),
    ),

    at_keyword: _ => token(seq('@', new RegExp(`-?-?${NAME_START}${NAME_CHAR}*`))),

    mixin: _ => token(seq(/[+=]/, new RegExp(NAME))),

    declaration: $ => seq(
      $._declaration_start,
      ':',
      repeat($._value),
      repeat(choice($.important, $.flag)),
    ),

    _declaration_start: $ => choice(
      alias($.identifier, $.property_name),
      $.variable,
      $.interpolation,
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
    // (key: value), or in the query of @media (min-width: 600px). A group
    // can go on to the next lines.
    parenthesized_value: $ => seq(
      '(',
      repeat(choice($._value, ':', $._comparison, $._newline)),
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
      repeat(choice($._value, ':', $._comparison, $._newline)),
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

    _immediate_identifier: _ => token.immediate(new RegExp(NAME)),

    // A comment of CSS, or a comment to the end of the line. A comment of
    // CSS that does not close goes on to the end of the line.
    comment: _ => token(choice(
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      seq('/*', /[^\n]*/),
      seq('//', /[^\n]*/),
    )),
  },
});
