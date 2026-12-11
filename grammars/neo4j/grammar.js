/**
 * @file A small grammar of Cypher, the query language of Neo4j
 * @license MIT
 */

// xo writes this grammar from the Cypher Manual of Neo4j (D155). It
// replaces the grammar of taekwombo/tree-sitter-cypher, and it copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each clause. A statement is a list of items up
// to a semicolon: keywords, names, function calls, literals, operators and
// groups in parentheses, brackets or braces. A node pattern is a group in
// parentheses, a relationship pattern is a group in brackets, and a map is
// a group in braces. The highlight query finds the parts of a statement
// from the order of the items, such as the label after a colon or the key
// of a map.
//
// A keyword is a token in any case. Each keyword is a node keyword, which
// holds an anonymous node with the name of the keyword in upper case, such
// as "MATCH". A label is a token of its own. The token identifier is the word of the grammar, and each
// place of a statement takes each keyword, so a word of the list of
// keywords is always a keyword. The list holds the keywords of the clauses
// and of the expressions, and not the names of the functions, which are
// identifiers. The name after a dot is always an identifier.
//
// A function call is a name with ( right after it, with no space. So
// count(n) is a call, and the node pattern in MATCH (n) is a group.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */. A string is in single or double quotes, with a
// backslash before a quote. A name can be in backticks. The variables of
// usql belong to the usql grammar, which hands this grammar a placeholder of
// the same length in place of each variable (D101).

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of Cypher, and the words that start a clause or a
// command, such as USE and SHOW. The other words of the commands, such as
// USER and DATABASE, are identifiers, because a variable such as user is
// common.
const KEYWORDS = [
  'ADD', 'ALL', 'ALTER', 'AND', 'AS', 'ASC', 'ASCENDING', 'ASSERT', 'BY',
  'CALL', 'CASE', 'CONCURRENT', 'CONSTRAINT', 'CONTAINS', 'CREATE', 'CSV',
  'DELETE', 'DENY', 'DESC', 'DESCENDING', 'DETACH', 'DISTINCT', 'DO', 'DROP',
  'ELSE', 'END', 'ENDS', 'EXISTS', 'FIELDTERMINATOR', 'FILTER', 'FINISH',
  'FOR', 'FOREACH', 'FROM', 'GRANT', 'HEADERS', 'IF', 'IN', 'INDEX',
  'INSERT', 'IS', 'JOIN', 'LET', 'LIMIT', 'LOAD', 'MANDATORY', 'MATCH',
  'MERGE', 'NEXT', 'NOT', 'OF', 'OFFSET', 'ON', 'OPTIONAL', 'OR', 'ORDER',
  'REMOVE', 'REQUIRE', 'RETURN', 'REVOKE', 'ROWS', 'SCALAR', 'SCAN', 'SET',
  'SHOW', 'SKIP', 'START', 'STARTS', 'TERMINATE', 'THEN', 'TO',
  'TRANSACTIONS', 'UNION', 'UNIQUE', 'UNWIND', 'USE', 'USING', 'WHEN',
  'WHERE', 'WITH', 'XOR', 'YIELD',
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
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    pattern += lower === upper ? c : `[${lower}${upper}]`;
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
  name: 'cypher',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A statement ends at a semicolon or at the end of the input.
    source_file: $ => seq(
      optional($.statement),
      repeat(seq(';', optional($.statement))),
    ),

    statement: $ => repeat1(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $._name,
      $.member,
      $.call,
      $.string,
      $.number,
      $.boolean,
      $.null,
      $.parameter,
      $.operator,
      $.label,
      ':',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as a node pattern.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as a relationship pattern or a list.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a map or a subquery.
    object: $ => seq('{', elements($), '}'),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the key of a
    // map.
    element: $ => repeat1($._item),

    // The name after a dot, as in n.name or apoc.text.join().
    member: $ => seq('.', choice($._name, $.call, '*')),

    call: $ => seq(
      field('name', $._name),
      token.immediate('('),
      elements($),
      ')',
    ),

    boolean: _ => choice(kw('TRUE'), kw('FALSE')),

    null: _ => kw('NULL'),

    // A number is an integer, a decimal number or a number with an
    // exponent, with _ between digits, or a hexadecimal or an octal integer.
    // A decimal number has a digit after its dot, so that 1..3 is 1, .. and
    // 3.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[oO][0-7_]+/,
    )),

    // A string is in single or double quotes, with a backslash before a
    // quote or another escaped character.
    string: _ => token(choice(
      /'([^'\\]|\\(.|\n))*'/,
      /"([^"\\]|\\(.|\n))*"/,
    )),

    // A parameter is $ and a name or a number.
    parameter: _ => token(seq('$', choice(
      /[A-Za-z_0-9][A-Za-z0-9_]*/,
      /`([^`]|``)*`/,
    ))),

    // A label or the type of a relationship is a colon and a name with no
    // space between them, as in (n:Person) and [:KNOWS]. It is one token, so
    // that a label is never a keyword. A colon with a space after it, as in
    // the map {name: 'x'}, is a colon.
    label: _ => token(seq(':', choice(
      /[A-Za-z_][A-Za-z0-9_]*/,
      /`([^`]|``)*`/,
    ))),

    // The arrows of a pattern, such as -> and <--, are operators too.
    operator: _ => token(choice(
      '=', '<>', '!=', '<', '>', '<=', '>=', '+', '-', '*', '/', '%', '^',
      '=~', '+=', '..', '|', '&', '!', '::', '||',
      '->', '<-', '--', '-->', '<--', '<-->',
    )),

    _name: $ => choice(
      $.identifier,
      alias($._quoted_identifier, $.identifier),
    ),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text, and a keyword must win over an identifier.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A name in backticks, with `` for a backtick.
    _quoted_identifier: _ => /`([^`]|``)*`/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
