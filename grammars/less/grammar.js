/**
 * @file A small grammar of Less
 * @license MIT
 */

// xo writes this grammar from the documentation of Less (D145). It copies
// no grammar of another project. It has the shape of the grammar css, but
// it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// style sheet is a list of rules, mixin calls, at-rules and declarations. A
// rule is a list of selectors, an optional guard and a block. A selector is
// a flat list of items: names of elements, classes, ids, attributes,
// pseudo-classes, pseudo-elements, interpolations and combinators. A class
// can have arguments, as a mixin does. A mixin call is a list of selectors
// and a semicolon. A declaration is a property or a variable, a colon and a
// list of values.
//
// A block holds declarations, mixin calls, rules and at-rules, so a rule
// can nest in another rule. In a block, a declaration such as a:b; and a
// rule such as a:b { } start with the same tokens, so the parser reads both
// until one of them fails, at the semicolon or at the brace. A mixin call
// such as a:b; is a declaration too, and the declaration wins.
//
// A variable, such as @color, and an at-rule, such as @media, start with
// the same token. The token is a variable when a colon comes after it, and
// in a value. The grammar knows no at-rule by name.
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

// A name, such as the name of a variable after @.
const NAME = `(--|-?${NAME_START})${NAME_CHAR}*`;

module.exports = grammar({
  name: 'less',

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
      $.mixin_call,
      $.at_rule,
      $.declaration,
      $.detached_ruleset,
      $.call_statement,
      ';',
    ),

    rule_set: $ => seq($.selectors, optional($.guard), $.block),

    // A call of a mixin, such as .mixin(); or #ns > .mixin() !important;.
    mixin_call: $ => seq($.selectors, optional($.important), ';'),

    // A call of a function as a statement, such as each(@list, { });.
    call_statement: $ => seq($.call_expression, ';'),

    // A guard, such as when (@mode = dark) and (iscolor(@c)).
    guard: $ => seq(
      'when',
      repeat1(choice($.parenthesized_value, 'and', 'or', 'not', ',')),
    ),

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

    // A class, or a mixin with its parameters or its arguments.
    class_selector: $ => seq(
      '.',
      choice(alias($.identifier, $.class_name), $.interpolation),
      optional($.arguments),
    ),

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

    // The arguments of a pseudo-class, such as :not(.a, .b), :nth-child(2n
    // + 1) or :extend(.a all).
    _selector_arguments: $ => seq(
      token.immediate('('),
      repeat(choice($._selector_item, $.string_value, ',', '-')),
      ')',
    ),

    // The prelude of an at-rule does not start with a colon, so that
    // @a: 1; is a declaration of a variable.
    at_rule: $ => seq(
      $.at_keyword,
      optional(seq(
        $._prelude_item,
        repeat(choice($._prelude_item, ':')),
      )),
      choice(';', $.block),
    ),

    _prelude_item: $ => choice($._value, $.important, $._comparison),

    at_keyword: _ => token(seq('@', new RegExp(`-?-?${NAME_START}${NAME_CHAR}*`))),

    declaration: $ => prec.dynamic(1, seq($._declaration, ';')),

    _last_declaration: $ => $._declaration,

    _declaration: $ => seq(
      choice(
        // A name can hold interpolations, as in border-@{side}.
        seq(alias($.identifier, $.property_name), repeat($.interpolation)),
        repeat1($.interpolation),
        $._variable_name,
      ),
      // A property can merge its values, as in transform+: and
      // transform+_:.
      optional(choice(token.immediate('+'), token.immediate('+_'))),
      ':',
      repeat($._value),
      optional($.important),
    ),

    // A variable that holds a block, such as @rules: { color: red; }.
    detached_ruleset: $ => seq($._variable_name, ':', $.block),

    _variable_name: $ => alias($.at_keyword, $.variable),

    important: _ => token(seq('!', /[ \t]*/, /[iI][mM][pP][oO][rR][tT][aA][nN][tT]/)),

    _value: $ => choice(
      alias($.identifier, $.plain_value),
      $._variable_name,
      $.variable,
      $.interpolation,
      $.escape,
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
      '...',
    ),

    // A group in parentheses, as in (@a + 1) * 2, in a guard such as
    // (@a > 0), or in the query of @media (min-width: 600px).
    parenthesized_value: $ => seq(
      '(',
      repeat(choice($._value, ':', $._comparison)),
      ')',
    ),

    // The names of the lines of a grid, as in [full-start], or a key of a
    // map, as in @config[@key].
    grid_value: $ => seq('[', repeat($._value), ']'),

    _comparison: _ => choice('<', '>', '<=', '>=', '=<'),

    // A property as a variable, such as $color, or a variable of a
    // variable, such as @@name.
    variable: _ => token(choice(
      new RegExp(`\\$${NAME}`),
      new RegExp(`@@${NAME}`),
    )),

    // An interpolation, such as @{name}.
    interpolation: $ => seq('@{', alias($.identifier, $.variable), '}'),

    // A string that Less does not read, such as ~"calc(100% - 1px)".
    escape: _ => token(seq('~', choice(
      /"([^"\\\n]|\\(.|\n))*"/,
      /'([^'\\\n]|\\(.|\n))*'/,
    ))),

    call_expression: $ => choice(
      seq(alias($.identifier, $.function_name), $.arguments),
      seq(alias($._url, $.function_name), alias($._url_arguments, $.arguments)),
    ),

    // The arguments of a function or of a mixin. A semicolon separates the
    // arguments of a mixin, and a block is an argument of each().
    arguments: $ => seq(
      token.immediate('('),
      repeat(choice($._value, ':', ';', $._comparison, $.block, $.important)),
      ')',
    ),

    // The argument of url() can be a string or a text with no quotes. The
    // text wins over a comment, as in url(//example.com/a.png).
    _url_arguments: $ => seq(
      token.immediate('('),
      optional(choice(
        $.string_value,
        $._variable_name,
        alias(token(prec(1, /[^)'"@\s][^)\s]*/)), $.plain_value),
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

    identifier: _ => new RegExp(NAME),

    // A comment of CSS, or a comment to the end of the line.
    comment: _ => token(choice(
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      seq('//', /[^\n]*/),
    )),
  },
});
