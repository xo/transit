/**
 * @file A small grammar of the DOT language of Graphviz
 * @license MIT
 */

// xo writes this grammar from the description of the DOT language in the
// documentation of Graphviz, for the code blocks of Markdown (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, IDs, attributes, ports, edge operators, attribute lists in
// brackets and blocks in braces. A line break is white space, and ; and ,
// are items. The highlight query finds the parts of a statement from the
// order of the items, such as the name after graph or subgraph.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "digraph". A keyword is in any case. An ID
// is a name, a number, a string in double quotes or an HTML string in
// angle brackets. An attribute is an ID, =, and an ID. A port is : and an
// ID, after a node ID.
//
// An HTML string holds text and tags in angle brackets. A regular
// expression reads the text between the outer brackets, so the grammar
// needs no external scanner. The expression reads the brackets in the text
// to a depth of 6. The injection query gives the text to the grammar
// htmllite.
//
// A comment is // to the end of the line, /* ... */, or a line that starts
// with #, which the C preprocessor writes.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = ['strict', 'graph', 'digraph', 'subgraph', 'node', 'edge'];

// The depth of the angle brackets that an HTML string can hold.
const HTML_DEPTH = 6;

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
 * Returns a pattern for the text of an HTML string: text that is not empty,
 * with angle brackets that match, to the depth depth.
 *
 * @param {number} depth
 */
function htmlText(depth) {
  let pattern = '[^<>]*';
  for (let i = 1; i < depth; i++) {
    pattern = `([^<>]|<${pattern}>)*`;
  }
  return `([^<>]|<${pattern}>)+`;
}

module.exports = grammar({
  name: 'dot',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice(
      $.keyword,
      $._id,
      $.attribute,
      $.port,
      $.edgeop,
      $.attribute_list,
      $.block,
      ';',
      ',',
      '+',
    ),

    keyword: _ => choice(
      ...KEYWORDS.map(k => alias(new RegExp(anyCase(k)), k)),
    ),

    _id: $ => choice(
      $.identifier,
      $.number,
      $.string,
      $.html_string,
    ),

    // An attribute, such as color=red.
    attribute: $ => seq(
      field('name', $._id),
      '=',
      field('value', $._id),
    ),

    // A port of a node, such as :p or :p:n.
    port: $ => prec.right(seq(':', $._id, optional(seq(':', $._id)))),

    edgeop: _ => choice('--', '->'),

    // A list of attributes, such as [color=red, shape=box].
    attribute_list: $ => seq('[', repeat($._item), ']'),

    // A block of statements, such as the body of a graph or of a subgraph.
    block: $ => seq('{', repeat($._item), '}'),

    identifier: _ => /[A-Za-z_\u0080-\uffff][A-Za-z0-9_\u0080-\uffff]*/,

    number: _ => /-?(\.[0-9]+|[0-9]+(\.[0-9]*)?)/,

    // A string in double quotes. A backslash escapes the character after
    // it, and a backslash at the end of a line joins the lines. The content
    // has a precedence above the comment, so that // in a string is not a
    // comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, /\\(.|\r?\n)/)),

    // An HTML string, such as <<b>bold</b>>.
    html_string: $ => seq(
      '<',
      optional(alias(token.immediate(prec(1, new RegExp(htmlText(HTML_DEPTH)))), $.html)),
      token.immediate('>'),
    ),

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      /#[^\n]*/,
    )),
  },
});
