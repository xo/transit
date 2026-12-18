/**
 * @file A small grammar of Kotlin
 * @license MIT
 */

// xo writes this grammar from the Kotlin language specification, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A file is a
// list of items: keywords, names, member accesses, calls, annotations,
// labels, literals, operators and groups in parentheses, brackets or
// braces. A line break is white space. The highlight query finds the parts
// of a declaration from the order of the items, such as the name after fun
// or class.
//
// Each hard keyword is a node keyword, which holds an anonymous node with
// the name of the keyword, such as "fun". The token identifier is the word
// of the grammar. The soft keywords and the modifiers, such as get, by,
// override and suspend, are identifiers, because a program can use them as
// names. The highlight query finds them by their names. A < and a > are
// operators, so the grammar reads generics as a list of items.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. A lambda is a group
// in braces.
//
// A label is a name and an @, as in outer@ for, and a reference to it is an
// @ and a name right after return, break, continue, this or super, as in
// return@forEach. An annotation is an @ and a name in any other place.
//
// A string in double quotes or in three double quotes holds a node for each
// escape sequence and for each template, $name or ${...}. A ${...} holds
// the items of an expression.
//
// The grammar needs no external scanner. A block comment can hold another
// block comment. A regular expression cannot count, so the token comment
// holds other block comments to a depth of 3. A comment that is deeper is
// not a comment here.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The hard keywords of Kotlin, but true, false and null, and the soft
// keywords import, catch and finally, which a program does not use as
// names.
const KEYWORDS = [
  'as', 'break', 'catch', 'class', 'continue', 'do', 'else', 'finally',
  'for', 'fun', 'if', 'import', 'in', 'interface', 'is', 'object', 'package',
  'return', 'super', 'this', 'throw', 'try', 'typealias', 'typeof', 'val',
  'var', 'when', 'while',
];

const NAME = /[A-Za-z_À-￿][A-Za-z0-9_À-￿]*/;

// The escape sequences of a string and of a character.
const ESCAPE = choice(
  /\\[tbnr'"\\$]/,
  /\\u[0-9a-fA-F]{4}/,
);

// The suffix of an integer.
const INT_SUFFIX = /([uU][lL]?|[lL])?/;

/**
 * Returns the pattern of a block comment that holds other block comments to
 * a depth of n. The text of a comment holds no start and no end of a
 * comment, except in the comments that it holds. A * before the end of the
 * comment is part of the comment.
 *
 * @param {number} n
 */
function blockComment(n) {
  const unit = '[^*/]|\\*+[^*/]|/+[^*/]';
  const nested = n === 0 ? '' : `|/*${blockComment(n - 1)}`;
  return `/\\*(${unit}${nested})*\\*+/`;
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
  name: 'kotlin',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => seq(
      optional($.shebang),
      repeat(choice($._item, ',')),
    ),

    // A #! line at the start of a script.
    shebang: _ => /#![^\n]*/,

    _item: $ => choice(
      $.keyword,
      seq($.keyword, $.label),
      $.identifier,
      $.label_definition,
      $.member,
      $.call,
      $.annotation,
      $.string,
      $.character,
      $.number,
      $.true,
      $.false,
      $.null,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, a class body or a lambda.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot or after ?.: a name, a call, or the * of an
    // import.
    member: $ => seq(choice('.', '?.'), choice($.identifier, $.call, '*')),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // The name of a label, as in outer@ for.
    label_definition: $ => seq(
      field('name', $.identifier),
      token.immediate('@'),
    ),

    // A reference to a label, as in return@forEach or this@Outer. It has a
    // precedence above the annotation, which matches the same text.
    label: _ => token.immediate(prec(1, seq('@', NAME))),

    // An annotation, as in @Deprecated, @file:JvmName or @a.b.C. Its
    // arguments are a group after it.
    annotation: _ => token(seq(
      '@',
      optional(/[a-z]+:/),
      NAME,
      repeat(seq('.', NAME)),
    )),

    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$\n]+/)),
          $._dollar,
          $.escape_sequence,
          $.template_variable,
          $.interpolation,
        )),
        token.immediate('"'),
      ),
      seq(
        '"""',
        repeat(choice(
          // Up to two quotes can come in a string in three quotes.
          token.immediate(prec(1, /([^"$]|"[^"$]|""[^"$])+/)),
          $._dollar,
          $.template_variable,
          $.interpolation,
        )),
        token.immediate(/"""+/),
      ),
    ),

    // A $ that starts no template is part of the string.
    _dollar: _ => token.immediate(prec(1, '$')),

    escape_sequence: _ => token.immediate(prec(1, ESCAPE)),

    // A template $name.
    template_variable: _ => token.immediate(prec(1, seq('$', NAME))),

    // A template ${...}.
    interpolation: $ => seq(
      token.immediate(prec(1, '${')),
      repeat(choice($._item, ',')),
      '}',
    ),

    character: _ => token(seq(
      '\'',
      choice(/[^'\\\n]/, ESCAPE),
      '\'',
    )),

    // An integer or a floating-point number, in base 10, 16 or 2, with _
    // between digits and a suffix, as in 1_000L, 0xFFu or 2.5e3f.
    number: _ => token(choice(
      seq(/[0-9][0-9_]*/, INT_SUFFIX),
      seq(/0[xX][0-9a-fA-F_]+/, INT_SUFFIX),
      seq(/0[bB][01_]+/, INT_SUFFIX),
      /[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?[fF]?/,
      /[0-9][0-9_]*([eE][+-]?[0-9_]+)?[fF]/,
      /[0-9][0-9_]*[eE][+-]?[0-9_]+/,
    )),

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '=', '+=', '-=', '*=', '/=', '%=', '++',
      '--', '&&', '||', '!', '==', '!=', '===', '!==', '<', '>', '<=',
      '>=', '?', '?:', '!!', '::', '..', '..<', '->', '&',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the
    // same text. A name in back quotes is an identifier.
    identifier: _ => token(choice(NAME, /`[^`\n]+`/)),

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      new RegExp(blockComment(3)),
    )),
  },
});
