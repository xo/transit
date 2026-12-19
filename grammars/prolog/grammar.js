/**
 * @file A small grammar of Prolog
 * @license MIT
 */

// xo writes this grammar from the syntax of ISO Prolog and the manual of
// SWI-Prolog, for the code blocks of Markdown (D145). It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the operators of Prolog by their priority. A text is a
// list of clauses, and a clause is a list of items up to an end, a . that
// white space follows. An item is an atom, a variable, a number, a string,
// an operator, a call or a group in parentheses, brackets or braces. A group
// holds its items in nodes element, one for each part between two commas.
// The last clause can have no end, because a code block of Markdown often
// holds a part of a text.
//
// An atom with ( right after it is the name of a call, as in foo(X). The
// highlight query finds the head of a clause as the first item of the
// clause.
//
// An operator is a run of the symbol characters of Prolog, such as :- or
// =.., or one of ! ; and |. A word that is an operator, such as is or mod,
// is an atom, and the highlight query colors it.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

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
  name: 'prolog',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    source_file: $ => seq(
      repeat($.clause),
      optional(alias($._last_clause, $.clause)),
    ),

    // A clause, a fact, a rule or a directive, with its end.
    clause: $ => seq($._body, $.end),

    // The last clause of a text, with no end.
    _last_clause: $ => $._body,

    _body: $ => repeat1($._clause_item),

    // In a clause, a comma is the operator "and", and | is the operator
    // "or".
    _clause_item: $ => choice($._item, ',', '|'),

    _item: $ => choice(
      $.atom,
      $.variable,
      $.number,
      $.string,
      $.operator,
      $.call,
      $.group,
      $.list,
      $.braces,
    ),

    // The end of a clause: a . that white space follows.
    end: _ => token(seq('.', /\s/)),

    // A group in parentheses.
    group: $ => seq('(', elements($), ')'),

    // A list, as in [a, b | T]. The | is an item of the last element.
    list: $ => seq('[', elements($), ']'),

    // A term in braces, as in {X} or the code of a DCG rule.
    braces: $ => seq('{', elements($), '}'),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element.
    element: $ => repeat1(choice($._item, '|')),

    call: $ => seq(
      field('name', $.atom),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A name in lower case, as in foo or fooBar, or a quoted atom, as in
    // 'Hello world'.
    atom: _ => token(choice(
      /[a-z][A-Za-z0-9_]*/,
      /'([^'\\]|''|\\[\s\S])*'/,
    )),

    // A name in upper case or with _ first, as in X, Rest or _.
    variable: _ => /[A-Z_][A-Za-z0-9_]*/,

    // An integer, a float, an integer in a radix, as in 0xFF or 16'FF, and
    // the code of a character, as in 0'a.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
      /0[oO][0-7]+/,
      /0[bB][01]+/,
      /[0-9]+'[0-9a-zA-Z]+/,
      /0'(\\[\s\S]|''|[^\\\n])/,
    )),

    // A string in double quotes or in backquotes.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\]+/)),
          token.immediate('""'),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      /`([^`\\]|``|\\[\s\S])*`/,
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]+\\?/,
      /\\[0-7]+\\?/,
      /\\[\s\S]/,
    ))),

    // A run of the symbol characters, such as :- or =.., the cut !, and ;.
    operator: _ => token(choice(
      /[+\-*/\\^<>=~:.?@#&$]+/,
      '!',
      ';',
    )),

    // A comment is % to the end of the line, or a block /* ... */.
    comment: _ => token(choice(
      /%[^\n]*/,
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
