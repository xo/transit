/**
 * @file A small grammar of GDScript, the language of Godot 4
 * @license MIT
 */

// xo writes this grammar from the GDScript reference of the Godot 4
// documentation, for the code blocks of Markdown (D145). It follows the
// small grammar pythonlite, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A script is a list of items:
// keywords, names, members, calls, annotations, node paths, literals,
// operators and groups in parentheses, brackets or braces. A line break and
// the indentation are white space, so the grammar reads no block, and a
// wrong indentation does not change the tree. The highlight query finds the
// parts of a statement from the order of the items, such as the name after
// func or class_name.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "func". The token identifier is the word of
// the grammar. true, false and null are nodes of their own. The words get,
// set and when are names, because they are keywords only in some places.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A node path starts with $, as in $Player/Sprite2D or $"../Door". A unique
// name starts with %, as in %Score. A % right after an item, as in i%n, is
// the operator, because its token has a higher precedence there. &"name" is
// a string name, and ^"a/b" is a node path in quotes.
//
// The grammar needs no external scanner. A string has a rule for each kind
// of quote. A raw string is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'assert', 'await', 'break', 'breakpoint', 'class',
  'class_name', 'const', 'continue', 'elif', 'else', 'enum', 'extends',
  'for', 'func', 'if', 'in', 'is', 'match', 'not', 'or', 'pass', 'return',
  'self', 'signal', 'static', 'super', 'var', 'while', 'yield',
];

// The kinds of quote, with the name of each rule.
const QUOTES = [
  ['double', '"'],
  ['single', '\''],
  ['triple_double', '"""'],
  ['triple_single', '\'\'\''],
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
 * backslash. Only a string in three quotes can hold a line break.
 *
 * @param {string} q
 */
function content(q) {
  const c = q[0];
  if (q.length === 1) {
    return new RegExp(`[^${c}\\\\\\n]+`);
  }
  // Up to two quotes can come in a string in three quotes.
  return new RegExp(`([^${c}\\\\]|${c}${c}?[^${c}\\\\])+`);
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
      )),
      token.immediate(q),
    ),
  };
}

module.exports = grammar({
  name: 'gdscript',

  extras: $ => [
    /\s/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    // A % right after an item, with no space, is the operator.
    _item: $ => prec.right(seq(
      choice(
        $.keyword,
        $.true,
        $.false,
        $.null,
        $.identifier,
        $.member,
        $.call,
        $.annotation,
        $.node_path,
        $.unique_name,
        $.string_name,
        $.string,
        $.number,
        $.operator,
        ':',
        ';',
        $.list,
        $.array,
        $.object,
      ),
      optional(alias($._modulo, $.operator)),
    )),

    _modulo: _ => token.immediate(prec(1, choice('%', '%='))),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of an annotation.
    list: $ => seq('(', elements($), ')'),

    // An array, a subscript or the type of an array, as in Array[int].
    array: $ => seq('[', elements($), ']'),

    // A dictionary or the names of an enum in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b or a.b().
    member: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An annotation, as in @onready or @export_range(0, 10). Its arguments
    // are a group after it.
    annotation: _ => /@[A-Za-z_][A-Za-z0-9_]*/,

    // A path of a node after $, as in $Player/Sprite2D, $%Score or
    // $"../Door".
    node_path: _ => token(choice(
      /\$\/?(%?[A-Za-z_À-￿][A-Za-z0-9_À-￿]*|\.\.?)(\/(%?[A-Za-z_À-￿][A-Za-z0-9_À-￿]*|\.\.))*/,
      /[$^]"([^"\\\n]|\\[^\n])*"/,
      /[$^]'([^'\\\n]|\\[^\n])*'/,
    )),

    // The unique name of a node, as in %Score or %"Score Label".
    unique_name: _ => token(choice(
      /%[A-Za-z_À-￿][A-Za-z0-9_À-￿]*(\/[A-Za-z_À-￿][A-Za-z0-9_À-￿]*)*/,
      /%"([^"\\\n]|\\[^\n])*"/,
      /%'([^'\\\n]|\\[^\n])*'/,
    )),

    // A StringName, as in &"idle".
    string_name: _ => token(choice(
      /&"([^"\\\n]|\\[^\n])*"/,
      /&'([^'\\\n]|\\[^\n])*'/,
    )),

    string: $ => choice(
      ...QUOTES.map(([name]) => $[`_string_${name}`]),
      alias($._raw_string, '"'),
    ),

    ...Object.assign({}, ...QUOTES.map(([name, q]) => stringRule(name, q))),

    // A raw string. A backslash keeps the character after it in the string.
    _raw_string: _ => token(seq('r', choice(
      /"([^"\\\n]|\\[^\n])*"/,
      /'([^'\\\n]|\\[^\n])*'/,
      /"""([^"\\]|\\[\s\S]|""?([^"\\]|\\[\s\S]))*"""/,
      /'''([^'\\]|\\[\s\S]|''?([^'\\]|\\[\s\S]))*'''/,
    ))),

    // An escape sequence. A backslash with another character is an error in
    // GDScript, but it reads as an escape sequence too.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{6}/,
      /\\[\s\S]/,
    ))),

    // An integer or a float, in base 10, 16 or 2, with _ between digits.
    // The .. of a pattern is not a part of a number.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[bB][01_]+/,
    )),

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    operator: _ => token(choice(
      '+', '-', '*', '**', '/', '%', '<<', '>>', '&', '|', '^', '~', '!',
      '&&', '||', '<', '>', '<=', '>=', '==', '!=', '->', '=', ':=', '+=',
      '-=', '*=', '**=', '/=', '%=', '&=', '|=', '^=', '>>=', '<<=', '..',
      '...',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_À-￿][A-Za-z0-9_À-￿]*/,

    comment: _ => /#[^\n]*/,
  },
});
