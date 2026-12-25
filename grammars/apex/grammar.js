/**
 * @file A small grammar of Apex, the language of Salesforce
 * @license MIT
 */

// xo writes this grammar from the Apex Developer Guide and the SOQL and SOSL
// Reference of Salesforce, for the code blocks of Markdown (D145). It
// follows the small grammar javalite, and it copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, annotations, member accesses, calls,
// literals, operators and groups in parentheses, brackets or braces. A
// group holds its items in nodes element, one for each part between two
// commas, so that an anchor of a query can find the first item of a part.
// The highlight query finds the parts of a declaration from the order of
// the items, such as the name after class.
//
// Apex does not tell upper case from lower case. A keyword is a token in
// any case. Each keyword is a node keyword, which holds an anonymous node
// with the name of the keyword in lower case, such as "class". get and set
// are names, because Set is a type too, and the highlight query finds them
// before a semicolon or a block. The names of the primitive types, such as
// Integer, are names too, and the highlight query finds them by their text.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group. A word after a dot is a name, not
// a keyword, as in Database.insert(rows), but class, this, super and new are
// keywords there.
//
// A query of SOQL or SOSL in brackets, as in [SELECT Id FROM Account], is a
// node query. The words of SOQL, such as where, are keywords only in a
// query. A bind variable is : and the items of Apex after it. No grammar of
// SOQL is in the repository, so the query is not an injection.
//
// The angle brackets of a generic type are operators, because a flat
// grammar cannot tell the < of a type from the operator "less than". The
// grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'break', 'catch', 'class', 'continue', 'delete', 'do', 'else',
  'enum', 'extends', 'final', 'finally', 'for', 'global', 'if',
  'implements', 'inherited', 'insert', 'instanceof', 'interface', 'merge',
  'new', 'on', 'override', 'private', 'protected', 'public', 'return',
  'sharing', 'static', 'super', 'switch', 'testmethod', 'this', 'throw',
  'transient', 'trigger', 'try', 'undelete', 'update', 'upsert', 'virtual',
  'void', 'webservice', 'when', 'while', 'with', 'without',
];

// The words of SOQL and SOSL, which are keywords only in a query. select
// and find start a query.
const QUERY_KEYWORDS = [
  'above', 'all', 'and', 'any', 'as', 'asc', 'at', 'below', 'by',
  'category', 'cube', 'custom', 'data', 'delegated', 'desc', 'else', 'end',
  'everything', 'excludes', 'fields', 'find', 'first', 'for', 'from',
  'group', 'having', 'in', 'includes', 'last', 'like', 'limit', 'not',
  'nulls', 'offset', 'or', 'order', 'reference', 'returning', 'rollup',
  'rows', 'scope', 'security_enforced', 'select', 'standard', 'system_mode',
  'then', 'tracking', 'typeof', 'update', 'user_mode', 'using', 'view',
  'viewstat', 'when', 'where', 'with',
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
  name: 'apex',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    program: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.boolean,
      $.null,
      $.identifier,
      $.annotation,
      $.member,
      $.call,
      $.string,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.query,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    boolean: _ => choice(kw('true'), kw('false')),

    null: _ => kw('null'),

    // A group in parentheses, such as the parameters of a method.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the size of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // An annotation, such as @AuraEnabled. Its arguments are the next
    // group.
    annotation: _ => /@[A-Za-z_][A-Za-z0-9_]*/,

    // The name after a dot, as in a.b, a.b(), a?.b and Account.class.
    member: $ => seq(choice('.', '?.'), choice(
      $.identifier,
      $.call,
      alias($._member_keyword, $.keyword),
    )),

    _member_keyword: _ => choice(kw('class'), kw('new'), kw('super'), kw('this')),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A query of SOQL or SOSL, as in
    // [SELECT Id FROM Account WHERE Name = :name].
    query: $ => seq(
      '[',
      alias($._query_start, $.keyword),
      repeat(choice($._query_item, ',')),
      ']',
    ),

    _query_start: _ => choice(kw('select'), kw('find')),

    _query_item: $ => choice(
      alias($._query_keyword, $.keyword),
      $.boolean,
      $.null,
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.date,
      $.number,
      $.operator,
      $.bind,
      alias($._query_list, $.list),
    ),

    _query_keyword: _ => choice(...QUERY_KEYWORDS.map(kw)),

    // A group in a query, such as a subquery or the values after IN.
    _query_list: $ => seq('(', repeat(choice($._query_item, ',')), ')'),

    // A bind variable, as in :name, :acc.Id or :(limitSize + 1). A date
    // literal with a count, as in LAST_N_DAYS:30, has the same form.
    bind: $ => prec.right(seq(
      ':',
      choice(
        $.identifier,
        $.call,
        $.list,
        $.number,
        $.string,
        alias($._bind_keyword, $.keyword),
      ),
      repeat(choice($.member, $.array)),
    )),

    _bind_keyword: _ => choice(kw('new'), kw('this')),

    // A date or a time in a query, as in 2024-01-31T10:00:00Z.
    date: _ => token(seq(
      /[0-9]{4}-[0-9]{2}-[0-9]{2}/,
      optional(seq(
        /[tT][0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?/,
        optional(choice(/[zZ]/, /[+-][0-9]{2}:[0-9]{2}/)),
      )),
    )),

    // A string in single quotes. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      '\'',
      repeat(choice(
        token.immediate(prec(1, /[^'\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('\''),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\[^\n]/,
    ))),

    // An integer, a long or a decimal, as in 10, 10L or 1.5d.
    number: _ => /([0-9]+(\.[0-9]+)?|\.[0-9]+)[lLdD]?/,

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '===', '!=', '!==', '<>',
      '<', '>', '<=', '>=', '&&', '||', '!', '~', '&', '|', '^', '<<', '>>',
      '>>>', '=', '+=', '-=', '*=', '/=', '&=', '|=', '^=', '<<=', '>>=',
      '>>>=', '?', '??', '=>',
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_$À-￿][A-Za-z0-9_$À-￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
