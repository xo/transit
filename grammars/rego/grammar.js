/**
 * @file A small grammar of Rego
 * @license MIT
 */

// xo writes this grammar from the policy reference of Open Policy Agent, for
// the code blocks of Markdown (D145). It reads Rego v0 and Rego v1. It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each rule. A module is a list of items:
// keywords, names, literals, operators, calls, names after a dot and groups
// in parentheses, brackets or braces. A group holds its items in nodes
// element, one for each part between two commas. A line break is white
// space. The highlight query finds the parts of a rule from the order of
// the items, such as the name before if.
//
// if, contains, every and in are keywords in every place but after a dot. So
// a v0 policy that uses one of them as a name has the color of the keyword.
// contains with ( right after it is the name of a call.
//
// A template string, as in $"a {x}", holds a node for each expression in
// braces.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'as', 'contains', 'default', 'else', 'every', 'if', 'import', 'in', 'not',
  'package', 'some', 'with',
];

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

module.exports = grammar({
  name: 'rego',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.number,
      $.string,
      $.raw_string,
      $.template_string,
      $.boolean,
      $.null,
      $.operator,
      $.call,
      $.member,
      $.group,
      $.array,
      $.object,
      ':',
      ';',
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as an expression.
    group: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array, an array comprehension or a
    // reference.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as an object, a set, a comprehension or the
    // body of a rule.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A call is a name with ( right after it, with no space.
    call: $ => seq(
      field('name', choice($.identifier, alias('contains', $.identifier))),
      token.immediate('('),
      elements($),
      ')',
    ),

    // The name after a dot, as in input.user or json.unmarshal(x).
    member: $ => seq('.', choice(
      $.identifier,
      alias('contains', $.identifier),
      $.call,
    )),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    number: _ => /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,

    // A string in double quotes, on one line.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    // A raw string in back quotes has no escape sequence.
    raw_string: _ => /`[^`]*`/,

    // A template string in double quotes or in back quotes.
    template_string: $ => choice(
      seq(
        '$"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\{\n]+/)),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('"'),
      ),
      seq(
        '$`',
        repeat(choice(
          token.immediate(prec(1, /([^`\\{]|\\[^{])+/)),
          alias(token.immediate(prec(1, '\\{')), $.escape_sequence),
          $.interpolation,
        )),
        token.immediate('`'),
      ),
    ),

    interpolation: $ => seq(
      token.immediate(prec(1, '{')),
      optional($.element),
      '}',
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\[^\n]/,
    ))),

    operator: _ => token(choice(
      ':=', '=', '==', '!=', '<', '<=', '>', '>=', '+', '-', '*', '/', '%',
      '&', '|',
    )),

    // The rule comes after the rules that hold keywords, such as boolean
    // and null, because the token that comes first wins when two tokens
    // match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => /#[^\n]*/,
  },
});
