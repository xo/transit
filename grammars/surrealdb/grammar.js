/**
 * @file A small grammar of SurrealQL, the query language of SurrealDB
 * @license MIT
 */

// xo writes this grammar from the SurrealQL documentation of SurrealDB
// (D155). It replaces the grammar of surrealdb/surrealql-tree-sitter, and it
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A statement is a list of items
// up to a semicolon: keywords, names, function calls, literals, operators
// and groups in parentheses, brackets or braces. A block in braces holds
// statements, so a group in braces also takes a semicolon between two
// elements. The highlight query finds the parts of a statement from the
// order of the items, such as the name of a table after FROM, the key of an
// object or the type in a cast such as <int>.
//
// A keyword is a token in any case. Each keyword is a node keyword, which
// holds an anonymous node with the name of the keyword in upper case, such
// as "SELECT". The token identifier is the word of the grammar, and each
// place of a statement takes each keyword, so a word of the list of
// keywords is always a keyword. The list holds the keywords of the
// statements, of the clauses and of the operators, and not the names of the
// types and the functions, which are identifiers.
//
// A function call is a name with ( right after it, with no space. So
// count() and string::len(s) are calls. The name after a dot or after ::
// is always an identifier. A record ID, such as person:tobie, is one token,
// so a colon with a space after it, as in the object {name: 'x'}, is a
// colon.
//
// The grammar needs no external scanner. A comment is --, // or # to the
// end of the line, or /* ... */. A string is in single or double quotes,
// with a backslash before a quote, and it can have a prefix such as r, d or
// u. The variables of usql belong to the usql grammar, which hands this
// grammar a placeholder of the same length in place of each variable
// (D101).

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords of the statements, of the clauses and of the operators of
// SurrealQL.
const KEYWORDS = [
  'ACCESS', 'AFTER', 'ALL', 'ALLINSIDE', 'ALTER', 'ANALYZE', 'ANALYZER',
  'AND', 'ANYINSIDE', 'AS', 'ASC', 'ASSERT', 'AT', 'BEFORE', 'BEGIN', 'BREAK',
  'BY', 'CANCEL', 'CHANGEFEED', 'CHANGES', 'COLLATE', 'COMMENT', 'COMMIT',
  'CONTAINS', 'CONTAINSALL', 'CONTAINSANY', 'CONTAINSNONE', 'CONTAINSNOT',
  'CONTENT', 'CONTINUE', 'CREATE', 'DATABASE', 'DB', 'DEFAULT', 'DEFINE',
  'DELETE', 'DESC', 'DIFF', 'DIMENSION', 'DROP', 'DUPLICATE', 'ELSE', 'END',
  'ENFORCED', 'EVENT', 'EXISTS', 'EXPLAIN', 'FETCH', 'FIELD', 'FIELDS',
  'FLEXIBLE', 'FOR', 'FROM', 'FULL', 'FUNCTION', 'GROUP', 'HNSW', 'IF',
  'IGNORE', 'IN', 'INDEX', 'INFO', 'INSERT', 'INSIDE', 'INTERSECTS', 'INTO',
  'IS', 'KILL', 'LET', 'LIMIT', 'LIVE', 'MATCHES', 'MERGE', 'MTREE',
  'NAMESPACE', 'NOINDEX', 'NONEINSIDE', 'NOT', 'NOTINSIDE', 'NS', 'OMIT',
  'ON', 'ONLY', 'OR', 'ORDER', 'OUTSIDE', 'OVERWRITE', 'PARALLEL', 'PARAM',
  'PATCH', 'PERMISSIONS', 'READONLY', 'REBUILD', 'RELATE', 'RELATION',
  'REMOVE', 'REPLACE', 'RETURN', 'SCHEMAFULL', 'SCHEMALESS', 'SEARCH',
  'SELECT', 'SET', 'SHOW', 'SINCE', 'SLEEP', 'SPLIT', 'START', 'TABLE',
  'TEMPFILES', 'THEN', 'THROW', 'TIMEOUT', 'TO', 'TRANSACTION', 'TYPE',
  'UNIQUE', 'UNSET', 'UPDATE', 'UPSERT', 'USE', 'VALUE', 'VALUES',
  'WHEN', 'WHERE', 'WITH',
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
  name: 'surrealql',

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
      $.path,
      $.call,
      $.record_id,
      $.string,
      $.number,
      $.boolean,
      $.null,
      $.parameter,
      $.operator,
      ':',
      '<',
      '>',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as a subquery.
    list: $ => seq('(', elements($, ','), ')'),

    // A group in brackets, such as an array.
    array: $ => seq('[', elements($, ','), ']'),

    // A group in braces, such as an object or a block.
    object: $ => seq('{', elements($, choice(',', ';')), '}'),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the key of an
    // object.
    element: $ => repeat1($._item),

    // The name after a dot, as in a.b, or an operator, as in a.* and a.?,
    // or an object, as in a.{ id, name } and a:b.{1..3}.
    member: $ => seq('.', choice($._name, $.call, $.operator, $.object)),

    // The name after ::, as in string::is::email($v) and fn::greet(). The
    // name after :: is always an identifier.
    path: $ => seq('::', choice($._name, $.call)),

    call: $ => seq(
      field('name', $._name),
      token.immediate('('),
      elements($, ','),
      ')',
    ),

    boolean: _ => choice(kw('TRUE'), kw('FALSE')),

    // NONE and NULL.
    null: _ => choice(kw('NONE'), kw('NULL')),

    // A record ID is the name of a table, a colon and the ID with no space
    // between them, as in person:tobie, person:100 or person:⟨a b⟩. An ID in
    // brackets or braces, as in temp:[1, 2], is the name, the colon and a
    // group.
    record_id: _ => token(seq(
      /[A-Za-z_][A-Za-z0-9_]*/,
      ':',
      choice(
        /[A-Za-z0-9_]+/,
        /⟨[^⟩]*⟩/,
        /`[^`]*`/,
      ),
    )),

    // A number is an integer, a decimal number or a number with an
    // exponent, with a suffix such as f or dec, or a duration such as 1h30m.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9]+)?([eE][+-]?[0-9]+)?([a-zA-Zµ]+[0-9]*)*/,
      /\.[0-9]+([eE][+-]?[0-9]+)?[a-zA-Z]*/,
    )),

    // A string is in single or double quotes, with a backslash before a
    // quote or another escaped character. A prefix gives its kind: r for a
    // record ID, d for a datetime, u for a UUID, s for a string, b for bytes,
    // f for a file and $ for a template, such as $"a {b}". The text in the
    // braces of a template is part of the string.
    string: _ => token(seq(
      optional(/[rdusbf$]/),
      choice(
        /'([^'\\]|\\(.|\n))*'/,
        /"([^"\\]|\\(.|\n))*"/,
      ),
    )),

    // A parameter is $ and a name. $ alone is the last element of an array,
    // as in tags[$].
    parameter: _ => /\$[A-Za-z_0-9]*/,

    // < and > are tokens of their own, as in the cast <int>, so that the
    // highlight query can find the type between them. The arrows of a graph,
    // such as -> and <->, are operators too.
    operator: _ => token(choice(
      '=', '==', '!=', '?=', '*=', '~', '!~', '?~', '*~', '<=', '>=', '+',
      '-', '*', '/', '%', '**', '+=', '-=', '+?=', '&&', '||', '??', '?:',
      '!', '?', '..', '...', '…', '|', '@', '@@', '->', '<-', '<->', '∋',
      '∌', '⊇', '⊃', '⊅', '∈', '∉', '⊆', '⊂', '⊄', '×', '÷', '∀', '∃',
    )),


    _name: $ => choice(
      $.identifier,
      alias($._quoted_identifier, $.identifier),
    ),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text, and a keyword must win over an identifier.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A name in backticks or in ⟨ and ⟩.
    _quoted_identifier: _ => token(choice(
      /`([^`\\]|\\(.|\n))*`/,
      /⟨[^⟩]*⟩/,
    )),

    comment: _ => token(choice(
      seq('--', /[^\n]*/),
      seq('//', /[^\n]*/),
      seq('#', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
