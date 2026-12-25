/**
 * @file A small grammar of SAS
 * @license MIT
 */

// xo writes this grammar from the documentation of the SAS language, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. A file
// is a list of statements, and each statement ends at a semicolon. The
// grammar does not read the form of each statement. A statement is a list
// of items: keywords, names, macro variables, macro calls, literals,
// operators and groups in parentheses, brackets or braces.
//
// SAS has no reserved words. So a word such as data or set is a keyword
// only at the start of a statement, or after then or else. In another place,
// as in data=work.a, it is a name. The words of an expression and of a
// condition, such as and, eq and then, are keywords in every place. A
// keyword is a token in any case. It is a node keyword, which holds an
// anonymous node with the name of the keyword.
//
// The macro language is a part of the statements. A macro variable is &
// and a name. The node macro is % and a name, such as %let or %report, and
// the highlight query finds the words of the macro language by their text.
//
// A comment is in /* and */, or it is a statement that starts with * or %*
// and ends at a semicolon. The statements of proc sql are nodes sql, one
// for each statement that starts with a verb of SQL, and the injection
// query gives them to the grammar sql. The lines after datalines are one
// node data_lines. The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The words that start a statement.
const STATEMENTS = [
  'abort', 'array', 'attrib', 'call', 'class', 'contrast', 'delete',
  'drop', 'end', 'endsas', 'estimate', 'exact', 'file', 'filename',
  'footnote', 'format', 'freq', 'goto', 'histogram', 'id', 'infile',
  'informat', 'input', 'keep', 'keylabel', 'label', 'leave', 'length',
  'libname', 'link', 'list', 'lsmeans', 'manova', 'means', 'merge',
  'missing', 'model', 'modify', 'ods', 'options', 'otherwise', 'output',
  'paired', 'plot', 'put', 'putlog', 'quit', 'random', 'remove', 'rename',
  'repeated', 'retain', 'return', 'run', 'select', 'set', 'stop', 'strata',
  'sum', 'table', 'tables', 'test', 'title', 'update', 'value', 'var',
  'weight', 'when', 'where', 'with',
];

// The words of an expression or a condition. They are keywords in every
// place.
const WORDS = [
  'and', 'by', 'do', 'else', 'eq', 'ge', 'gt', 'if', 'in', 'le', 'lt',
  'ne', 'not', 'notin', 'or', 'then', 'to', 'until', 'while',
];

// The verbs that start a statement of proc sql.
const SQL_VERBS = [
  'alter', 'connect', 'create', 'delete', 'describe', 'disconnect', 'drop',
  'execute', 'insert', 'reset', 'select', 'update', 'validate',
];

/**
 * Returns a regular expression that matches word in any case.
 *
 * @param {string} word
 */
function anyCase(word) {
  let pattern = '';
  for (const c of word) {
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    pattern += lower === upper ? c : `[${lower}${upper}]`;
  }
  return pattern;
}

/**
 * Returns a keyword: a token that matches word in any case, as an
 * anonymous node with the name word.
 *
 * @param {string} word
 */
