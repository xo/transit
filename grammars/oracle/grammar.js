/**
 * @file A small grammar of the SQL and the PL/SQL of Oracle Database
 * @license MIT
 */

// xo writes this grammar from the SQL Language Reference and the PL/SQL
// Language Reference of Oracle Database 23ai (D124, D155). It replaces the
// larger grammar that xo wrote first, and it copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A statement is a list of items
// up to a semicolon: keywords, names, function calls, literals, operators
// and groups in parentheses, brackets or braces. The grammar reads PL/SQL with the
// same rules, so each statement of a block is a statement of its own, and
// BEGIN and END are keywords of the statements around them. The highlight
// query finds the parts of a statement from the order of the items, such as
// the name of a table after FROM or the type after the name of a column.
//
// A keyword is a token in any case. Each keyword is a node keyword, which
// holds an anonymous node with the name of the keyword in upper case, such
// as "SELECT". The token identifier is the word of the grammar, and each
// place of a statement takes each keyword, so a word of the list of
// keywords is always a keyword. The list holds the reserved words of SQL
// and of PL/SQL and the keywords of the clauses, but not the names of the
// types, such as NUMBER and VARCHAR2, which are identifiers. TYPE stays an
// identifier, because a column can have the name type (D125). The name
// after a dot is always an identifier.
//
// A function call is a name with ( right after it, with no space. So
// count(*) is a call, and the columns in INSERT INTO t (a, b) are a group.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or /* ... */, which is also a hint. A string is in single quotes,
// with '' for a quote, and it can have the prefix N. A string with the
// alternative quoting, such as q'[it's]', ends at the closing delimiter and
// a quote. Its delimiter is a bracket, a brace, a parenthesis, < or one of
// the characters !|#~^/\$%@*+-=;:,.?`". A / alone on its line ends a
// statement in SQL*Plus. The grammar reads it as an operator, so it starts
// the next statement or ends the statement before it. The variables of
// usql belong to the usql grammar, which hands this grammar a placeholder of
// the same length in place of each variable (D101).

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of SQL and of PL/SQL, and the keywords of the clauses
// and the statements.
const KEYWORDS = [
  'ACCESS', 'ADD', 'ALL', 'ALTER', 'ANALYZE', 'AND', 'ANY', 'APPLY', 'ARRAY',
  'AS', 'ASC', 'AUDIT', 'AUTHID', 'AUTONOMOUS_TRANSACTION', 'BEGIN',
  'BETWEEN', 'BODY', 'BULK', 'BY', 'CASCADE', 'CASE', 'CHECK', 'CLOSE',
  'CLUSTER', 'COLLECT', 'COLUMN', 'COMMENT', 'COMMIT', 'COMPRESS', 'CONNECT',
  'CONSTANT', 'CONSTRAINT', 'CONTINUE', 'CREATE', 'CROSS', 'CUBE',
  'CURRENT', 'CURSOR', 'DECLARE', 'DEFAULT', 'DEFINER', 'DELETE', 'DESC',
  'DETERMINISTIC', 'DISABLE', 'DISTINCT', 'DROP', 'EDITIONABLE', 'ELSE',
  'ELSIF', 'ENABLE', 'END', 'ESCAPE', 'EXCEPTION', 'EXCEPTION_INIT',
  'EXCLUSIVE', 'EXECUTE', 'EXISTS', 'EXIT', 'EXPLAIN', 'FETCH', 'FIRST',
  'FLASHBACK', 'FOR', 'FORALL', 'FOREIGN', 'FROM', 'FULL', 'FUNCTION',
  'GLOBAL', 'GOTO', 'GRANT', 'GROUP', 'GROUPING', 'HAVING', 'IDENTIFIED',
  'IF', 'IMMEDIATE', 'IN', 'INCREMENT', 'INDEX', 'INNER', 'INSERT',
  'INTERSECT', 'INTO', 'IS', 'JOIN', 'KEY', 'LATERAL', 'LEFT', 'LEVEL',
  'LIKE', 'LIMIT', 'LOCK', 'LOOP', 'MATCHED', 'MATERIALIZED', 'MERGE',
  'MINUS', 'MODE', 'MODIFY', 'NATURAL', 'NEXT', 'NOAUDIT', 'NOCOMPRESS',
  'NOCOPY', 'NOCYCLE', 'NOT', 'NOWAIT', 'NULLS', 'OF', 'OFFSET', 'ON',
  'ONLY', 'OPEN', 'OPTION', 'OR', 'ORDER', 'OTHERS', 'OUT', 'OUTER', 'OVER',
  'PACKAGE', 'PARTITION', 'PIPELINED', 'PIVOT', 'PLAN', 'PRAGMA',
  'PRESERVE', 'PRIMARY', 'PRIOR', 'PROCEDURE', 'PUBLIC', 'PURGE', 'RAISE',
  'RECORD', 'REFERENCES', 'RENAME', 'REPLACE', 'RESULT_CACHE', 'RETURN',
  'RETURNING', 'REVERSE', 'REVOKE', 'RIGHT', 'ROLLBACK', 'ROLLUP', 'ROW',
  'ROWID', 'ROWNUM', 'ROWS', 'SAVEPOINT', 'SELECT', 'SEQUENCE', 'SESSION',
  'SET', 'SETS', 'SHARE', 'SIBLINGS', 'START', 'SYNONYM', 'SYSDATE',
  'SYSTIMESTAMP', 'TABLE', 'TEMPORARY', 'THEN', 'TIES', 'TO', 'TRIGGER',
  'TRUNCATE', 'UID', 'UNION', 'UNIQUE', 'UNPIVOT', 'UPDATE', 'USER', 'USING',
  'VALUES', 'VIEW', 'WHEN', 'WHENEVER', 'WHERE', 'WHILE', 'WITH', 'WORK',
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

/**
 * Returns the pattern of a string with the alternative quoting, such as
 * q'[it's]', with the delimiters open and close.
 *
 * @param {string} open
 * @param {string} close
 */
function qString(open, close) {
  const o = open.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
  const c = close.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
  return new RegExp(`[nN]?[qQ]'${o}([^${c}]|(${c})+[^${c}'])*(${c})+'`);
}

module.exports = grammar({
  name: 'oracle',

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
      $.directive,
      $.operator,
      ':',
      '%',
      '@',
      '<<',
      '>>',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the columns of a table, the arguments
    // of a procedure or the (+) of an outer join.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, as in the JSON path of a column.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as the JSON constructor JSON {'a' : 1} or an
    // exclusion of a pattern of MATCH_RECOGNIZE.
    object: $ => seq('{', elements($), '}'),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the name of a
    // column.
    element: $ => repeat1($._item),

    // The name after a dot, as in s.t, or *.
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
    // exponent, with the suffix f or d of BINARY_FLOAT and BINARY_DOUBLE.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?[fFdD]?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?[fFdD]?/,
    )),

    // A string is in single quotes, with '' for a quote, with the prefix N
    // for the national character set, or a string with the alternative
    // quoting.
    string: _ => token(choice(
      /[nN]?'([^']|'')*'/,
      qString('[', ']'),
      qString('{', '}'),
      qString('(', ')'),
      qString('<', '>'),
      ...[...'!|#~^/\\$%@*+-=;:,.?`"'].map(c => qString(c, c)),
    )),

    // A directive of the conditional compilation of PL/SQL, such as $IF and
    // $END, or an inquiry directive, such as $$PLSQL_UNIT.
    directive: _ => /\$\$?[A-Za-z_][A-Za-z0-9_$#]*/,

    // A bind variable is a colon and a name or a number.
    parameter: _ => /:[A-Za-z0-9_][A-Za-z0-9_$#]*/,

    // The operators include ^, ? and $ of a pattern of MATCH_RECOGNIZE. %,
    // @, << and >> are tokens of their own, as in %TYPE, t@link and
    // <<label>>, so that the highlight query can find the name after them.
    operator: _ => token(choice(
      '=', '!=', '<>', '^=', '~=', '<', '>', '<=', '>=', '+', '-', '*', '/',
      '**', '||', ':=', '=>', '..', '|', '^', '?', '$',
    )),

    _name: $ => choice(
      $.identifier,
      alias($._quoted_identifier, $.identifier),
    ),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text, and a keyword must win over an identifier. A name holds letters,
    // digits, _, $ and #. A name that starts with _ is the placeholder of a
    // variable of usql (D101).
    identifier: _ => /[A-Za-z_][A-Za-z0-9_$#]*/,

    // A name in double quotes.
    _quoted_identifier: _ => /"[^"]*"/,

    comment: _ => token(choice(
      seq('--', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
