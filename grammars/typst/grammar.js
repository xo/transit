/**
 * @file A small grammar of Typst
 * @license MIT
 */

// xo writes this grammar from the reference documentation of Typst, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. Typst
// has three modes, and the grammar has the items of each one: markup, code
// after # or in braces, and math between $ and $.
//
// Markup is a list of lines, because a heading, an item of a list and a
// statement such as #let end at the end of a line. The other parts of a line
// are tokens: strong text, emphasis, raw text, URLs, labels, references and
// escapes. A strong text or an emphasis that holds code, math or brackets
// reads as its parts.
//
// Code is a flat list of items: keywords, names, literals, operators, calls,
// and groups in parentheses, braces or brackets. The grammar does not read
// the structure of an expression. In markup, a # and a name start an
// expression, which goes on with the fields, the arguments and the content
// that come right after it, with no space. A statement such as #set goes on
// to the end of the line. #if, #for and #while end at their last block, so
// that text can follow them.
//
// Math is a flat list of names, calls, numbers, strings and operators.
//
// A newline is a token, not white space, so that it can end a line of markup.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// A letter that can start a name, and a character of a name.
const START = String.raw`[A-Za-z_\u00AA-\uFFFF]`;
const PART = String.raw`[A-Za-z0-9_\u00AA-\uFFFF-]`;

