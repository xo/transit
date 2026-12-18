/**
 * @file A small grammar of Erlang
 * @license MIT
 */

// xo writes this grammar from the Erlang reference manual, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each clause and expression. A source file is a
// list of forms, and each form ends with a dot. A form is a list of items:
// keywords, atoms, variables, macros, calls, records, literals, operators,
// the separators , and ;, and groups in parentheses, brackets, braces or
// << and >>. The last form of a text can end without a dot. The highlight
// query finds the parts of a form from the order of the items, such as the
// name of a function at the start of a form.
//
// A form that starts with - and an atom, as in -module(m), is an attribute.
// Elsewhere, - is an operator. Each keyword is a node keyword, which holds
// an anonymous node with the name of the keyword, such as "case". The token
// atom is the word of the grammar. An operator is a node operator, which
// holds an anonymous node for each operator, such as "->".
//
// A call is an atom with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A comment is % to the end of the
// line.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'after', 'and', 'andalso', 'band', 'begin', 'bnot', 'bor', 'bsl', 'bsr',
  'bxor', 'case', 'catch', 'cond', 'div', 'else', 'end', 'fun', 'if', 'let',
  'maybe', 'not', 'of', 'or', 'orelse', 'receive', 'rem', 'try', 'when',
  'xor',
];

const OPERATORS = [
  '+', '-', '*', '/', '=', '==', '/=', '=:=', '=/=', '<', '>', '=<', '>=',
  '++', '--', '!', '<-', '<=', '->', '=>', ':=', '::', '||', '|', ':', '..',
  '...', '?=',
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
  name: 'erlang',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.atom,

  rules: {
    source_file: $ => seq(
      repeat($.form),
      optional(alias($._last_form, $.form)),
    ),

    form: $ => seq(
      optional($.attribute),
      optional($._items),
      '.',
    ),

    // The last form of a text, with no dot.
    _last_form: $ => choice(
      seq($.attribute, optional($._items)),
      $._items,
    ),

    _items: $ => repeat1(choice($._item, ',', ';')),

    _item: $ => choice(
      $.keyword,
      $.atom,
      $.quoted_atom,
      $.variable,
      $.macro,
      $.call,
      $.record,
      $.string,
      $.char,
      $.number,
      $.operator,
      $.list,
      $.array,
      $.object,
      $.binary,
    ),

    // An attribute, as in -module(m) or -spec f() -> ok.
    attribute: $ => prec(1, seq(
      '-',
      field('name', choice($.atom, $.call, $.keyword)),
    )),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call.
    list: $ => seq('(', elements($), ')'),

    // A list in brackets.
    array: $ => seq('[', elements($), ']'),

    // A tuple in braces, or the fields of a map or a record after #.
    object: $ => seq('{', elements($), '}'),

    // A binary, as in <<1, X:8, "a">>.
    binary: $ => seq('<<', elements($), '>>'),

    element: $ => repeat1(choice($._item, ';')),

    call: $ => seq(
      field('name', choice($.atom, $.quoted_atom)),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A map, as in #{a => 1}, or a record, as in #point{x = 1} or
    // P#point.x.
    record: $ => prec.right(seq(
      '#',
      optional(field('name', choice($.atom, $.quoted_atom))),
      optional(choice(
        $.object,
        alias(token.immediate(/\.[a-z][A-Za-z0-9_@]*/), $.field),
      )),
    )),

    quoted_atom: _ => /'([^'\\\n]|\\[^\n])*'/,

    // A variable, which starts with a capital letter or _.
    variable: _ => /[A-Z_][A-Za-z0-9_@]*/,

    // A macro, as in ?MODULE or ?LOG(x).
    macro: _ => /\?\??[A-Za-z_][A-Za-z0-9_@]*/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that % in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\~]+/)),
        $.escape_sequence,
        alias(token.immediate(prec(1, /~[0-9.*\-]*[a-zA-Z~]?/)), $.format),
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{2}/,
      /\\x\{[0-9a-fA-F]+\}/,
      /\\\^[a-zA-Z]/,
      /\\[^\n]/,
    ))),

    // A character, as in $a or $\n.
    char: _ => /\$(\\([0-7]{1,3}|x[0-9a-fA-F]{2}|x\{[0-9a-fA-F]+\}|\^[a-zA-Z]|[^\n])|[^\\])/,

    // An integer, a float or an integer in a base, as in 16#FF.
    number: _ => token(choice(
      /[0-9]+(_[0-9]+)*(\.[0-9]+(_[0-9]+)*([eE][+-]?[0-9]+)?)?/,
      /[0-9]+#[0-9A-Za-z]+(_[0-9A-Za-z]+)*/,
    )),

    operator: _ => choice(...OPERATORS),

    // The rule comes after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    atom: _ => /[a-z][A-Za-z0-9_@]*/,

    comment: _ => /%[^\n]*/,
  },
});
