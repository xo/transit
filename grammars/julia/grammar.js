/**
 * @file A small grammar of Julia
 * @license MIT
 */

// xo writes this grammar from the manual of Julia, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each expression. A source is a list of items:
// keywords, names, fields, calls, macros, literals, operators and groups in
// parentheses, brackets or braces. A block is a keyword and the items up to
// end, so the grammar reads no block, and a missing end does not change the
// tree. The highlight query finds the parts of an expression from the order
// of the items, such as the name after function or the type after ::.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "function". The token identifier is the word
// of the grammar. true and false are nodes of their own. type is an
// identifier, because it is a keyword only after abstract and primitive.
//
// A call is a name with ( or .( right after it, with no space. A group holds
// its items in nodes element, one for each part between two commas, so that
// an anchor of a query can find the first item of a part.
//
// A : or a ' right after a name, a number, a call or a group, with no space,
// is a range or an adjoint, as in 1:n or A'. The grammar reads it as a
// postfix of the operand, so that the lexer prefers it to a symbol, such as
// :n, or a character, such as 'B'. A : at the start of an item is a symbol,
// as in :name.
//
// The grammar needs no external scanner. A string has a rule for each kind
// of quote, and a token for the content of each one. The content has a
// precedence above the comment, so that # in a string is not a comment. A
// string holds a node interpolation for each $name or $(...). A string with
// a prefix, such as r"..." or raw"...", is one token, because it has no
// interpolation. A block comment #= =# nests up to a depth of four.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'baremodule', 'begin', 'break', 'catch', 'const', 'continue',
  'do', 'else', 'elseif', 'end', 'export', 'finally', 'for', 'function',
  'global', 'if', 'import', 'in', 'isa', 'let', 'local', 'macro', 'module',
  'mutable', 'outer', 'primitive', 'public', 'quote', 'return', 'struct',
  'try', 'using', 'where', 'while',
];

// The characters of the operators of Unicode: ¬, ×, ÷, the arrows, the
// mathematical operators and the supplemental ones.
const UNICODE_OPERATORS = '\\u00AC\\u00D7\\u00F7\\u2190-\\u22FF\\u27C0-\\u27FF\\u2900-\\u2AFF';

// The first character of a name: a letter, _ or a character of Unicode that
// is not an operator.
const NAME_START = '[A-Za-z_\\u00A1-\\u00AB\\u00AD-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u218F\\u2300-\\u27BF\\u2800-\\u28FF\\u2B00-\\uFFFF]';

// A character of a name after the first. A name can end in !, as in push!.
const NAME_BODY = '[A-Za-z0-9_!\\u00A1-\\u00AB\\u00AD-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u218F\\u2300-\\u27BF\\u2800-\\u28FF\\u2B00-\\uFFFF]';

const NAME = `${NAME_START}${NAME_BODY}*`;

