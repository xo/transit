/**
 * @file A small grammar of Elixir
 * @license MIT
 */

// xo writes this grammar from the syntax reference of Elixir, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each expression. A source file is a list of
// items: keywords, names, modules, atoms, keys, module attributes, calls,
// literals, operators and groups in parentheses, brackets or braces. A line
// break is white space, so a block do ... end is a list of items like the
// others. The highlight query finds the parts of a definition from the
// order of the items, such as the name after def.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of a reserved word, such as "do". The token identifier is the word of
// the grammar. The words def, if, case and the like are macros in Elixir,
// so they are identifiers, and the highlight query finds them by their
// names. An operator is a node operator, which holds an anonymous node for
// each operator, such as "|>".
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. A key of a keyword
// list, as in do: or name:, is a token that ends with a colon.
//
// The grammar needs no external scanner. A string, a heredoc and a charlist
// hold a node interpolation for each #{}. The content has a precedence
// above the comment, so that # in a string is not a comment. A sigil, as in
// ~r/a+/i, is one token, and it ends at the first closing delimiter that no
// backslash escapes. A sigil in brackets can hold one level of brackets of
// the same kind, as in ~s(a (b)).

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'after', 'and', 'catch', 'do', 'else', 'end', 'fn', 'in', 'not', 'or',
  'rescue', 'when',
];

const OPERATORS = [
  '|>', '->', '<-', '=>', '\\\\', '::', '++', '--', '+++', '---', '<>',
  '..', '//', '==', '!=', '===', '!==', '=~', '<', '>', '<=', '>=', '&&',
  '||', '!', '+', '-', '*', '/', '**', '=', '|', '^', '^^^', '&&&', '|||',
  '<<<', '>>>', '~~~', '<<~', '~>>', '<~', '~>', '<~>', '<|>', '&', '%',
  '<<', '>>', '...',
];

// The kinds of quote, with the name of each rule.
const QUOTES = [
  ['double', '"'],
  ['single', '\''],
  ['heredoc_double', '"""'],
  ['heredoc_single', '\'\'\''],
];

// The delimiters of a sigil.
const DELIMITERS = [
  ['/', '/'], ['|', '|'], ['"', '"'], ['\'', '\''], ['(', ')'], ['[', ']'],
  ['{', '}'], ['<', '>'],
];

/**
 * Escapes the characters of a regular expression in s.
 *
 * @param {string} s
 */
function escape(s) {
  return s.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
}

/**
 * Returns the pattern of a sigil.
 */
function sigil() {
  const bodies = DELIMITERS.map(([open, close]) => {
    const o = escape(open);
    const c = escape(close);
    if (open === close) {
      return `${o}([^${c}\\\\]|\\\\[\\s\\S])*${c}`;
    }
    // A pair of brackets can hold one level of brackets of the same kind.
    const nested = `${o}[^${o}${c}]*${c}`;
    return `${o}([^${o}${c}\\\\]|\\\\[\\s\\S]|${nested})*${c}`;
  });
  bodies.push('"""([^"]|""?[^"])*"""', '\'\'\'([^\']|\'\'?[^\'])*\'\'\'');
  return new RegExp(`~([a-z]|[A-Z][A-Z0-9]*)(${bodies.join('|')})[a-zA-Z]*`);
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
 * Returns the pattern of the content of a string between quotes q, with no
 * backslash and no #.
 *
 * @param {string} q
 */
function content(q) {
  const c = q[0];
  const no = `${c}\\\\#`;
  if (q.length === 1) {
    return new RegExp(`[^${no}]+`);
  }
  // Up to two quotes can come in a heredoc.
  return new RegExp(`([^${no}]|${c}${c}?[^${no}])+`);
}

/**
 * Returns the rule of the strings in quotes q.
 *
 * @param {string} name
 * @param {string} q
 */
function stringRule(name, q) {
  return {
    [`_string_${name}`]: $ => seq(
      q,
      repeat(choice(
        token.immediate(prec(1, content(q))),
        $.escape_sequence,
        $._hash,
        $.interpolation,
      )),
      token.immediate(q),
    ),
  };
}

module.exports = grammar({
  name: 'elixir',

  extras: $ => [
    /\s/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.module,
      $.call,
      $.dot,
      $.atom,
      $.key,
      $.attribute,
      $.string,
      $.charlist,
      $.sigil,
      $.char,
      $.number,
      $.boolean,
      $.nil,
      $.operator,
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call.
    list: $ => seq('(', elements($), ')'),

    // A list in brackets.
    array: $ => seq('[', elements($), ']'),

    // A tuple in braces, or a map or a struct after %.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot, as in Enum.map(x), Foo.Bar, map.key or f.(x).
    dot: $ => prec.right(seq(
      '.',
      optional(choice($.identifier, $.call, $.module, $.list)),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An alias of a module, as in Enum or MyApp.
    module: _ => /[A-Z][A-Za-z0-9_]*/,

    // An atom, as in :ok or :"an atom".
    atom: _ => token(choice(
      /:[A-Za-z_][A-Za-z0-9_@]*[?!]?/,
      /:"([^"\\]|\\[\s\S])*"/,
    )),

    // The key of a keyword list, as in name: or do:.
    key: _ => /[A-Za-z_][A-Za-z0-9_]*[?!]?:/,

    // A module attribute, as in @doc or @spec.
    attribute: _ => /@[a-z_][A-Za-z0-9_]*/,

    string: $ => choice($._string_double, $._string_heredoc_double),

    charlist: $ => choice($._string_single, $._string_heredoc_single),

    ...Object.assign({}, ...QUOTES.map(([name, q]) => stringRule(name, q))),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{1,2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[^\n]/,
      /\\\n/,
    ))),

    // A # that does not start an interpolation is part of the string.
    _hash: _ => token.immediate(prec(1, '#')),

    // A #{} in a string, which holds the items of an expression.
    interpolation: $ => seq(
      token.immediate(prec(1, '#{')),
      repeat(choice($._item, ',')),
      '}',
    ),

    sigil: _ => token(sigil()),

    // A character, as in ?a or ?\n.
    char: _ => /\?(\\[^\n]|[^\s\\])/,

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?)?/,
      /0x[0-9a-fA-F][0-9a-fA-F_]*/,
      /0o[0-7][0-7_]*/,
      /0b[01][01_]*/,
    )),

    boolean: _ => choice('true', 'false'),

    nil: _ => 'nil',

    operator: _ => choice(...OPERATORS),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[a-z_][A-Za-z0-9_]*[?!]?/,

    comment: _ => /#[^\n]*/,
  },
});
