/**
 * @file A small grammar of Fennel
 * @license MIT
 */

// xo writes this grammar from the reference and the tutorial of Fennel 1.5,
// for the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// the forms of the reader: lists, sequences, tables, symbols, strings,
// numbers and the reader macros. It does not read the form of a special form
// or of a macro, such as fn or let.
//
// The grammar reads each special form and each macro of the language, such as
// fn or icollect, as a node special_form. It holds an anonymous node with the
// name of the form, so that a pattern of a query such as (special_form "fn")
// finds one form, and the name after it. A longer symbol, such as fnord, stays
// a symbol, because the longest token wins.
//
// A symbol with parts, as in string.format or file:read, is a node
// multi_symbol. It holds the first symbol, and a node field or method for each
// part after it. A string with a colon, as in :name, is a node keyword.
//
// The grammar needs no external scanner. A string holds a node
// escape_sequence for each escape.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters that end a symbol, a keyword or a number.
const DELIMITERS = '\\s()\\[\\]{}"\'`,;';

// The first character of a symbol, which is no digit.
const SYMBOL_HEAD = `[^${DELIMITERS}.:#0-9]`;

// A character of a symbol after the first. A dot and a colon start the next
// part of a symbol. A symbol can hold a #, as in x#.
const SYMBOL_BODY = `[^${DELIMITERS}.:]`;

// The special forms and the macros that the highlight query colors as
// keywords.
const SPECIAL_FORMS = [
  '-?>', '-?>>', '->', '->>', 'accumulate', 'and', 'assert-compile',
  'assert-repl', 'band', 'bnot', 'bor', 'bxor', 'case', 'case-try',
  'collect', 'comment', 'do', 'doto', 'each', 'eval-compiler',
  'faccumulate', 'fcollect', 'fn', 'for', 'global', 'hashfn', 'icollect',
  'if', 'import-macros', 'include', 'lambda', 'length', 'let', 'local',
  'lshift', 'lua', 'macro', 'macrodebug', 'macros', 'match', 'match-try',
  'not', 'or', 'partial', 'pick-args', 'pick-values', 'quote',
  'require-macros', 'rshift', 'set', 'set-forcibly!', 'tail!', 'time',
  'tset', 'unless', 'unquote', 'values', 'var', 'when', 'while', 'with-open',
  'λ',
];

/**
 * Returns a rule for a reader macro: the token prefix and the form after it.
 *
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} prefix
 */
function macro($, prefix) {
  return seq(prefix, $._form);
}

module.exports = grammar({
  name: 'fennel',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    source: $ => repeat($._form),

    _form: $ => choice(
      $.special_form,
      $.operator,
      $.symbol,
      $.multi_symbol,
      $.keyword,
      $.number,
      $.string,
      $.nil,
      $.boolean,
      $.list,
      $.sequence,
      $.table,
      $.hash_function,
      $.quote,
      $.unquote,
    ),

    list: $ => seq('(', repeat($._form), ')'),

    // A table with no keys, a list of parameters or a list of bindings.
    sequence: $ => seq('[', repeat($._form), ']'),

    // A table with keys, as in {:a 1} or {: name}.
    table: $ => seq('{', repeat($._form), '}'),

    // A function literal, as in #(+ $1 $2) or #$.name.
    hash_function: $ => macro($, '#'),

    quote: $ => macro($, choice('`', '\'')),

    // A comma puts the value of the form in the quoted form.
    unquote: $ => macro($, ','),

    special_form: _ => choice(...SPECIAL_FORMS),

    // An operator with a dot or a colon in its name. The operator . reads a
    // field, and .. joins two strings. A colon alone calls a method, or it is
    // the key of {: name}. The rest of the parameters come after & or in ....
    operator: _ => choice('.', '..', '...', '?.', ':', '$...'),

    nil: _ => 'nil',

    boolean: _ => choice('true', 'false'),

    // A number in base 10 or 16, with _ between digits. .inf and .nan are
    // numbers too.
    number: _ => token(prec(1, choice(
      /[+-]?[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9_]+)?/,
      /[+-]?\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?/,
      /[+-]?0[xX][0-9a-fA-F_]+(\.[0-9a-fA-F_]*)?([pP][+-]?[0-9]+)?/,
      /[+-]?\.(inf|nan)/,
    ))),

    // A string with no quotes, as in :name.
    keyword: _ => token(new RegExp(`:[^${DELIMITERS}]+`)),

    // A symbol with parts, as in string.format, self.items.count or
    // file:read.
    multi_symbol: $ => prec.right(seq(
      $.symbol,
      repeat1(choice($.field, $.method)),
    )),

    field: _ => token.immediate(prec(1, new RegExp(`\\.${SYMBOL_BODY}+`))),

    method: _ => token.immediate(prec(1, new RegExp(`:${SYMBOL_BODY}+`))),

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    // The escapes of Lua. A backslash before a newline keeps the newline.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{2}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[0-9]{1,3}/,
      /\\z\s*/,
      /\\[^0-9]/,
    ))),

    // A word such as nil or fn matches this rule too. The word is a string in
    // its own rule, and a string wins over a pattern of the same length.
    symbol: _ => token(seq(new RegExp(SYMBOL_HEAD), new RegExp(`${SYMBOL_BODY}*`))),

    // A comment is ; to the end of the line, or a #! line.
    comment: _ => token(choice(/;[^\n]*/, /#![^\n]*/)),
  },
});