// The kinds of quote, with the name of each rule.
const QUOTES = [
  ['double', '"'],
  ['triple', '"""'],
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

/**
 * Returns the pattern of the content of a string between quotes q, with no
 * backslash and no $.
 *
 * @param {string} q
 */
function content(q) {
  if (q.length === 1) {
    return /[^"\\$]+/;
  }
  // Up to two quotes can come in a string in three quotes.
  return /([^"\\$]|""?[^"\\$])+/;
}

/**
 * Returns the pattern of a block comment that nests up to depth levels.
 *
 * @param {number} depth
 */
function blockComment(depth) {
  // A character of the comment that does not start #= and does not end =#.
  const unit = '[^#=]|#+[^#=]|=+[^#=]';
  let inner = '';
  for (let i = 0; i < depth; i++) {
    inner = `#=(${unit}${inner ? `|${inner}` : ''})*=+#`;
  }
  return new RegExp(inner);
}

module.exports = grammar({
  name: 'julia',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      seq($._operand, repeat($._postfix)),
      $.keyword,
      $.macro,
      $.operator,
      '=',
      '->',
      alias(token(prec(3, '::')), '::'),
      '<:',
      '>:',
      '...',
      ':',
      ';',
      '?',
      '$',
    ),

    _operand: $ => choice(
      $.identifier,
      $.field,
      $.call,
      $.string,
      $.prefixed_string,
      $.command_string,
      $.character,
      $.symbol,
      $.number,
      $.true,
      $.false,
      $.list,
      $.array,
      $.object,
    ),

    // A range : or an adjoint ' right after an operand.
    _postfix: $ => choice(
      alias(token.immediate(prec(2, ':')), ':'),
      alias(token.immediate(prec(2, '\'')), $.operator),
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call or a tuple.
    list: $ => seq('(', elements($), ')'),

    // An array, or an index in brackets.
    array: $ => seq('[', elements($), ']'),

    // The parameters of a type in braces, as in Vector{Int}.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b, or a dot alone.
    field: $ => prec.right(seq('.', optional(choice($.identifier, $.call)))),

    // A call, as in f(x), or a call that broadcasts, as in f.(x).
    call: $ => seq(
      field('name', $.identifier),
      choice(token.immediate('('), token.immediate('.(')),
      elements($),
      ')',
    ),

    // A macro: @ and a dotted name with no space, or @. alone.
    macro: _ => token(choice(
      new RegExp(`@${NAME}(\\.${NAME})*`),
      '@.',
    )),

    string: $ => choice(...QUOTES.map(([name]) => $[`_string_${name}`])),

    ...Object.assign({}, ...QUOTES.map(([name, q]) => ({
      [`_string_${name}`]: $ => seq(
        q,
        repeat(choice(
          token.immediate(prec(1, content(q))),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate(q),
      ),
    }))),

    // A string with a prefix, as in r"[a-z]+" or raw"text". A backslash
    // keeps the character after it.
    prefixed_string: _ => token(seq(
      new RegExp(NAME),
      choice(
        /"([^"\\\n]|\\[^\n])*"/,
        /"""([^"\\]|\\[\s\S]|""?([^"\\]|\\[\s\S]))*"""/,
      ),
    )),

    // A command, as in `ls -l`.
    command_string: _ => /`([^`\\]|\\[\s\S])*`/,

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[\\'"$abefnrtv\n]/,
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{1,2}/,
      /\\u[0-9a-fA-F]{1,4}/,
      /\\U[0-9a-fA-F]{1,8}/,
      /\\[^\n]/,
    ))),

    // $name or $(...) in a string.
    interpolation: $ => seq(
      token.immediate('$'),
      choice(
        alias(token.immediate(new RegExp(NAME)), $.identifier),
        seq(token.immediate('('), repeat(choice($._item, ',')), ')'),
      ),
    ),

    // A character, as in 'a', '\n' or '\u00e9'.
    character: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // A symbol, as in :name.
    symbol: _ => token(seq(':', new RegExp(NAME))),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with
    // _ between two digits.
    number: _ => token(choice(
      /[0-9](_?[0-9])*(\.([0-9](_?[0-9])*)?)?([eEf][+-]?[0-9]+)?/,
      /\.[0-9](_?[0-9])*([eEf][+-]?[0-9]+)?/,
      /0x(_?[0-9a-fA-F])+(\.[0-9a-fA-F]*)?(p[+-]?[0-9]+)?/,
      /0o(_?[0-7])+/,
      /0b(_?[01])+/,
    )),

    true: _ => 'true',

    false: _ => 'false',

    // An operator, or an operator that broadcasts, as in .+ or .=. A run of
    // the characters of operators is one operator, so x=-1 has the operator
    // =-.
    operator: _ => token(choice(
      new RegExp(`\\.?([+\\-*/\\\\^%&|<>=!~${UNICODE_OPERATORS}])+`),
      '..',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => new RegExp(NAME),

    // A comment is # to the end of the line, or #= =#.
    comment: _ => token(choice(
      /#([^=\n][^\n]*)?/,
      blockComment(4),
    )),
  },
});
