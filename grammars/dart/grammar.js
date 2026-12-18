/**
 * @file A small grammar of Dart
 * @license MIT
 */

// xo writes this grammar from the Dart language specification, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A program is a
// list of items: keywords, names, member accesses, calls, literals,
// operators, annotations and groups in parentheses, brackets or braces. A
// group holds its items in nodes element, one for each part between two
// commas. The angle brackets of a generic type, as in List<int>, are
// operators. The highlight query finds the parts of a declaration from the
// order of the items, such as the name after class.
//
// The reserved words are one node keyword. The built-in identifiers and
// the words that are keywords only in some places, such as async, get,
// late and required, are identifiers, because a program can use some of
// them as names. The highlight query finds them by their names. true,
// false and null are nodes of their own.
//
// A call is a name with ( right after it, with no space. A member access
// starts with ., ?., .. or ?.., so a cascade such as ..add(x) is a member
// access too. The arrow => is a token of its own, so that the highlight
// query can find a function before it.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */, and a comment /* ... */ can hold other such comments.
// A comment /// or /** ... */ is a documentation comment. A string in
// single or double quotes, or in three of them, holds the substitutions $x
// and ${...}. A raw string, such as r'\d+', is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'assert', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'default', 'do', 'else', 'enum', 'extends', 'final', 'finally', 'for',
  'if', 'in', 'is', 'new', 'rethrow', 'return', 'super', 'switch', 'this',
  'throw', 'try', 'var', 'void', 'while', 'with',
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
 * Returns a regular expression for a comment /* ... *\/ that holds other
 * such comments, up to depth levels deep. At the last level, /* is text.
 *
 * @param {number} depth
 * @returns {RegExp}
 */
function nestedComment(depth) {
  let comment = String.raw`/\*[^*]*\*+([^/*][^*]*\*+)*/`;
  for (let i = 0; i < depth; i++) {
    comment = String.raw`/\*([^*/]|\*+[^*/]|/+[^*/]|${comment})*\*+/`;
  }
  return new RegExp(comment);
}

/**
 * Returns the rule of a string between the quotes quote, which holds
 * fragments of text, escape sequences and substitutions. fragment is the
 * regular expression of a fragment of its text.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} quote
 * @param {RegExp} fragment
 */
function quoted($, quote, fragment) {
  return seq(
    quote,
    repeat(choice(
      token.immediate(prec(1, fragment)),
      $.escape_sequence,
      $.interpolation,
    )),
    token.immediate(quote),
  );
}

module.exports = grammar({
  name: 'dart',

  extras: $ => [
    /\s/,
    $.comment,
    $.documentation_comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    program: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.raw_string,
      $.symbol,
      $.number,
      $.boolean,
      $.null,
      $.operator,
      $.annotation,
      ';',
      ':',
      '=>',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as a list or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, a map or a set.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b, a?.b and a.b(), or a cascade, as in
    // ..add(x) and ?..add(x).
    member: $ => seq(
      choice('.', '?.', '..', '?..'),
      choice($.identifier, $.call),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An annotation, such as @override or @JsonKey.
    annotation: _ => /@[A-Za-z_$][A-Za-z0-9_$]*(\.[A-Za-z_$][A-Za-z0-9_$]*)*/,

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // A string in single or double quotes, or in three of them. A $ that
    // does not start a substitution is text.
    string: $ => choice(
      quoted($, '\'', /([^'\\$\n]|\$[^A-Za-z_{'\\\n])+/),
      quoted($, '"', /([^"\\$\n]|\$[^A-Za-z_{"\\\n])+/),
      quoted($, '\'\'\'', /([^'\\$]|\$[^A-Za-z_{'\\]|'{1,2}[^'])+/),
      quoted($, '"""', /([^"\\$]|\$[^A-Za-z_{"\\]|"{1,2}[^"])+/),
    ),

    // A raw string, which holds no escape sequence and no substitution.
    raw_string: _ => token(choice(
      /r'[^'\n]*'/,
      /r"[^"\n]*"/,
      /r'''([^']|'[^']|''[^'])*'''/,
      /r"""([^"]|"[^"]|""[^"])*"""/,
    )),

    // A substitution: $ with a name, or ${ with an expression and }.
    interpolation: $ => choice(
      seq(
        token.immediate(prec(1, '$')),
        alias(token.immediate(/[A-Za-z_][A-Za-z0-9_]*/), $.identifier),
      ),
      seq(token.immediate(prec(1, '${')), optional($.element), '}'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[^\n]/,
      /\\\n/,
    ))),

    // A symbol, such as #name or #a.b.
    symbol: _ => /#[A-Za-z_$][A-Za-z0-9_$]*(\.[A-Za-z_$][A-Za-z0-9_$]*)*/,

    // An integer or a floating-point number, in base 10 or 16, with _
    // between two digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
      /0[xX][0-9a-fA-F_]+/,
    )),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '/=', '~/=', '%=', '<<=', '>>=', '>>>=', '&=',
      '|=', '^=', '??=', '==', '!=', '<', '<=', '>', '>=', '<<', '>>',
      '>>>', '+', '-', '*', '/', '~/', '%', '++', '--', '!', '~', '&', '|',
      '^', '&&', '||', '??', '?', '...', '...?',
    )),

    // The rule comes after the rules that hold keywords, such as boolean
    // and null, because the token that comes first wins when two tokens
    // match the same text.
    identifier: _ => /[A-Za-z_$À-￿][A-Za-z0-9_$À-￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      nestedComment(3),
    )),

    // A documentation comment. It has a precedence above the comment, so
    // that /// and /** start a documentation comment.
    documentation_comment: _ => token(prec(1, choice(
      seq('///', /[^\n]*/),
      seq('/**', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    ))),
  },
});
