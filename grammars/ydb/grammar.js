/**
 * @file A small grammar of YQL, the query language of YDB
 * @license MIT
 */

// xo writes this grammar from the YQL documentation of YDB (D155). It
// replaces the grammar of udovin/tree-sitter-yql, and it copies no grammar
// of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A statement is a list of items
// up to a semicolon: keywords, names, function calls, literals, operators
// and groups in parentheses, brackets or braces. The body of a lambda in
// braces holds statements, so a group in braces also takes a semicolon
// between two elements. The highlight query finds the parts of a statement
// from the order of the items, such as the name of a table after FROM or the
// type after AS in CAST.
//
// A keyword is a token in any case. Each keyword is a node keyword, which
// holds an anonymous node with the name of the keyword in upper case, such
// as "SELECT". The token identifier is the word of the grammar, and each
// place of a statement takes each keyword, so a word of the list of
// keywords is always a keyword. The list holds the keywords of the
// statements and of the clauses, and not the words that name a column
// often, such as key and value, or the names of the types and the functions,
// which are identifiers. The name after a dot is always an identifier.
//
// A function call is a name with ( right after it, with no space. So
// COUNT(*) and String::Length(s) are calls, and the columns in INSERT INTO t
// (a, b) are a group.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or /* ... */. A string is in single or double quotes, with a
// backslash before a quote, or in @@, with @@@@ for @@. A string or a
// number can have a suffix of its type, such as 'a'u or 1ul. A name can be
// in backticks. The variables of usql belong to the usql grammar, which
// hands this grammar a placeholder of the same length in place of each
// variable (D101).

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords of the statements and of the clauses of YQL.
const KEYWORDS = [
  'ACTION', 'ADD', 'ALL', 'ALTER', 'ANALYZE', 'AND', 'ANSI', 'ANY', 'AS',
  'ASC', 'ASSUME', 'ASYMMETRIC', 'ASYNC', 'AT', 'ATTACH', 'AUTOINCREMENT',
  'BACKUP', 'BATCH', 'BEGIN', 'BERNOULLI', 'BETWEEN', 'BITCAST', 'BY',
  'CASCADE', 'CASE', 'CAST', 'CHANGEFEED', 'CHECK', 'COLLECTION', 'COLUMN',
  'COLUMNS', 'COMMIT', 'COMPACT', 'CONSTRAINT', 'CONSUMER', 'COVER',
  'CREATE', 'CROSS', 'CUBE', 'CURRENT', 'CURRENT_DATE', 'CURRENT_TIME',
  'CURRENT_TIMESTAMP', 'DATABASE', 'DECLARE', 'DEFAULT', 'DEFINE', 'DELETE',
  'DESC', 'DESCRIBE', 'DETACH', 'DIRECTORY', 'DISABLE', 'DISCARD',
  'DISTINCT', 'DO', 'DROP', 'EACH', 'ELSE', 'EMPTY_ACTION', 'ENCRYPTED',
  'END', 'ERASE', 'ESCAPE', 'EVALUATE', 'EXCEPT', 'EXCLUDE', 'EXISTS',
  'EXPLAIN', 'EXPORT', 'EXTERNAL', 'FAMILY', 'FILTER', 'FLATTEN',
  'FOLLOWING', 'FOR', 'FROM', 'FULL', 'FUNCTION', 'GLOB', 'GLOBAL', 'GRANT',
  'GROUP', 'GROUPING', 'GROUPS', 'HAVING', 'HOP', 'IF', 'IGNORE', 'ILIKE',
  'IMPORT', 'IN', 'INDEX', 'INNER', 'INSERT', 'INTERSECT', 'INTO', 'IS',
  'ISNULL', 'JOIN', 'LEFT', 'LIKE', 'LIMIT', 'LOCAL', 'MATCH_RECOGNIZE',
  'MEASURES', 'NATURAL', 'NOT', 'NOTNULL', 'NULLS', 'OF', 'OFFSET', 'ON',
  'ONLY', 'OR', 'ORDER', 'OUTER', 'OVER', 'PARALLEL', 'PARTITION', 'PASSING',
  'PATTERN', 'PRAGMA', 'PRECEDING', 'PRESORT', 'PRIMARY', 'PROCESS',
  'RANGE', 'REDUCE', 'REGEXP', 'RENAME', 'REPEATABLE', 'REPLACE', 'RESET',
  'RESPECT', 'RESTORE', 'RETURN', 'RETURNING', 'REVOKE', 'RIGHT', 'RLIKE',
  'ROLLBACK', 'ROLLUP', 'ROW', 'ROWS', 'SAMPLE', 'SCHEMA', 'SELECT', 'SEMI',
  'SET', 'SETS', 'SHOW', 'SKIP', 'STREAM', 'SUBQUERY', 'SYMMETRIC', 'SYNC',
  'TABLE', 'TABLES', 'TABLESAMPLE', 'TABLESTORE', 'THEN', 'TIES', 'TO',
  'TOPIC', 'TRANSACTION', 'UNBOUNDED', 'UNION', 'UNIQUE', 'UPDATE', 'UPSERT',
  'USE', 'USING', 'VALUES', 'VIEW', 'WHEN', 'WHERE', 'WINDOW', 'WITH',
  'WITHOUT', 'XOR',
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
 * Returns the elements of a group, with a separator between two of them.
 * An element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} separator
 */
