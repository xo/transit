/**
 * @file A small grammar of Ada
 * @license MIT
 */

// xo writes this grammar from the Ada Reference Manual, for the code blocks
// of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, attributes, selected names, calls,
// literals, operators and groups in parentheses or brackets. begin and end
// are keywords, not a group. A group holds its items in nodes element, one
// for each part between two commas, so that an anchor of a query can find
// the first item of a part. A semicolon in a group, as in the parameters of
// a procedure, is an item of the group. The highlight query finds the parts
// of a declaration from the order of the items, such as the name after
// procedure.
//
// Ada does not tell upper case from lower case in a keyword or a name. A
// keyword is a token in any case. Each keyword is a node keyword, which
// holds an anonymous node with the name of the keyword in lower case, such
// as "procedure". The token identifier is the word of the grammar. The
// names of the package Standard, such as Integer and True, are identifiers,
// and the highlight query finds them by their names in any case.
//
// A call is a name and a group in parentheses, with or without a space
// between them, because the usual style of Ada writes Put_Line ("x"). An
// index and a type conversion have the same form, so they are calls too. A
// selected name, as in Ada.Text_IO.Put_Line, is a name and a member for
// each part after a dot.
//
// A ' starts a character, as in 'a', or an attribute, as in X'First. The
// character is the longer token, so it wins when both match. A '( right
// after a name starts a qualified expression, as in Character'('a'). It has
// a higher precedence than the character '('.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of Ada 2022.
const KEYWORDS = [
  'abort', 'abs', 'abstract', 'accept', 'access', 'aliased', 'all', 'and',
  'array', 'at', 'begin', 'body', 'case', 'constant', 'declare', 'delay',
  'delta', 'digits', 'do', 'else', 'elsif', 'end', 'entry', 'exception',
  'exit', 'for', 'function', 'generic', 'goto', 'if', 'in', 'interface',
  'is', 'limited', 'loop', 'mod', 'new', 'not', 'null', 'of', 'or',
  'others', 'out', 'overriding', 'package', 'parallel', 'pragma',
  'private', 'procedure', 'protected', 'raise', 'range', 'record', 'rem',
  'renames', 'requeue', 'return', 'reverse', 'select', 'separate', 'some',
  'subtype', 'synchronized', 'tagged', 'task', 'terminate', 'then', 'type',
  'until', 'use', 'when', 'while', 'with', 'xor',
];

/**
 * Returns a keyword: a token that matches word in any case, as an
 * anonymous node with the name word.
 *
 * @param {string} word
 */
function kw(word) {
  let pattern = '';
  for (const c of word) {
    pattern += `[${c}${c.toUpperCase()}]`;
  }
  return alias(new RegExp(pattern), word);
}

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
  name: 'ada',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis with no opening one is not an error at the top of the
    // text.
    compilation: $ => repeat(choice($._item, ',', ')')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.member,
      $.call,
      $.qualified,
      $.attribute,
      $.label,
      $.string,
      $.character,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as an aggregate or the literals of an
    // enumeration.
    list: $ => seq('(', elements($), ')'),

    // An array aggregate of Ada 2022, as in [1, 2, 3].
    array: $ => seq('[', elements($), ']'),

    element: $ => repeat1($._item),

    // The part after a dot in a selected name, as in Ada.Text_IO, P.all or
    // Standard."+".
    member: $ => seq('.', choice(
      $.identifier,
      $.call,
      $.qualified,
      alias($._all, $.keyword),
      $.string,
      $.character,
    )),

    _all: _ => kw('all'),

    call: $ => prec(1, seq(
      field('name', $.identifier),
      '(',
      elements($),
      ')',
    )),

    // A qualified expression, as in Character'('a') or T'(1, 2).
    qualified: $ => seq(
      field('type', $.identifier),
      token.immediate(prec(1, '\'(')),
      elements($),
      ')',
    ),

    // An attribute, as in X'First or T'Class.
    attribute: _ => /'[A-Za-z][A-Za-z0-9_]*/,

    // The label of a statement, as in <<Again>>.
    label: $ => seq('<<', $.identifier, '>>'),

    // A string, with "" for a quote in it.
    string: _ => /"([^"\n]|"")*"/,

    // A character, as in 'a' or '''.
    character: _ => /'[^\n]'/,

    // A decimal number or a based number, as in 1_000.0, 1.0E-3 or 16#FF#.
    // A range, as in 1..10, has no dot of a number.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /[0-9][0-9_]*#[0-9a-fA-F_]+(\.[0-9a-fA-F_]+)?#([eE][+-]?[0-9][0-9_]*)?/,
    )),

    // The arrow is a node of its own in operator, so that a query can find
    // the name before it. @ is the target name of Ada 2022.
    operator: _ => choice(
      '=>',
      token(choice(
        '+', '-', '*', '/', '**', '&', '=', '/=', '<', '<=', '>', '>=',
        ':=', '..', '<>', '|', '@', '\'',
      )),
    ),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-zÀ-￿][A-Za-z0-9_À-￿]*/,

    comment: _ => /--[^\n]*/,
  },
});
