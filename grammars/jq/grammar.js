/**
 * @file A small grammar of jq
 * @license MIT
 */

// xo writes this grammar from the manual of jq 1.8, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each expression. A program is a list of items:
// keywords, names, variables, fields, literals, formats, operators, calls
// and groups in parentheses, brackets or braces. A line break is white
// space. A group holds its items in nodes element, one for each part
// between two commas or semicolons, so that an anchor of a query can find
// the key of an object or a parameter of a function.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "def". The token identifier is the word of
// the grammar. In jq, a name with no $ is always a function. The values
// true, false and null are identifiers, and the highlight query finds them
// and the functions of jq by their names.
//
// A field is one token, a dot and the name right after it, as in .name. A
// dot alone, or two dots, is a node path. So ."name" is a path and a
// string, and .[0] is a path and an array. A prefix of a module, as in
// lib::name, is a node module before the name.
//
// A string holds a node interpolation for each \(), and an interpolation
// holds items again.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'break', 'catch', 'def', 'elif', 'else', 'end', 'foreach',
  'if', 'import', 'include', 'label', 'or', 'reduce', 'then', 'try',
];

/**
 * Returns the elements of a group, with a comma or a semicolon between two
 * of them. An element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(
    optional($.element),
    repeat(seq(choice(',', ';'), optional($.element))),
  );
}

module.exports = grammar({
  name: 'jq',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a program, so a
    // closing parenthesis, bracket or brace with no opening one is not an
    // error at the top of the program.
    program: $ => repeat(choice($._item, ',', ';', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.module,
      $.identifier,
      $.call,
      $.variable,
      $.field,
      $.path,
      $.format,
      $.string,
      $.number,
      $.operator,
      ':',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, as in (.a + 1), or the parts of reduce.
    list: $ => seq('(', elements($), ')'),

    // An array, an index or a slice, as in .[2:4].
    array: $ => seq('[', elements($), ']'),

    // An object, or a pattern of an object after as.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A name with ( right after it, as in map(.a), or as in def f(g; $x).
    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // The prefix of a module, as in lib:: before a name.
    module: _ => /([A-Za-z_][A-Za-z0-9_]*::)+/,

    // A variable, as in $x, $ENV, $__loc__ or $lib::data.
    variable: _ => /\$([A-Za-z_][A-Za-z0-9_]*::)*[A-Za-z_][A-Za-z0-9_]*/,

    // A field of an object, as in .name. A keyword can be a field too.
    field: _ => /\.[A-Za-z_][A-Za-z0-9_]*/,

    // The input, or all the values in it.
    path: _ => choice('.', '..'),

    // A format, as in @base64 or @csv.
    format: _ => /@[A-Za-z0-9_]+/,

    // A string, which can span lines. The content has a precedence above
    // the comment, so that # in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
        $.interpolation,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\[^(]/,
    ))),

    interpolation: $ => seq(
      token.immediate(prec(1, '\\(')),
      elements($),
      ')',
    ),

    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
    )),

    operator: _ => token(choice(
      '|', '=', '|=', '+=', '-=', '*=', '/=', '%=', '//=', '==', '!=', '<',
      '<=', '>', '>=', '+', '-', '*', '/', '%', '//', '?', '?//',
    )),

    // The rule comes after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A comment is # to the end of the line. A backslash at the end of the
    // line continues the comment on the next line.
    comment: _ => /#([^\\\n]|\\\r\n|\\[^\r]|\\\r)*/,
  },
});
