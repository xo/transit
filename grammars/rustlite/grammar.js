/**
 * @file A small grammar of Rust
 * @license MIT
 */

// xo writes this grammar from the Rust reference, for the code blocks of
// Markdown (D145). It lives next to the fixture grammar rust, and it copies
// no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each item and expression. A source file is a
// list of items: keywords, names, lifetimes, field accesses, calls, macro
// calls, attributes, literals, operators and groups in parentheses,
// brackets or braces. The highlight query finds the parts of an item from
// the order of the items, such as the name after fn or struct.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "fn". The token identifier is the word of
// the grammar. The primitive types, such as i32 and str, are identifiers,
// and the highlight query finds them by their names. A < and a > are
// operators, so the grammar reads generics as a list of items.
//
// A call is a name with ( right after it, with no space. A macro call is a
// name with ! right after it. A group holds its items in nodes element, one
// for each part between two commas, so that an anchor of a query can find
// the first item of a part.
//
// A character and a lifetime both start with '. The token char_literal is
// longer when the text is a character, such as 'a' or '\n', and the token
// that is longer wins. So 'a' is a character and 'a is a lifetime.
//
// The grammar needs no external scanner. A raw string, such as r#"..."#,
// ends at a " with the same count of # as at its start. A regular
// expression cannot count, so the token has one pattern for each count from
// 0 to 3. A raw string with more # is not a raw string here.
//
// A block comment can hold another block comment, as in /* a /* b */ c */.
// A regular expression cannot count either, so the token block_comment
// holds other block comments to a depth of 3. A comment that is deeper is
// not a comment here.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn',
  'else', 'enum', 'extern', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop',
  'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'static', 'struct',
  'super', 'trait', 'type', 'unsafe', 'use', 'where', 'while', 'yield',
];

// The escape sequences of a string and of a character.
const ESCAPE = choice(
  /\\[nrt\\0'"]/,
  /\\x[0-9a-fA-F]{2}/,
  /\\u\{[0-9a-fA-F_]{1,6}\}/,
);

// The suffixes of a number.
const SUFFIX = /(i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize|f32|f64)?/;

const DIGITS = /[0-9][0-9_]*/;

/**
 * Returns the pattern of a raw string with n # around its quotes: the text
 * holds no " with n # after it.
 *
 * @param {number} n
 */
function rawString(n) {
  if (n === 0) {
    return '"[^"]*"';
  }
  const hashes = n === 1 ? '' : `#{0,${n - 1}}`;
  // A " starts a run of " and of fewer than n #. The run ends at a
  // character that is not " or #.
  const run = `"(${hashes}")*${hashes}`;
  return `#{${n}}"([^"]|${run}[^"#])*(${run})?"#{${n}}`;
}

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
  name: 'rustlite',

  extras: $ => [
    /\s/,
    $.line_comment,
    $.block_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.self,
      $.identifier,
      $.field,
      $.call,
      $.macro,
      $.attribute,
      $.string,
      $.raw_string,
      $.char_literal,
      $.lifetime,
      $.number,
      $.true,
      $.false,
      $.operator,
      ';',
      ':',
      '::',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // self and Self.
    self: _ => choice('self', 'Self'),

    // A group in parentheses, such as the parameters of a function or a
    // tuple.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or the fields of a struct.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a field, a method call, the index of a tuple or
    // await.
    field: $ => seq('.', choice($.identifier, $.call, $.number, $.keyword)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A macro call, such as println!. Its arguments are a group after it.
    macro: $ => seq(
      field('name', $.identifier),
      token.immediate('!'),
    ),

    // An outer attribute #[...] or an inner attribute #![...].
    attribute: $ => seq(
      choice('#[', '#!['),
      elements($),
      ']',
    ),

    // A string or a byte string in double quotes. The content has a
    // precedence above the comment, so that // in a string is not a comment.
    string: $ => seq(
      token(seq(optional(/[bc]/), '"')),
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
        // A \ at the end of a line joins the next line.
        token.immediate(prec(1, /\\\r?\n/)),
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, ESCAPE)),

    // A raw string, a raw byte string or a raw C string, with 0 to 3 #.
    raw_string: _ => token(seq(
      /[bc]?r/,
      choice(...[0, 1, 2, 3].map(n => new RegExp(rawString(n)))),
    )),

    char_literal: _ => token(seq(
      optional('b'),
      '\'',
      choice(/[^'\\\n]/, ESCAPE),
      '\'',
    )),

    lifetime: _ => /'[A-Za-z_][A-Za-z0-9_]*/,

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with
    // _ between digits and a suffix of a type, as in 1_000u32 or 2.5e3f64.
    number: _ => token(choice(
      seq(DIGITS, SUFFIX),
      seq(DIGITS, '.', DIGITS, optional(/[eE][+-]?[0-9_]+/), SUFFIX),
      seq(DIGITS, /[eE][+-]?[0-9_]+/, SUFFIX),
      seq(/0x[0-9a-fA-F_]+/, SUFFIX),
      seq(/0o[0-7_]+/, SUFFIX),
      seq(/0b[01_]+/, SUFFIX),
    )),

    true: _ => 'true',

    false: _ => 'false',

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '^', '!', '&', '|', '&&', '||', '<<', '>>',
      '+=', '-=', '*=', '/=', '%=', '^=', '&=', '|=', '<<=', '>>=', '=',
      '==', '!=', '>', '<', '>=', '<=', '@', '..', '...', '..=',
      '->', '=>', '?', '#', '$', '~',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the
    // same text. A raw identifier, such as r#type, is an identifier.
    identifier: _ => /(r#)?[A-Za-z_À-￿][A-Za-z0-9_À-￿]*/,

    line_comment: _ => token(seq('//', /[^\n]*/)),

    // A block comment, which can hold other block comments.
    block_comment: _ => token(new RegExp(blockComment(3))),
  },
});
