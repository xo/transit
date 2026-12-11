/**
 * @file A small grammar of CQL, the query language of Apache Cassandra
 * @license MIT
 */

// xo writes this grammar from the CQL reference of Apache Cassandra 5.0
// (D155). It replaces the grammar of shotover/tree-sitter-cql, and it copies
// no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A statement is a list of items
// up to a semicolon: keywords, names, function calls, literals, operators
// and groups in parentheses, brackets or braces. The highlight query finds
// the parts of a statement from the order of the items, such as the name
// after TABLE or the type after the name of a column.
//
// A keyword is a token in any case. Each keyword is a node keyword, which
// holds an anonymous node with the name of the keyword in upper case, such
// as "SELECT". The token identifier is the word of the grammar, and each
// place of a statement takes each keyword, so a word of the list of
// keywords is always a keyword. The list holds the keywords of the
// statements and of the clauses, and not the names of the types and the
// functions, which are identifiers. The name after a dot is always an
// identifier.
//
// A function call is a name with ( right after it, with no space. So
// count(*) is a call, and the table and its columns in INSERT INTO t (a, b)
// are a name and a group.
//
// The grammar needs no external scanner. A comment is -- or // to the end
// of the line, or /* ... */. A string is in single quotes, with '' for a
// quote, or in $$. A name can be in double quotes. The variables of usql
// belong to the usql grammar, which hands this grammar a placeholder of the
// same length in place of each variable (D101).

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords of the statements and of the clauses of CQL.
const KEYWORDS = [
  'ADD', 'AGGREGATE', 'ALL', 'ALLOW', 'ALTER', 'AND', 'ANN', 'APPLY', 'AS',
  'ASC', 'AUTHORIZE', 'BATCH', 'BEGIN', 'BY', 'CALLED', 'CLUSTERING',
  'COLUMNFAMILY', 'COMPACT', 'CONTAINS', 'CREATE', 'CUSTOM', 'DATACENTERS',
  'DEFAULT', 'DELETE', 'DESC', 'DESCRIBE', 'DISTINCT', 'DROP', 'ENTRIES',
  'EXECUTE', 'EXISTS', 'FILTERING', 'FINALFUNC', 'FROM', 'FULL', 'FUNCTION',
  'FUNCTIONS', 'GRANT', 'GROUP', 'IF', 'IN', 'INDEX', 'INITCOND', 'INPUT',
  'INSERT', 'INTO', 'IS', 'JSON', 'KEY', 'KEYS', 'KEYSPACE', 'KEYSPACES',
  'LANGUAGE', 'LIKE', 'LIMIT', 'LOGGED', 'LOGIN', 'MASKED', 'MATERIALIZED',
  'MBEAN', 'MBEANS', 'MODIFY', 'NOLOGIN', 'NORECURSIVE', 'NOSUPERUSER',
  'NOT', 'OF', 'ON', 'OPTIONS', 'OR', 'ORDER', 'PARTITION', 'PASSWORD',
  'PER', 'PERMISSION', 'PERMISSIONS', 'PRIMARY', 'RENAME', 'REPLACE',
  'RETURNS', 'REVOKE', 'ROLE', 'ROLES', 'SELECT', 'SET', 'SFUNC', 'STATIC',
  'STYPE', 'SUPERUSER', 'TABLE', 'TABLES', 'TO', 'TRIGGER', 'TRUNCATE',
  'TTL', 'TYPE', 'UNLOGGED', 'UNMASK', 'UNSET', 'UPDATE', 'USE', 'USER',
  'USERS', 'USING', 'VALUES', 'VIEW', 'WHERE', 'WITH', 'WRITETIME',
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
  name: 'cql',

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
      ':',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the columns of a table or a tuple.
    list: $ => seq('(', elements($), ')'),

    // A list literal in brackets.
    array: $ => seq('[', elements($), ']'),

    // A set or a map literal in braces.
    object: $ => seq('{', elements($), '}'),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the name of a
    // column.
    element: $ => repeat1($._item),

    // The name after a dot, as in ks.t, or *.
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
    // exponent, a hexadecimal blob, a UUID or a duration, such as 1h30m or
    // P1DT2H, or NaN or Infinity.
    number: _ => choice(
      token(choice(
        /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
        /\.[0-9]+([eE][+-]?[0-9]+)?/,
        /0[xX][0-9a-fA-F]*/,
        prec(2, /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/),
        prec(1, /([0-9]+([yY]|[mM][oO]|[wW]|[dD]|[hH]|[mM]|[sS]|[mM][sS]|[uU][sS]|µ[sS]|[nN][sS]))+/),
        prec(1, /[pP][0-9]+[YMWDHSymwdhs][0-9YMWDHSTymwdhst]*/),
      )),
      kw('NAN'),
      kw('INFINITY'),
    ),

    // A string is in single quotes, with '' for a quote, or in $$.
    string: _ => token(choice(
      /'([^']|'')*'/,
      /\$\$([^$]|\$[^$])*\$\$/,
    )),

    // A bind marker: ? or a name after a colon.
    parameter: _ => token(choice('?', /:[A-Za-z_][A-Za-z0-9_]*/)),

    operator: _ => token(choice(
      '=', '!=', '<', '>', '<=', '>=', '+', '-', '*', '/', '%', '=>',
    )),

    _name: $ => choice(
      $.identifier,
      alias($._quoted_identifier, $.identifier),
    ),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text, and a keyword must win over an identifier.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A name in double quotes, with "" for a quote.
    _quoted_identifier: _ => /"([^"]|"")*"/,

    comment: _ => token(choice(
      seq('--', /[^\n]*/),
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
