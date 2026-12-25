/**
 * @file A small grammar of Stylus
 * @license MIT
 */

// xo writes this grammar from the documentation of Stylus, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. In
// Stylus, the braces, the colons and the semicolons are optional, so a style
// sheet is a list of lines here. The indent of a line gives the nesting in
// Stylus, but the grammar does not read it, so a line does not nest in
// another line. A brace of a block and a semicolon end a line too.
//
// A line is a node selector or a node line. A node selector starts with a
// name of an element of HTML or SVG, a class, an id, &, a combinator, an
// attribute or a pseudo-class. The grammar knows the names of the elements
// and of the pseudo-classes, because color red and ul li have the same
// form, and so do color:red and a:hover. An element whose name is a property
// too, such as font, reads as a property.
//
// A node line is any other line: a declaration, an assignment, a use of a
// mixin, an at-rule or a statement such as if. It is a list of items:
// keywords, names, variables, calls, members, literals, operators and groups
// in parentheses or brackets. The highlight query finds the parts of a line
// from the order of the items, such as the name of a property first.
//
// A comma at the end of a line goes on to the next line, and so does a
// backslash.
//
// The grammar needs no external scanner. An interpolation is a name, a call
// or an operation in braces, as in {side} or {i + 1}.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The elements of HTML and SVG. The names font, content, cursor, filter,
// mask, marker, stop-color and the like are properties, so they are not in
// the list.
const TAGS = [
  'a', 'abbr', 'address', 'area', 'article', 'aside', 'audio', 'b',
  'blockquote', 'body', 'br', 'button', 'canvas', 'caption', 'circle',
  'cite', 'code', 'col', 'colgroup', 'dd', 'del', 'details', 'dfn',
  'dialog', 'div', 'dl', 'dt', 'ellipse', 'em', 'embed', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'g', 'h1', 'h2', 'h3', 'h4',
  'h5', 'h6', 'head', 'header', 'hgroup', 'hr', 'html', 'i', 'iframe',
  'img', 'input', 'ins', 'kbd', 'label', 'legend', 'li', 'line', 'link',
  'main', 'mark', 'menu', 'meta', 'meter', 'nav', 'noscript', 'object',
  'ol', 'optgroup', 'option', 'output', 'p', 'path', 'picture', 'polygon',
  'polyline', 'pre', 'progress', 'q', 'rect', 's', 'samp', 'script',
  'search', 'section', 'select', 'slot', 'small', 'source', 'span',
  'strong', 'style', 'sub', 'summary', 'sup', 'svg', 'table', 'tbody',
  'td', 'template', 'text', 'textarea', 'tfoot', 'th', 'thead', 'time',
  'title', 'tr', 'track', 'tspan', 'u', 'ul', 'use', 'var', 'video', 'wbr',
];

const PSEUDO_CLASSES = [
  'active', 'any-link', 'autofill', 'checked', 'default', 'defined', 'dir',
  'disabled', 'empty', 'enabled', 'first', 'first-child', 'first-letter',
  'first-line', 'first-of-type', 'focus', 'focus-visible', 'focus-within',
  'fullscreen', 'has', 'host', 'host-context', 'hover', 'indeterminate',
  'in-range', 'invalid', 'is', 'lang', 'last-child', 'last-of-type', 'link',
  'matches', 'not', 'nth-child', 'nth-last-child', 'nth-last-of-type',
  'nth-of-type', 'only-child', 'only-of-type', 'optional', 'out-of-range',
  'placeholder-shown', 'read-only', 'read-write', 'required', 'root',
  'scope', 'target', 'user-invalid', 'valid', 'visited', 'where', 'before',
  'after',
];

const KEYWORDS = [
  'if', 'else', 'unless', 'for', 'in', 'return', 'is', 'isnt', 'not', 'and',
  'or', 'defined',
];

// The signs of an assignment.
const ASSIGNMENTS = ['=', '?=', ':=', '+=', '-=', '*=', '/=', '%='];

// The first character of a name after an optional -, and any other
// character of a name.
const NAME_START = /([a-zA-Z_]|[^\x00-\x7F])/.source;
const NAME_CHAR = /([a-zA-Z0-9_$-]|[^\x00-\x7F])/.source;
const NAME = `-?-?${NAME_START}${NAME_CHAR}*`;

