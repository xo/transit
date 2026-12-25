/**
 * @file A small grammar of Java Server Pages
 * @license MIT
 */

// xo writes this grammar from the specifications of Jakarta Server Pages and
// of the Jakarta Expression Language, for the code blocks of Markdown (D145).
// It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A page
// is a list of text, directives in <%@ %>, code in <% %>, <%= %> and <%! %>,
// expressions in ${ } and #{ }, and comments in <%-- --%>. The injection
// query gives the text to the grammar htmllite as one document. An action,
// such as <jsp:include> or <c:if>, is a tag of that document.
//
// The code is Java, and the injection query gives it to the grammar javalite.
// The code of all the tags is one document, because a block can start in one
// tag and end in another tag.
//
// An expression in ${ } holds a list of items: names, members, calls,
// literals, operators and groups. A keyword, such as empty or eq, is a name,
// and the highlight query knows it.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'jsp',

  extras: _ => [/\s/],

  rules: {
    page: $ => repeat(choice(
      $.text,
      alias($._space, $.text),
      alias($._special_text, $.text),
      $.comment,
      $.directive,
      $.scriptlet,
      $.expression_tag,
      $.declaration,
      $.expression,
    )),

    // The text between the tags. A \ before a $, a # or a < makes it text.
    text: _ => token(repeat1(choice(
      /[^<$#\\]/,
      /<[^%<$#\\]/,
      /[$#][^{<$#\\]/,
      /\\[^\\]/,
    ))),

    // The white space at the start of a text. The precedence makes it win
    // over the white space of extras, so that no white space of the text is
    // lost.
    _space: _ => token(prec(1, /\s+/)),

    // A character that starts no tag, right before a tag or at the end of
    // the file.
    _special_text: _ => token(choice('<', '$', '#', '\\')),

    comment: _ => token(/<%--([^-]|-[^-]|--+[^-%]|--+%[^>])*--+%>/),

    // A directive, such as <%@ page import="java.util.List" %>.
    directive: $ => seq(
      '<%@',
      optional(alias($._name, $.directive_name)),
      repeat(choice($.attribute, $.attribute_value)),
      '%>',
    ),

    attribute: $ => prec.right(seq(
      alias($._name, $.attribute_name),
      optional(seq('=', optional($.attribute_value))),
    )),

    // The name of a directive or of an attribute, such as body-content.
    _name: _ => /[A-Za-z_][A-Za-z0-9_.:-]*/,

    attribute_value: _ => token(choice(
      /"([^"\\]|\\[\s\S])*"/,
      /'([^'\\]|\\[\s\S])*'/,
    )),

    scriptlet: $ => seq('<%', optional($.java_code), '%>'),

    // An expression of Java, such as <%= name %>.
    expression_tag: $ => seq('<%=', optional($.java_code), '%>'),

    // A declaration of Java, such as <%! int count = 0; %>.
    declaration: $ => seq('<%!', optional($.java_code), '%>'),

    // Java up to the first %>.
    java_code: _ => token(/([^%]|%+[^%>])+/),

    // An expression of the Expression Language, such as ${user.name}.
    expression: $ => seq(choice('${', '#{'), optional($._elements), '}'),

    _elements: $ => repeat1(choice($._item, ',', ';', ':')),

    _item: $ => choice(
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.number,
      $.operator,
      $.list,
      $.array,
      $.map,
      $._alternative,
    ),

    // Two parts of a conditional with no space between them, as in a ? b:c.
    // The start of it reads as the start of a call such as fn:trim(b).
    _alternative: $ => prec.right(seq(
      $.identifier,
      alias(token.immediate(':'), ':'),
      optional($.identifier),
    )),

    // The part after a dot, as in user.name or user.getName().
    member: $ => seq('.', choice($.identifier, $.call)),

    // A call, such as fn:length(list).
    call: $ => seq(
      optional(seq(
        field('namespace', $.identifier),
        alias(token.immediate(':'), ':'),
      )),
      field('name', $.identifier),
      alias(token.immediate('('), '('),
      optional($._elements),
      ')',
    ),

    list: $ => seq('(', optional($._elements), ')'),

    array: $ => seq('[', optional($._elements), ']'),

    // A set or a map, as in {"a": 1}.
    map: $ => seq('{', optional($._elements), '}'),

    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\]+/)),
          $.escape_sequence,
        )),
        token.immediate('\''),
      ),
    ),

    escape_sequence: _ => token.immediate(/\\[\s\S]/),

    number: _ => token(/([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?/),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '==', '!=', '<', '>', '<=', '>=', '&&', '||',
      '!', '?', '=', '+=', '->', '&', '|',
    )),

    identifier: _ => /[A-Za-z_$\u00aa-\uffff][A-Za-z0-9_$\u00aa-\uffff]*/,
  },
});
