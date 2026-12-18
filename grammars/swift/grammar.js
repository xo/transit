/**
 * @file A small grammar of Swift
 * @license MIT
 */

// xo writes this grammar from The Swift Programming Language, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A file is a
// list of items: keywords, names, member accesses, calls, attributes,
// directives, key paths, literals, operators and groups in parentheses,
// brackets or braces. A line break is white space. The highlight query
// finds the parts of a declaration from the order of the items, such as the
// name after func or struct.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "func". The token identifier is the word of
// the grammar. The contextual keywords, such as get, set, mutating and
// some, are identifiers, because a program can use them as names. The
// highlight query finds them by their names. A < and a > are operators, so
// the grammar reads generics as a list of items.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. A closure is a group
// in braces.
//
// A string in double quotes or in three double quotes holds a node for each
// escape sequence and for each interpolation \(...), which holds the items
// of an expression. A raw string, such as #"..."#, ends at a " with the same
// count of # as at its start. A regular expression cannot count, so the
// token raw_string has one pattern for each count from 1 to 3, and it holds
// no nodes. A raw string with more # is not a raw string here.
//
// A directive is # and a name, such as #if, #endif or #available. A key
// path is \ and an optional type, such as \Person.name or \.count.
//
// The grammar needs no external scanner. A block comment can hold another
// block comment. A regular expression cannot count, so the token comment
// holds other block comments to a depth of 3. A comment that is deeper is
// not a comment here.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords of Swift that a program cannot use as names, but true,
// false and nil.
const KEYWORDS = [
  'Any', 'Self', 'as', 'associatedtype', 'await', 'break', 'case', 'catch',
  'class', 'continue', 'default', 'defer', 'deinit', 'do', 'else', 'enum',
  'extension', 'fallthrough', 'fileprivate', 'for', 'func', 'guard', 'if',
  'import', 'in', 'init', 'inout', 'internal', 'is', 'let', 'operator',
  'precedencegroup', 'private', 'protocol', 'public', 'repeat', 'rethrows',
  'return', 'self', 'static', 'struct', 'subscript', 'super', 'switch',
  'throw', 'throws', 'try', 'typealias', 'var', 'where', 'while',
];

const NAME = /[A-Za-z_À-￿][A-Za-z0-9_À-￿]*/;

// The escape sequences of a string.
const ESCAPE = choice(
  /\\[0\\tnr"']/,
  /\\u\{[0-9a-fA-F]{1,8}\}/,
);

/**
 * Returns the pattern of a raw string with n # around its quotes: the text
 * holds no " with n # after it.
 *
 * @param {number} n
 */
function rawString(n) {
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
  name: 'swift',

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
      $.identifier,
      $.member,
      $.call,
      $.attribute,
      $.directive,
      $.key_path,
      $.shorthand_argument,
      $.string,
      $.raw_string,
      $.number,
      $.true,
      $.false,
      $.nil,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a function or a
    // tuple.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array, a dictionary or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, a type body or a closure.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a name, a call, a keyword such as init or self,
    // or the index of a tuple. A dot with nothing before it starts an
    // implicit member, as in .red.
    member: $ => seq('.', choice($.identifier, $.call, $.keyword, $.number)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An attribute, as in @MainActor or @available. Its arguments are a
    // group after it.
    attribute: _ => token(seq('@', NAME)),

    // A compiler directive or a macro, as in #if, #endif, #available or
    // #selector.
    directive: _ => token(seq('#', NAME)),

    // A key path: \ and an optional type. The names after it are members.
    key_path: $ => prec.right(seq(
      '\\',
      optional($.identifier),
    )),

    // An argument of a closure with no names, as in $0.
    shorthand_argument: _ => /\$[0-9]+/,

    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('"'),
      ),
      seq(
        '"""',
        repeat(choice(
          // Up to two quotes can come in a string in three quotes.
          token.immediate(prec(1, /([^"\\]|"[^"\\]|""[^"\\])+/)),
          $.escape_sequence,
          // A \ at the end of a line joins the next line.
          token.immediate(prec(1, /\\\r?\n/)),
          $.interpolation,
        )),
        token.immediate('"""'),
      ),
    ),

    escape_sequence: _ => token.immediate(prec(1, ESCAPE)),

    // An interpolation \(...).
    interpolation: $ => seq(
      token.immediate(prec(1, '\\(')),
      elements($),
      ')',
    ),

    // A raw string with 1 to 3 #, in one line or in several lines.
    raw_string: _ => token(choice(
      ...[1, 2, 3].map(n => new RegExp(rawString(n))),
    )),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with
    // _ between digits, as in 1_000, 0xFF, 1.5e3 or 0x1p-2.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?/,
      /0x[0-9a-fA-F][0-9a-fA-F_]*(\.[0-9a-fA-F_]+)?([pP][+-]?[0-9_]+)?/,
      /0o[0-7][0-7_]*/,
      /0b[01][01_]*/,
    )),

    true: _ => 'true',

    false: _ => 'false',

    nil: _ => 'nil',

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '=', '+=', '-=', '*=', '/=', '%=', '==',
      '!=', '===', '!==', '<', '>', '<=', '>=', '&&', '||', '!', '~', '&',
      '|', '^', '<<', '>>', '&+', '&-', '&*', '&=', '|=', '^=', '<<=',
      '>>=', '...', '..<', '??', '?', '->',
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