module.exports = grammar({
  name: 'stylus',

  extras: $ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    stylesheet: $ => seq(
      optional($._line),
      repeat(seq(choice($._newline, ';', '{', '}'), optional($._line))),
    ),

    _line: $ => choice($.selector, $.line),

    _newline: _ => /\n/,

    // The selectors of a rule, separated by commas.
    selector: $ => seq(
      $._selector_start,
      repeat($._selector_item),
    ),

    _selector_start: $ => choice(
      $.tag_name,
      $.class_selector,
      $.id_selector,
      $.nesting_selector,
      $.root_reference,
      $.universal_selector,
      $.attribute_selector,
      $.pseudo_class,
      $.pseudo_element,
      // A selector of a keyframe, such as 50%.
      $.number,
      $._combinator,
    ),

    _selector_item: $ => choice(
      $._selector_start,
      // A custom element, or the end of a name, as in &-active.
      alias($.identifier, $.tag_name),
      $.interpolation,
      $.selector_arguments,
      $.variable,
      $._comma,
    ),

    tag_name: _ => choice(...TAGS),

    class_selector: _ => new RegExp(`\\.${NAME}`),

    id_selector: $ => $._hash,

    nesting_selector: _ => '&',

    // The root /, the parent ../, the first selector ~/ or a partial
    // reference, such as ^[0] or ^[1..-1].
    root_reference: _ => token(choice('/', /(\.\.\/)+/, '~/', /\^\[[^\]\n]*\]/)),

    universal_selector: _ => '*',

    attribute_selector: $ => seq(
      '[',
      alias(choice($.identifier, $.tag_name), $.attribute_name),
      optional(seq(
        alias(choice('=', '~=', '^=', '$=', '*=', '|='), $.operator),
        choice($.string, $._any_identifier, $.number),
        // The flag i or s.
        optional($._any_identifier),
      )),
      ']',
    ),

    pseudo_class: _ => token(seq(':', choice(...PSEUDO_CLASSES))),

    pseudo_element: _ => new RegExp(`::${NAME}`),

    // The arguments of a pseudo-class, such as :not(.a, .b) or
    // :nth-child(2n + 1).
    selector_arguments: $ => seq(
      '(',
      repeat(choice($._selector_item, $.string, $._newline)),
      ')',
    ),

    _combinator: $ => alias(choice('>', '+', '~', '-'), $.operator),

    line: $ => choice(
      seq($._line_start, repeat($._item)),
      // An assignment to a name that is the name of an element too, or a
      // key of an object, as in { small: 10px }.
      seq(
        alias($.tag_name, $.identifier),
        choice($.assignment_operator, ':'),
        repeat($._item),
      ),
    ),

    _line_start: $ => choice(
      $.keyword,
      $.identifier,
      $.variable,
      $.interpolation,
      $.at_keyword,
      $.call,
      $.block_mixin,
      $.string,
      $.boolean,
      $.null,
      $.list,
      $.important,
      alias(choice('!', '@'), $.operator),
      $.assignment_operator,
      ':',
      $._comma,
    ),

    _item: $ => choice(
      $._any_identifier,
      $.keyword,
      $.variable,
      $.interpolation,
      $.at_keyword,
      $.call,
      $.member,
      $.class_selector,
      $.pseudo_class,
      $.pseudo_element,
      $.string,
      $.boolean,
      $.null,
      $.number,
      $.color,
      $.list,
      $.array,
      $.important,
      $.operator,
      $.assignment_operator,
      $._comma,
      ':',
    ),

    _any_identifier: $ => choice(
      $.identifier,
      alias($.tag_name, $.identifier),
    ),

    keyword: _ => choice(...KEYWORDS),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // An at-rule, such as @media, or the value of a property, such as
    // @width.
    at_keyword: _ => new RegExp(`@${NAME}`),

    // The call of a mixin with a block, as in +media(600px).
    block_mixin: $ => seq(
      '+',
      token.immediate(new RegExp(NAME)),
      optional($._arguments),
    ),

    // The use or the definition of a function or of a mixin.
    call: $ => choice(
      seq(field('name', $._any_identifier), $._arguments),
      seq(field('name', alias('url', $.identifier)), $._url_arguments),
    ),

    _arguments: $ => seq(
      token.immediate('('),
      repeat($._group_item),
      ')',
    ),

    // The argument of url() can be a text with no quotes. The text wins
    // over a comment, as in url(//example.com/a.png).
    _url_arguments: $ => seq(
      token.immediate('('),
      choice(
        alias(
          token.immediate(prec(1, /[a-zA-Z0-9_$-]*[.\/:][^)\s'"]*/)),
          $.string,
        ),
        repeat($._group_item),
      ),
      ')',
    ),

    list: $ => seq('(', repeat($._group_item), ')'),

    array: $ => seq('[', repeat($._group_item), ']'),

    // A group can go on to the next lines, and it can hold an object or a
    // block.
    _group_item: $ => choice($._item, $._newline, '{', '}', ';'),

    // The part after a dot, as in colors.primary.
    member: _ => token.immediate(prec(1, new RegExp(`\\.${NAME_START}${NAME_CHAR}*`))),

    // A comma holds the end of the line and the indent of the next line.
    _comma: _ => choice(',', alias(token(/,[ \t\r]*\n\s*/), ',')),

    important: _ => token(/![ \t]*(important|optional)/),

    interpolation: _ => new RegExp(
      `\\{[ \\t]*\\$?${NAME}(\\([^(){}\\n]*\\))?([ \\t]*[-+*/%][ \\t]*[a-zA-Z0-9_$.-]+)*[ \\t]*\\}`,
    ),

    // A variable with a $, which can be a placeholder selector too.
    variable: _ => new RegExp(`\\$${NAME_CHAR}+`),

    color: $ => $._hash,

    _hash: _ => new RegExp(`#${NAME_CHAR}+`),

    // A number with its unit, such as 10px, 1.5em or 50%.
    number: $ => seq(
      token(seq(
        optional(/[+-]/),
        /([0-9]+(\.[0-9]+)?|\.[0-9]+)([eE][+-]?[0-9]+)?/,
      )),
      // The unit wins over the operator %.
      optional(alias(token.immediate(prec(1, /[a-zA-Z]+|%/)), $.unit)),
    ),

    string: _ => token(choice(
      /"([^"\\\n]|\\(.|\n))*"/,
      /'([^'\\\n]|\\(.|\n))*'/,
    )),

    assignment_operator: _ => choice(...ASSIGNMENTS),

    operator: _ => choice(
      '+', '-', '*', '/', '%', '**', '==', '!=', '<', '>', '<=', '>=', '&&',
      '||', '!', '?', '..', '...', '~', '&', '@', '^',
    ),

    identifier: _ => new RegExp(NAME),

    // A comment of CSS that does not close goes on to the end of the line.
    comment: _ => token(choice(
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      seq('/*', /[^\n]*/),
      seq('//', /[^\n]*/),
    )),
  },
});
