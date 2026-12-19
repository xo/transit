/**
 * @file A small grammar of MATLAB and Octave
 * @license MIT
 */

// xo writes this grammar from the documentation of the language of MATLAB
// and from the manual of GNU Octave, for the code blocks of Markdown
// (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, names, fields, calls, literals, operators and groups in
// parentheses, brackets or braces. A line break is white space, so a
// statement has no end. The highlight query finds the parts of a statement
// from the order of the items, such as the name after function.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "function". The token identifier is the word
// of the grammar. The list of keywords holds the keywords of Octave too,
// such as endfunction. true and false are nodes boolean.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. A ; in a group ends
// a row of a matrix, and it is an item of the element.
//
// A ' right after a name, a call, a field, a number, a group or another ',
// with no space, is the transpose operator, and the item and the operator
// are a node postfix. Any other ' starts a string, as in disp('x') or
// [a 'x']. The grammar needs no external scanner for this, because the
// token of the operator has a higher precedence than the token of a string,
// and it can come only after an item.
//
// A comment is % or # to the end of the line, or a block from %{ to %} or
// from #{ to #}. The text after ..., the mark that goes on to the next line,
// is a comment too. A string is in single quotes, with '' for a quote, or
// in double quotes, with "" or a backslash for a quote.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'arguments', 'break', 'case', 'catch', 'classdef', 'continue', 'do',
  'else', 'elseif', 'end', 'end_try_catch', 'end_unwind_protect',
  'endclassdef', 'endenumeration', 'endevents', 'endfor', 'endfunction',
  'endif', 'endmethods', 'endparfor', 'endproperties', 'endswitch',
  'endwhile', 'enumeration', 'events', 'for', 'function', 'global', 'if',
  'methods', 'otherwise', 'parfor', 'persistent', 'properties', 'return',
  'spmd', 'switch', 'try', 'unwind_protect', 'unwind_protect_cleanup',
  'until', 'while',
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
  name: 'matlab',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',', ';')),

    _item: $ => choice(
      $.keyword,
      $._operand,
      $.postfix,
      $.string,
      $.boolean,
      $.function_handle,
      $.operator,
    ),

    // An item that the transpose operator can come after.
    _operand: $ => choice(
      $.identifier,
      $.field,
      $.call,
      $.number,
      $.list,
      $.matrix,
      $.cell,
    ),

    keyword: _ => choice(...KEYWORDS),

    // An item and the transpose operator after it, as in x' or A.'.
    postfix: $ => seq(
      choice($._operand, $.postfix),
      $._transpose,
    ),

    _transpose: _ => alias(token.immediate(prec(1, choice('\'', '.\''))), '\''),

    // A group in parentheses, such as the arguments of a call or an index.
    list: $ => seq('(', elements($), ')'),

    // A matrix in brackets, or the outputs of a function.
    matrix: $ => seq('[', elements($), ']'),

    // A cell array in braces, or an index of a cell array.
    cell: $ => seq('{', elements($), '}'),

    element: $ => repeat1(choice($._item, ';')),

    // The name after a dot, as in s.a or s.f(), or a dynamic field, as in
    // s.(name).
    field: $ => seq('.', choice($.identifier, $.call, $.list)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A handle of a function, as in @sin, or an anonymous function, as in
    // @(x) x.^2.
    function_handle: $ => seq('@', choice($.identifier, $.list)),

    // A string in single quotes, with '' for a quote, or in double quotes,
    // with "" or \" for a quote.
    string: _ => token(choice(
      /'([^'\n]|'')*'/,
      /"([^"\\\n]|""|\\.)*"/,
    )),

    // An integer or a float, with an exponent, a hexadecimal or binary
    // integer, or an imaginary number, as in 2i.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?[ij]?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?[ij]?/,
      /0[xX][0-9a-fA-F]+/,
      /0[bB][01]+/,
    )),

    boolean: _ => choice('true', 'false'),

    operator: _ => token(choice(
      '+', '-', '*', '/', '\\', '^', '.*', './', '.\\', '.^', '==', '~=',
      '!=', '<', '>', '<=', '>=', '&', '|', '&&', '||', '~', '!', '=', ':',
      '++', '--', '+=', '-=', '*=', '/=',
    )),

    // A comment is % or # to the end of the line, a block from %{ to %} or
    // from #{ to #}, or the text after ....
    comment: _ => token(choice(
      /[%#][^\n]*/,
      /%\{[ \t]*\r?\n([^%]|%[^}])*%\}/,
      /#\{[ \t]*\r?\n([^#]|#[^}])*#\}/,
      /\.\.\.[^\n]*/,
    )),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,
  },
});
