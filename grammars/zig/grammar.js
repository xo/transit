/**
 * @file A small grammar of Zig
 * @license MIT
 */

// xo writes this grammar from the language reference of Zig, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each declaration and statement. A source file
// is a list of items: keywords, names, builtins, selectors, calls, literals,
// operators and groups in parentheses, brackets or braces. The highlight
// query finds the parts of a declaration from the order of the items, such
// as the name after fn.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "fn". The token identifier is the word of the
// grammar. The primitive types, such as u8 and bool, and the values true,
// false, null and undefined are identifiers, and the highlight query finds
// them by their names.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A label, as in blk: { or outer: while, is a name and a colon before a
// block or a keyword. The same items can be a field and its type, as in
// x: u32, so the parser tries both, and the label wins when both fit. A
// jump to a label, as in break :blk, is one token, because a colon touches
// the name only there.
//
// The grammar needs no external scanner. A line of a multiline string, \\
// to the end of the line, is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'addrspace', 'align', 'allowzero', 'and', 'anyframe', 'anytype', 'asm',
  'async', 'await', 'break', 'callconv', 'catch', 'comptime', 'const',
  'continue', 'defer', 'else', 'enum', 'errdefer', 'error', 'export',
  'extern', 'fn', 'for', 'if', 'inline', 'linksection', 'noalias',
  'noinline', 'nosuspend', 'opaque', 'or', 'orelse', 'packed', 'pub',
  'resume', 'return', 'struct', 'suspend', 'switch', 'test', 'threadlocal',
  'try', 'union', 'unreachable', 'usingnamespace', 'var', 'volatile',
  'while',
];

// The escape sequences of a string and of a character.
const ESCAPE = choice(
  /\\[nrt\\'"]/,
  /\\x[0-9a-fA-F]{2}/,
  /\\u\{[0-9a-fA-F]+\}/,
);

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
  name: 'zig',

  extras: $ => [
    /\s/,
    $.comment,
    $.doc_comment,
  ],

  word: $ => $.identifier,

  conflicts: $ => [
    [$._item, $.labeled],
  ],

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.builtin,
      $.selector,
      $.call,
      $.labeled,
      $.label,
      $.string,
      $.multiline_string,
      $.character,
      $.number,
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

    // A group in brackets, such as an index or the length of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, the fields of a struct or the
    // names of an error set.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A name and a colon before a block or a keyword, as in blk: {.
    labeled: $ => prec.dynamic(1, seq(
      field('label', alias($.identifier, $.label)),
      ':',
      choice($.block, $.keyword),
    )),

    // The label of a jump, as in break :blk.
    label: _ => /:[A-Za-z_][A-Za-z0-9_]*/,

    // The part after a dot: a name, a call, or an anonymous struct or list,
    // as in .{ .x = 1 }.
    selector: $ => seq('.', choice($.identifier, $.call, $.block)),

    call: $ => seq(
      field('name', choice($.identifier, $.builtin)),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A builtin function, as in @import, or a name in quotes, as in
    // @"while".
    builtin: _ => /@[A-Za-z_][A-Za-z0-9_]*/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, ESCAPE)),

    // One line of a multiline string, from \\ to the end of the line.
    multiline_string: _ => token(seq('\\\\', /[^\n]*/)),

    character: _ => token(seq('\'', choice(/[^'\\\n]+/, ESCAPE), '\'')),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between two digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /0x[0-9a-fA-F][0-9a-fA-F_]*(\.[0-9a-fA-F][0-9a-fA-F_]*)?([pP][+-]?[0-9][0-9_]*)?/,
      /0o[0-7][0-7_]*/,
      /0b[01][01_]*/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '&', '|', '^', '~', '!', '?', '<<', '>>',
      '+%', '-%', '*%', '+|', '-|', '*|', '<<|', '++', '**', '||',
      '=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=',
      '+%=', '-%=', '*%=', '+|=', '-|=', '*|=', '<<|=',
      '==', '!=', '<', '>', '<=', '>=', '=>', '..', '...', '.*', '.?',
    )),

    // A name, or a name in quotes, as in @"while".
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*|@"([^"\\\n]|\\.)*"/,

    // A comment, // to the end of the line. A comment that starts with ////
    // is not a doc comment.
    comment: _ => token(choice(
      seq('//', optional(seq(/[^\/!\n]/, /[^\n]*/))),
      seq('////', /[^\n]*/),
    )),

    // A doc comment, /// or //!.
    doc_comment: _ => token(choice(
      seq('///', optional(seq(/[^\/\n]/, /[^\n]*/))),
      seq('//!', /[^\n]*/),
    )),
  },
});