function elements($, separator) {
  return seq(optional($.element), repeat(seq(separator, optional($.element))));
}

module.exports = grammar({
  name: 'yql',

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
      '::',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the columns of a table or a tuple.
    list: $ => seq('(', elements($, ','), ')'),

    // A group in brackets, such as a list or a subscript.
    array: $ => seq('[', elements($, ','), ']'),

    // A group in braces, such as a dict or the body of a lambda, or a
    // struct in <| and |>.
    object: $ => choice(
      seq('{', elements($, choice(',', ';')), '}'),
      seq('<|', elements($, ','), '|>'),
    ),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the name of a
    // column.
    element: $ => repeat1($._item),

    // The name after a dot, as in t.a.
    member: $ => seq('.', choice($._name, $.call, '*')),

    call: $ => seq(
      field('name', $._name),
      token.immediate('('),
      elements($, ','),
      ')',
    ),

    boolean: _ => choice(kw('TRUE'), kw('FALSE')),

    null: _ => kw('NULL'),

    // A number is an integer, a decimal number or a number with an
    // exponent, or a hexadecimal, octal or binary integer, with a suffix of
    // its type such as u, ul or f.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?[a-zA-Z]*/,
      /\.[0-9]+([eE][+-]?[0-9]+)?[a-zA-Z]*/,
      /0[xX][0-9a-fA-F]+[a-zA-Z]*/,
      /0[oO][0-7]+[a-zA-Z]*/,
      /0[bB][01]+[a-zA-Z]*/,
    )),

    // A string is in single or double quotes, with a backslash before a
    // quote or another escaped character, or in @@, with @@@@ for @@. It can
    // have a suffix of its type, such as u, y, j or pt.
    string: _ => token(choice(
      /'([^'\\]|\\(.|\n))*'[a-zA-Z]*/,
      /"([^"\\]|\\(.|\n))*"[a-zA-Z]*/,
      /@@([^@]|@[^@]|@@@@)*@@[a-zA-Z]*/,
    )),

    // A named expression or a parameter is $ and a name.
    parameter: _ => /\$[A-Za-z_0-9][A-Za-z0-9_]*/,

    // :: is a token of its own, as in String::Length(s), so that the
    // highlight query can find the name of the module before it.
    operator: _ => token(choice(
      '=', '==', '!=', '<>', '<', '>', '<=', '>=', '+', '-', '*', '/', '%',
      '||', '|', '&', '^', '~', '<<', '>>', '|<<', '>>|', '??', '->',
    )),

    _name: $ => choice(
      $.identifier,
      alias($._quoted_identifier, $.identifier),
    ),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text, and a keyword must win over an identifier.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A name in backticks, such as a path, with a backslash before a
    // backtick.
    _quoted_identifier: _ => /`([^`\\]|\\(.|\n))*`/,

    comment: _ => token(choice(
      seq('--', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