module.exports = grammar({
  name: 'typst',

  extras: $ => [
    /[ \t\r]/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => optional($._markup),

    // Lines of markup.
    _markup: $ => choice(
      $._line,
      seq(optional($._line), repeat1(seq($._newline, optional($._line)))),
    ),

    _line: $ => choice(
      $.heading,
      $.list_item,
      $._line_items,
    ),

    heading: $ => seq(
      choice(
        $.h1_marker,
        $.h2_marker,
        $.h3_marker,
        $.h4_marker,
        $.h5_marker,
        $.h6_marker,
      ),
      optional($._line_items),
    ),

    h1_marker: _ => /=[ \t]+/,
    h2_marker: _ => /==[ \t]+/,
    h3_marker: _ => /===[ \t]+/,
    h4_marker: _ => /====[ \t]+/,
    h5_marker: _ => /=====[ \t]+/,
    h6_marker: _ => /======+[ \t]+/,

    list_item: $ => seq($.list_marker, optional($._line_items)),

    // The marker of a list, of a numbered list or of a term.
    list_marker: _ => /([-+\/]|[0-9]+\.)[ \t]+/,

    // The items of a line. A statement ends the line, or it ends at a
    // semicolon.
    _line_items: $ => choice(
      seq(repeat1($._markup_item), optional($.statement)),
      $.statement,
    ),

    _markup_item: $ => choice(
      $.strong,
      $.emphasis,
      $.raw,
      $.raw_block,
      $.math,
      $.url,
      $.label,
      $.reference,
      $.escape,
      $.symbol,
      $.embedded,
      $.control,
      seq($.statement, ';'),
      $.brackets,
      $._text,
    ),

    // Brackets in markup, as in [1].
    brackets: $ => seq('[', optional($._markup), ']'),

    strong: _ => /\*[^\s*_#$\[\]\n]([^*#$\[\]\n]*[^\s*#$\[\]\n])?\*/,

    emphasis: _ => /_[^\s*_#$\[\]\n]([^_#$\[\]\n]*[^\s_#$\[\]\n])?_/,

    // Raw text on one line, as in `code`.
    raw: _ => /`[^`\n]*`/,

    // Raw text between three or more backticks. The language comes right
    // after the backticks. The form for four backticks can hold three.
    raw_block: $ => choice(
      seq(
        alias('```', $.raw_delimiter),
        optional($.language),
        optional(alias($._raw_text, $.raw_content)),
        alias(token.immediate(prec(3, '```')), $.raw_delimiter),
      ),
      seq(
        alias('````', $.raw_delimiter),
        optional($.language),
        optional(alias($._long_raw_text, $.raw_content)),
        alias(token.immediate(prec(3, '````')), $.raw_delimiter),
      ),
    ),

    language: _ => token.immediate(prec(3, /[A-Za-z][A-Za-z0-9_+-]*/)),

    _raw_text: _ => token.immediate(prec(2, /([^`]|`[^`]|``[^`])+/)),

    _long_raw_text: _ => token.immediate(prec(2,
      /([^`]|`[^`]|``[^`]|```[^`])+/,
    )),

    url: _ => /https?:\/\/([^\s\[\]<>"`$]*[^\s\[\]<>"`$.,;:!?')])/,

    label: _ => /<[A-Za-z0-9_\u00AA-\uFFFF][A-Za-z0-9_.:\u00AA-\uFFFF-]*>/,

    // A reference to a label, as in @intro or @intro[Section].
    reference: $ => prec.right(seq(
      alias(/@[A-Za-z0-9_\u00AA-\uFFFF]([A-Za-z0-9_.:\u00AA-\uFFFF-]*[A-Za-z0-9_\u00AA-\uFFFF-])?/, $.reference_name),
      optional(alias($._immediate_content, $.content)),
    )),

    escape: _ => /\\(u\{[0-9A-Fa-f]*\}|[^\s])/,

    // A shorthand for a symbol, or a line break.
    symbol: _ => choice('~', '--', '---', '...', '-?', '\\'),

    // A word of text, and a character that starts no token of its own. A
    // mark in a word, as in snake_case, is text. A word cannot hold //, which
    // starts a comment.
    _text: _ => token(choice(
      /[^\s*_`$#\[\]<@\\\/~]+(([*_]+|\/)[^\s*_`$#\[\]<@\\\/~]+)*/,
      /[*_`<@\/]/,
    )),

    // An expression in markup or in math, as in #name, #f(1)[a] or #x.y.
    embedded: $ => prec.right(seq(
      '#',
      optional(alias('context', $.keyword)),
      choice(
        $.call,
        $.identifier,
        $.constant,
        $.string,
        $.number,
        $.block,
        $.group,
        $.content,
        $.math,
        $.label,
        $.raw,
        $.raw_block,
      ),
      repeat($._embedded_suffix),
    )),

    _embedded_suffix: $ => choice(
      alias($._field_call, $.call),
      $.field,
    ),

    // A statement in markup, as in #let x = 1. It goes on to the end of the
    // line, but a group in it can hold newlines.
    statement: $ => prec.right(seq(
      '#',
      alias($._statement_keyword, $.keyword),
      repeat($._statement_item),
    )),

    _statement_keyword: _ => choice(
      'let', 'set', 'show', 'import', 'include', 'return', 'break',
      'continue',
    ),

    // #if, #for or #while in markup, with its blocks.
    control: $ => prec.right(seq(
      '#',
      optional(alias('context', $.keyword)),
      $._condition,
      $._body,
      repeat($._else),
    )),

    // The space after else is a part of the token, so that a word such as
    // elsewhere is text.
    _else: $ => prec.right(seq(
      alias(/else[ \t]+/, $.keyword),
      optional($._condition),
      $._body,
    )),

    _condition: $ => seq(
      alias(choice('if', 'for', 'while'), $.keyword),
      repeat1($._simple_item),
    ),

    _body: $ => choice($.block, $.content),

    // A semicolon ends a statement in markup.
    _statement_item: $ => choice(
      $._simple_item,
      $.block,
      $.content,
      '#',
    ),

    _code_item: $ => choice($._statement_item, ';'),

    // The items of code that are not a block or a content.
    _simple_item: $ => choice(
      $.call,
      $.identifier,
      $.field,
      $.keyword,
      $.constant,
      $.string,
      $.number,
      $.group,
      $.math,
      $.label,
      $.raw,
      $.raw_block,
      $.operator,
      ',',
      ':',
    ),

    keyword: _ => choice(
      'let', 'set', 'show', 'import', 'include', 'return', 'break',
      'continue', 'if', 'else', 'for', 'while', 'in', 'as', 'context', 'and',
      'or', 'not',
    ),

    constant: _ => choice('none', 'auto', 'true', 'false'),

    // A call. The arguments and the content come right after the name.
    call: $ => prec.right(seq(
      field('name', choice($.identifier, $.field)),
      repeat1($._call_argument),
    )),

    _field_call: $ => prec.right(seq(
      field('name', $.field),
      repeat1($._call_argument),
    )),

    _call_argument: $ => choice(
      $.arguments,
      alias($._immediate_content, $.content),
    ),

    arguments: $ => seq(
      token.immediate(prec(1, '(')),
      repeat(choice($._code_item, $._newline)),
      ')',
    ),

    // A group in parentheses: an expression, an array or a dictionary.
    group: $ => seq(
      '(',
      repeat(choice($._code_item, $._newline)),
      ')',
    ),

    // A block of code.
    block: $ => seq(
      '{',
      repeat(choice($._code_item, $._newline)),
      '}',
    ),

    // Markup in brackets.
    content: $ => seq('[', optional($._markup), ']'),

    _immediate_content: $ => seq(
      token.immediate(prec(1, '[')),
      optional($._markup),
      ']',
    ),

    // A field, with the period before it. A period before a space ends a
    // sentence, so it is not a part of the expression.
    field: _ => token.immediate(prec(1, new RegExp(`\\.${START}${PART}*`))),

    identifier: _ => new RegExp(`${START}${PART}*`),

    string: _ => /"([^"\\]|\\(.|\n))*"/,

    // A number, with an optional unit, such as 12pt, 50% or 0xff.
    number: _ => token(choice(
      /0[xob][0-9A-Fa-f]+/,
      /([0-9]+(\.[0-9]+)?|\.[0-9]+)([eE][+-]?[0-9]+)?(pt|mm|cm|in|em|fr|deg|rad|%)?/,
    )),

    operator: _ => choice(
      '=>', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '..', '+', '-',
      '*', '/', '=', '<', '>', '.',
    ),

    // Math, as in $x^2$. A formula of its own has a space after the first $
    // and before the last one.
    math: $ => seq('$', repeat($._math_item), '$'),

    _math_item: $ => choice(
      $.math_call,
      alias($._math_name, $.math_symbol),
      $.math_letter,
      $.string,
      alias($._math_number, $.number),
      alias($._math_operator, $.operator),
      $.escape,
      $.embedded,
      $.math_bracket,
      $._newline,
    ),

    // A function of math, as in frac(1, 2). Its arguments are items of math.
    math_call: $ => seq(
      field('name', alias($._math_name, $.math_symbol)),
      alias(token.immediate(prec(1, '(')), $.math_bracket),
    ),

    // A name of two or more letters, as in pi or arrow.r.
    _math_name: _ => /[A-Za-z\u00AA-\uFFFF]{2}[A-Za-z0-9\u00AA-\uFFFF]*(\.[A-Za-z]+)*/,

    math_letter: _ => /[A-Za-z\u00AA-\uFFFF]/,

    _math_number: _ => /[0-9]+(\.[0-9]+)?/,

    // An operator, the & of an alignment or the \ of a line break.
    _math_operator: _ => token(choice(
      /[=<>!:+*\/|~-][=<>|~-]*/,
      /[&^_,;.'?@%`\\]/,
    )),

    math_bracket: _ => /[()\[\]{}]/,

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      /\/\*([^*]|\*+[^*\/])*\*+\//,
    )),

    _newline: _ => /\n/,
  },
});
