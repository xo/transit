/**
 * @file A small grammar of Hare
 * @license MIT
 */

// xo writes this grammar from the specification and the tutorial of Hare,
// for the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A source file
// is a list of items: keywords, basic types, names, modules, literals,
// operators, function calls and groups in parentheses, brackets or braces.
// A group holds its items in nodes element, one for each part between two
// commas. The highlight query finds the parts of a declaration from the
// order of the items, such as the name after fn.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "fn". The names of the basic types are one
// node primitive_type. The names of the built-in functions, such as len and
// append, are one node builtin.
//
// A module is the part of a name up to the last ::, as in os::exec:: of
// os::exec::cmd. The name after it is an item of its own.
//
// A function call is a name with ( right after it, with no space. fn is a
// keyword, so the parameters of a function with no name are a group.
//
// The grammar needs no external scanner. The only comment of Hare is // to
// the end of the line.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'as', 'break', 'case', 'const', 'continue', 'def', 'defer', 'else', 'enum',
  'export', 'fn', 'for', 'if', 'is', 'let', 'match', 'nullable', 'return',
  'static', 'struct', 'switch', 'type', 'union', 'use', 'yield',
];

const PRIMITIVE_TYPES = [
  'bool', 'done', 'f32', 'f64', 'i16', 'i32', 'i64', 'i8', 'int', 'never',
  'nomem', 'opaque', 'rune', 'str', 'u16', 'u32', 'u64', 'u8', 'uint',
  'uintptr', 'valist', 'void',
];

const BUILTINS = [
  'abort', 'align', 'alloc', 'append', 'assert', 'delete', 'free', 'insert',
  'len', 'offset', 'size', 'vaarg', 'vaend', 'vastart',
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

module.exports = grammar({
  name: 'hare',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.primitive_type,
      $.builtin,
      $.boolean,
      $.null,
      $.identifier,
      $.module,
      $.attribute,
      $.member,
      $.call,
      $.string,
      $.raw_string,
      $.rune,
      $.number,
      $.operator,
      ':',
      ';',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // size is a type and a built-in function. It is a node builtin, and the
    // highlight query finds the type.
    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    builtin: _ => choice(...BUILTINS),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // A group in parentheses, such as a tagged union or the condition of an
    // if.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the size of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or the value of a struct.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part of a name up to the last ::, as in fmt:: of fmt::println.
    module: _ => /([A-Za-z_][A-Za-z0-9_]*::)+/,

    // An attribute, as in @test. Its argument is a group after it, as in
    // @symbol("exit").
    attribute: _ => /@[a-z_]+/,

    // The part after a dot: a name, a call, or the number of a field of a
    // tuple, as in x.0.
    member: $ => seq('.', choice(
      $.identifier,
      $.call,
      alias(token.immediate(/[0-9]+/), $.number),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes. The content has a precedence above the
    // comment, so that // in a string is not a comment. fmt::printf and its
    // friends read {} in a string.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\{}]+/)),
        token.immediate(prec(1, /[{}]/)),
        $.escape_sequence,
        $.format_specifier,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\[^\n]/,
    ))),

    // A field of a format string, as in {}, {0:x} or {%}. {{ and }} are
    // braces.
    format_specifier: _ => token.immediate(prec(1, choice(
      /\{([0-9]+|%)?(:[^{}"\\\n]*)?\}/,
      /\{[0-9]*%[0-9]*\}/,
      '{{',
      '}}',
    ))),

    raw_string: _ => /`[^`]*`/,

    rune: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits and a suffix, such as 10u8, 4z or 1.5f32. A dot is
    // part of a number only before a digit, so that 0..10 is a range.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?([iu](8|16|32|64)?|z|f32|f64)?/,
      /0x[0-9a-fA-F_]+(\.[0-9a-fA-F_]+)?([pP][+-]?[0-9]+)?([iu](8|16|32|64)?|z|f32|f64)?/,
      /0o[0-7_]+([iu](8|16|32|64)?|z)?/,
      /0b[01_]+([iu](8|16|32|64)?|z)?/,
    )),

    // The highlight query finds the first operators by their anonymous
    // nodes.
    operator: _ => choice(
      '=', '=>', '!', '?', '|', '*', '_',
      token(choice(
        '+', '-', '/', '%', '&', '^', '~', '<<', '>>', '+=', '-=', '*=',
        '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '&&', '||', '^^', '&&=',
        '||=', '^^=', '==', '!=', '<', '>', '<=', '>=', '..', '...', '&..',
      )),
    ),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => /\/\/[^\n]*/,
  },
});
