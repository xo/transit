/**
 * @file A small grammar of C, for the code blocks of Markdown
 * @license MIT
 */

// xo writes this grammar from the C standard, for the code blocks of
// Markdown (D145). It sits next to the fixture grammar c, which stays for
// the tests of phase 3, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, member accesses, calls, literals,
// operators, preprocessor directives and groups in parentheses, brackets or
// braces. A group holds its items in nodes element, one for each part
// between two commas, so that an anchor of a query can find the first item
// of a part. The highlight query finds the parts of a declaration from the
// order of the items, such as the name after struct.
//
// The reserved words are one node keyword, and the names of the basic types
// are one node primitive_type. The predefined names, such as true and NULL,
// are identifiers, and the highlight query finds them by their names.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group.
//
// A preprocessor directive is one token, such as #define or # if. The
// grammar does not read a directive to the end of its line. The items after
// it are the items of the text. The path after #include is a string or a
// system path in angle brackets, and the message after #error or #warning
// is one token.
//
// The grammar needs no external scanner. A number is a preprocessing
// number of the standard, so a suffix such as UL or f and a digit
// separator ' are part of it.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  '_Alignas', '_Alignof', '_Atomic', '_Generic', '_Noreturn',
  '_Static_assert', '_Thread_local', 'alignas', 'alignof', 'auto', 'break',
  'case', 'const', 'constexpr', 'continue', 'default', 'do', 'else', 'enum',
  'extern', 'for', 'goto', 'if', 'inline', 'register', 'restrict', 'return',
  'sizeof', 'static', 'static_assert', 'struct', 'switch', 'thread_local',
  'typedef', 'typeof', 'typeof_unqual', 'union', 'volatile', 'while',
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
  name: 'clite',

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
      $.preproc_define,
      $.preproc_include,
      $.preproc_message,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the size of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after . or ->, as in a.b, p->b and p->f().
    member: $ => seq(choice('.', '->'), choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A directive, such as #if, #undef or # endif.
    preproc_directive: _ => /#[ \t]*[A-Za-z_]+/,

    // The directive #define. It is a node of its own, so that the highlight
    // query can find the name of the macro after it.
    preproc_define: _ => token(prec(1, /#[ \t]*define/)),

    // An include, with its path. A macro can name the path, so the path is
    // optional.
    preproc_include: $ => prec.right(seq(
      alias(token(prec(1, /#[ \t]*(include|include_next|import|embed)/)),
        $.preproc_directive),
      optional(field('path', choice($.string, $.system_lib_string))),
    )),

    system_lib_string: _ => /<[^>\n]*>/,

    // A directive with a message to the end of the line.
    preproc_message: $ => seq(
      alias(token(prec(1, /#[ \t]*(error|warning)/)), $.preproc_directive),
      optional($.message),
    ),

    message: _ => token.immediate(/[ \t]+[^\n]*/),

    // A string, with a prefix of its encoding. The content has a
    // precedence above the comment, so that // in a string is not a
    // comment.
    string: $ => seq(
      choice('"', 'L"', 'u"', 'U"', 'u8"'),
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
