/**
 * @file A small grammar of Objective-C
 * @license MIT
 */

// xo writes this grammar from the C standard and the documentation of the
// Objective-C language of Apple, for the code blocks of Markdown (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A source file is
// a list of items: keywords, names, member accesses, calls, literals,
// operators, preprocessor directives and groups in parentheses, brackets or
// braces. A group holds its items in nodes element, one for each part
// between two commas. A message send, as in [obj setX:1 y:2], is a group in
// brackets, and a part of its selector is a name with : after it. The
// highlight query finds the parts of a declaration and of a message send
// from the order of the items, such as the name after @interface.
//
// The reserved words of C and the words of Objective-C that start with @,
// such as @interface and @end, are one node keyword. The names of the basic
// types of C are one node primitive_type. The predefined names, such as id,
// self, nil, YES and NO, are identifiers, and the highlight query finds them
// by their names. A literal of Objective-C starts with @: a string @"...", an
// array @[...], a dictionary @{...}, a boxed expression @(...) and a boxed
// number or name, as in @42 and @YES.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group.
//
// A preprocessor directive is one token, such as #define or #import. The
// grammar does not read a directive to the end of its line. The items after
// it are the items of the text. The path after #include or #import is a
// string or a system path in angle brackets.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  '_Alignas', '_Alignof', '_Atomic', '_Generic', '_Noreturn',
  '_Static_assert', '_Thread_local', 'alignas', 'alignof', 'auto', 'break',
  'case', 'const', 'constexpr', 'continue', 'default', 'do', 'else', 'enum',
  'extern', 'for', 'goto', 'if', 'inline', 'register', 'restrict', 'return',
  'sizeof', 'static', 'static_assert', 'struct', 'switch', 'thread_local',
  'typedef', 'typeof', 'typeof_unqual', 'union', 'volatile', 'while',
  '__attribute__', '__autoreleasing', '__block', '__bridge',
  '__bridge_retained', '__bridge_transfer', '__kindof', '__strong',
  '__typeof__', '__unsafe_unretained', '__weak',
];

// The words of Objective-C that start with @.
const AT_KEYWORDS = [
  '@autoreleasepool', '@available', '@catch', '@class',
  '@compatibility_alias', '@defs', '@dynamic', '@encode', '@end',
  '@finally', '@implementation', '@import', '@interface', '@optional',
  '@package', '@private', '@property', '@protected', '@protocol',
  '@public', '@required', '@selector', '@synchronized', '@synthesize',
  '@throw', '@try',
];

const PRIMITIVE_TYPES = [
  '_Bool', '_Complex', '_Imaginary', 'bool', 'char', 'double', 'float',
  'int', 'long', 'short', 'signed', 'unsigned', 'void',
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
  name: 'objc',

  extras: $ => [
    /\s/,
    $.comment,
    $.line_continuation,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    translation_unit: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.primitive_type,
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.char,
      $.number,
      $.operator,
      $.preproc_directive,
      $.preproc_include,
      $.boxed,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS, ...AT_KEYWORDS),

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    // A group in parentheses, such as the parameters of a function, or a
    // boxed expression, as in @(x + 1).
    list: $ => seq(choice('(', '@('), elements($), ')'),

    // A group in brackets, such as an index or a message send, or an array
    // literal, as in @[a, b].
    array: $ => seq(choice('[', '@['), elements($), ']'),

    // A group in braces, such as a block or an initializer, or a
    // dictionary literal, as in @{key: value}.
    block: $ => seq(choice('{', '@{'), elements($), '}'),

    element: $ => repeat1($._item),

    // The name after . or ->, as in a.b, p->b and p->f().
    member: $ => seq(choice('.', '->'), choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A boxed number or name, as in @42, @3.5 or @YES.
    boxed: $ => seq('@', choice($.number, $.identifier)),

    // A directive, such as #define, #if or # endif.
    preproc_directive: _ => /#[ \t]*[A-Za-z_]+/,

    // An include or an import, with its path. A macro can name the path, so
    // the path is optional.
    preproc_include: $ => prec.right(seq(
      alias(token(prec(1, /#[ \t]*(include|include_next|import)/)),
        $.preproc_directive),
      optional(field('path', choice($.string, $.system_lib_string))),
    )),

    system_lib_string: _ => /<[^>\n]*>/,

    // A string, with a prefix of its encoding, or a string of Objective-C,
    // as in @"text". The content has a precedence above the comment, so
    // that // in a string is not a comment.
    string: $ => seq(
      choice('"', 'L"', 'u"', 'U"', 'u8"', '@"'),
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /x[0-9a-fA-F]*/,
      /u[0-9a-fA-F]{4}/,
      /U[0-9a-fA-F]{8}/,
      /[0-7]{1,3}/,
      /[^xuU0-7]/,
      /[uU]/,
    )))),

    char: _ => token(seq(
      optional(choice('L', 'u', 'U', 'u8')),
      '\'',
      repeat(choice(/[^'\\\n]/, /\\[^\n]/)),
      '\'',
    )),

    // A preprocessing number of the standard. It holds an integer or a
    // floating-point number in any base, with its suffix and its digit
    // separators.
    number: _ => /\.?[0-9]([0-9A-Za-z_.]|'[0-9A-Za-z_]|[eEpP][+-])*/,

    // The operators of C. A ^ also starts a block, as in ^(int x) { ... }.
    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '<', '>', '<=', '>=',
      '&&', '||', '!', '~', '&', '|', '^', '<<', '>>', '=', '+=', '-=', '*=',
      '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '?', '...', '##',
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_$À-￿][A-Za-z0-9_$À-￿]*/,

    line_continuation: _ => /\\\r?\n/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
