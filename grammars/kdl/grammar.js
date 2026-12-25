/**
 * @file A small grammar of KDL
 * @license MIT
 */

// xo writes this grammar from the specifications of KDL 1.0.0 and KDL 2.0.0,
// for the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar reads the two versions at once, because a code block does not
// say its version. So true and #true are both booleans, and r#"a"# and
// #"a"# are both raw strings.
//
// The grammar is small and lenient, because it serves a highlighter. A
// document is a list of nodes. A line break or a ; ends a node. A node has a
// name, and then arguments, properties and children in any order. A \ at the
// end of a line goes on to the next line.
//
// The sign /- turns the node, the argument, the property or the children
// after it into a comment. The node slashdash holds the sign and the thing
// after it.
//
// The grammar needs no external scanner. A raw string is one token, with up
// to two # around it.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns a list of nodes. The last node needs no line break after it.
 *
 * @param {GrammarSymbols<string>} $
 */
function nodes($) {
  return seq(
    repeat(choice($._end, seq($._node, $._end))),
    optional($._node),
  );
}

module.exports = grammar({
  name: 'kdl',

  extras: $ => [
    /[ \t\r\f\uFEFF\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/,
    $.comment,
    $.line_continuation,
  ],

  word: $ => $.identifier,

  rules: {
    document: $ => nodes($),

    _end: _ => choice('\n', ';'),

    _node: $ => choice(
      $.node,
      alias($._slashdash_node, $.slashdash),
    ),

    _slashdash_node: $ => seq('/-', $.node),

    node: $ => seq(
      optional($.type),
      field('name', $._text),
      repeat($._entry),
    ),

    _entry: $ => choice(
      $._value,
      $.property,
      $.children,
      alias($._slashdash_entry, $.slashdash),
    ),

    _slashdash_entry: $ => seq(
      '/-',
      choice($._value, $.property, $.children),
    ),

    children: $ => seq('{', nodes($), '}'),

    // A property, as in key=1. A value of KDL 2 can be a name with no
    // quotes.
    property: $ => prec(1, seq(
      field('name', $._text),
      '=',
      field('value', $._value),
    )),

    _value: $ => prec.right(seq(
      optional($.type),
      choice($._text, $.number, $.boolean, $.null),
    )),

    // The type of a node or of a value, as in (u8)1.
    type: $ => seq('(', $._text, ')'),

    _text: $ => choice($.identifier, $.string),

    // The content has a precedence above the comment, so that // in a string
    // is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\]+/)),
          $.escape_sequence,
          $._backslash,
        )),
        token.immediate('"'),
      ),
      seq(
        '"""',
        repeat(choice(
          token.immediate(prec(1, /[^"\\]+/)),
          token.immediate(/"/),
          $.escape_sequence,
          $._backslash,
        )),
        token.immediate('"""'),
      ),
      $._raw_string,
    ),

    _raw_string: _ => token(choice(
      /r"[^"]*"/,
      /r?#"([^"]|"+[^"#])*"+#/,
      /r?##"([^"]|("+#)*"+[^"#]|("+#)+[^"#])*("+#)*"+##/,
    )),

    // A backslash before white space removes the white space.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\["\\/bfnrts]/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\\s+/,
    ))),

    _backslash: _ => token.immediate(/\\/),

    number: _ => token(choice(
      /[+-]?[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /[+-]?0x[0-9a-fA-F][0-9a-fA-F_]*/,
      /[+-]?0o[0-7][0-7_]*/,
      /[+-]?0b[01][01_]*/,
      '#inf', '#-inf', '#nan',
    )),

    boolean: _ => choice('true', 'false', '#true', '#false'),

    null: _ => choice('null', '#null'),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[^\s\\/(){}\[\];="#][^\s\\/(){}\[\];="]*/,

    // A \ at the end of a line, with a comment before the line break or not.
    line_continuation: _ => token(/\\[ \t]*(\/\/[^\n]*)?\r?\n/),

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      /\/\*[^*]*\*+([^/*][^*]*\*+)*\//,
    )),
  },
});