function kw(word) {
  return alias(new RegExp(anyCase(word)), word);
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
  name: 'sas',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // Only the last statement can have no semicolon.
    source_file: $ => seq(
      repeat($._statement),
      optional(alias($._items, $.statement)),
    ),

    _statement: $ => choice(
      seq(optional(alias($._items, $.statement)), ';'),
      $.proc_step,
      $.data_step,
      $.proc_sql,
      $.datalines,
      $.statement_comment,
    ),

    _items: $ => seq(
      choice($._start, $._item),
      repeat(choice($._item, ',')),
    ),

    // The word that starts a statement.
    _start: $ => alias($._statement_keyword, $.keyword),

    _statement_keyword: _ => choice(...STATEMENTS.map(kw)),

    // The first statement of a step, such as proc means data=a or
    // data work.a.
    proc_step: $ => seq(
      alias($._proc, $.keyword),
      repeat(choice($._item, ',')),
      ';',
    ),

    _proc: _ => kw('proc'),

    data_step: $ => seq(
      alias($._data, $.keyword),
      repeat(choice($._item, ',')),
      ';',
    ),

    _data: _ => kw('data'),

    // The first statement of proc sql, and the statements after it that
    // start with a verb of SQL. The step ends at another statement, such as
    // quit.
    proc_sql: $ => prec.right(seq(
      alias($._proc, $.keyword),
      field('name', alias($._sql, $.identifier)),
      repeat(choice($._item, ',')),
      ';',
      repeat(choice(seq($.sql, ';'), $.statement_comment)),
    )),

    _sql: _ => kw('sql'),

    // A statement of SQL, up to its semicolon. A semicolon in quotes does
    // not end it.
    sql: _ => token(prec(1, seq(
      choice(...SQL_VERBS.map(w => new RegExp(anyCase(w)))),
      /[\s(*]/,
      repeat(choice(/[^;'"]/, /'[^']*'/, /"[^"]*"/)),
    ))),

    // The data lines of a data step. They end at the first semicolon. After
    // datalines4, they end at four semicolons.
    datalines: $ => choice(
      seq(
        alias($._datalines, $.keyword),
        ';',
        optional($.data_lines),
        ';',
      ),
      seq(
        alias($._datalines4, $.keyword),
        ';',
        optional(alias($._data_lines4, $.data_lines)),
        ';;;;',
      ),
    ),

    _datalines: _ => choice(kw('datalines'), kw('cards')),

    _datalines4: _ => choice(kw('datalines4'), kw('cards4')),

    data_lines: _ => token(prec(1, /[^;\s][^;]*/)),

    _data_lines4: _ => token(prec(1, /[^;\s]([^;]|;[^;]|;;[^;]|;;;[^;])*/)),

    // A comment that is a statement, as in * Read the data; or
    // %* Read the data;. The text can hold quotes.
    statement_comment: _ => token(prec(1, /%?\*[^;]*;/)),

    _item: $ => choice(
      alias($._word, $.keyword),
      $._branch,
      $.identifier,
      $.qualified_name,
      $.format,
      $.call,
      $.macro_variable,
      $.macro,
      $.macro_call,
      $.string,
      $.date,
      $.name_literal,
      $.number,
      $.operator,
      '.',
      ':',
      $.list,
      $.array,
      $.block,
      $._other,
    ),

    _word: _ => choice(
      ...WORDS.filter(w => w !== 'then' && w !== 'else').map(kw),
    ),

    // A statement can start after then and else, as in if a then output.
    _branch: $ => prec.right(seq(
      alias($._branch_word, $.keyword),
      optional($._start),
    )),

    _branch_word: _ => choice(kw('then'), kw('else')),

    // A group in parentheses, such as the options of a data set.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as the index of an array.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A name with a dot, as in work.sales or first.id.
    qualified_name: $ => seq(
      field('qualifier', $.identifier),
      token.immediate('.'),
      field('name', choice(
        alias($._immediate_name, $.identifier),
        alias($._immediate_macro_variable, $.macro_variable),
      )),
    ),

    _immediate_name: _ => token.immediate(prec(1, /[A-Za-z_][A-Za-z0-9_]*/)),

    _immediate_macro_variable: _ =>
      token.immediate(prec(1, /&+[A-Za-z_][A-Za-z0-9_]*\.?/)),

    // A format or an informat, such as date9., comma12.2 or $char10.. The
    // width and the decimals are parts of the name.
    format: $ => prec.right(choice(
      seq($.identifier, token.immediate('.')),
      seq($.identifier, alias(token.immediate(prec(1, /\.[0-9]+/)), '.')),
      /\$[A-Za-z_]*[0-9]*\.[0-9]*/,
      /\$[A-Za-z_][A-Za-z0-9_]*/,
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A macro variable, such as &name, &name. or &&name&i.
    macro_variable: _ => /&+[A-Za-z_][A-Za-z0-9_]*\.?/,

    // A word of the macro language, such as %let, or the name of a macro.
    // %macro and %mend are anonymous nodes in it.
    macro: _ => choice(
      kw('%macro'),
      kw('%mend'),
      /%[A-Za-z_][A-Za-z0-9_]*/,
    ),

    // A macro with arguments, such as %report(a, b=1). An argument can hold
    // a semicolon, as in %str(run;).
    macro_call: $ => seq(
      field('name', $.macro),
      token.immediate('('),
      optional($.element),
      repeat(seq(choice(',', ';'), optional($.element))),
      ')',
    ),

    // A string in single quotes is plain text. A string in double quotes
    // can hold macro variables. A quote in a string is two quotes.
    string: $ => choice(
      /'([^']|'')*'([xXbB])?/,
      seq(
        '"',
        repeat(choice(
          $._text,
          alias($._string_variable, $.macro_variable),
        )),
        token.immediate('"'),
        optional(alias(token.immediate(/[dD][tT]?|[tTnNxXbB]/), $.suffix)),
      ),
    ),

    _text: _ => token.immediate(prec(1, choice(/[^"&]+/, '&', '""'))),

    _string_variable: _ =>
      token.immediate(prec(2, /&+[A-Za-z_][A-Za-z0-9_]*\.?/)),

    // A date, a time or both, as in '01jan2024'd, '9:30't or
    // '01jan2024:9:30'dt.
    date: _ => /'[^'\n]*'([dD][tT]?|[tT])/,

    // A name in quotes, as in 'my name'n.
    name_literal: _ => /'([^'\n]|'')*'[nN]/,

    // A number, such as 10, 1.5e3 or 0FFx. A number with a dot can also be
    // a format, as in 8.2.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
      /[0-9][0-9a-fA-F]*[xX]/,
    )),

    operator: _ => token(choice(
      '=', '^=', '~=', '¬=', '<>', '><', '<', '>', '<=', '>=', '=<', '=>',
      '+', '-', '*', '/', '**', '||', '!!', '|', '&', '!', '^', '~', '¬',
      '?', '??', '@', '@@', '#', '$', '--',
      '-<', '<-', '<-<',
    )),

    // A character that is not a part of another item, such as the \ of a
    // path after %let.
    _other: _ => token(prec(-1, /[^\s;,]/)),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => token(prec(2, /\/\*[^*]*\*+([^/*][^*]*\*+)*\//)),
  },
});
