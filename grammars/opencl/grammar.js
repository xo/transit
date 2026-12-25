/**
 * @file A small grammar of OpenCL
 * @license MIT
 */

// xo writes this grammar from the OpenCL C specification and the
// documentation of C++ for OpenCL, both by Khronos, for the code blocks of
// Markdown (D145). It has the rules of the small grammars clite and cuda,
// with the forms of OpenCL, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, qualified names, member accesses, calls,
// literals, operators, preprocessor directives and groups in parentheses,
// brackets or braces. A group holds its items in nodes element, one for
// each part between two commas, so that an anchor of a query can find the
// first item of a part. The highlight query finds the parts of a
// declaration from the order of the items, such as the name after struct.
//
// The reserved words are one node keyword, and the names of the scalar
// types of C are one node primitive_type. The address spaces and the access
// qualifiers, such as __global and read_only, are keywords too. The other
// types, such as float4 and image2d_t, and the words true and false are
// identifiers. OpenCL has hundreds of names of types and functions, so the
// highlight query finds them with a few patterns.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group. The vector literal
// (float4)(1.0f) is two groups.
//
// The grammar reads the angle brackets of a template as operators, because
// a flat grammar cannot tell the < of a template from the operator "less
// than".
//
// A preprocessor directive is one token, such as #define or # if. The
// grammar does not read a directive to the end of its line. The items after
// it are the items of the text. The path after #include is a string or a
// system path in angle brackets, and the message after #error or #warning
// is one token.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  // The keywords of C.
  '_Alignas', '_Alignof', '_Atomic', '_Generic', '_Noreturn',
  '_Static_assert', 'alignas', 'alignof', 'break', 'case', 'const',
  'continue', 'default', 'do', 'else', 'enum', 'extern', 'for', 'goto', 'if',
  'inline', 'register', 'restrict', 'return', 'sizeof', 'static', 'struct',
  'switch', 'typedef', 'typeof', 'union', 'volatile', 'while',
  // The keywords of OpenCL C.
  '__attribute__', '__constant', '__generic', '__global', '__kernel',
  '__local', '__private', '__read_only', '__read_write', '__write_only',
  'constant', 'generic', 'global', 'kernel', 'local', 'pipe', 'private',
  'read_only', 'read_write', 'vec_step', 'write_only',
  // The keywords of C++ for OpenCL.
  '__addrspace_cast', 'addrspace_cast', 'class', 'concept', 'const_cast',
  'constexpr', 'decltype', 'delete', 'explicit', 'friend', 'mutable',
  'namespace', 'new', 'noexcept', 'operator', 'protected', 'public',
  'reinterpret_cast', 'requires', 'static_assert', 'static_cast', 'template',
  'typename', 'using', 'virtual',
];

const PRIMITIVE_TYPES = [
  'auto', 'bool', 'char', 'double', 'float', 'half', 'int', 'long', 'short',
  'signed', 'size_t', 'uchar', 'uint', 'ulong', 'unsigned', 'ushort', 'void',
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
  name: 'opencl',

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
      $.qualified_identifier,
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
      $.attribute,
    ),

    keyword: _ => choice(...KEYWORDS),

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    // A group in parentheses, such as the parameters of a function or the
    // components of a vector literal.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the size of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    // An attribute of C++, such as [[clang::opencl_unroll_hint]].
    attribute: $ => seq('[[', elements($), ']]'),

    element: $ => repeat1($._item),

    // A name with a scope, as in ns::f(). The name after :: can be missing
    // in a half-written text.
    qualified_identifier: $ => prec.right(1, seq(
      optional(field('scope', alias($.identifier, $.namespace_identifier))),
      '::',
      optional(field('name', choice(
        $.identifier,
        $.call,
        $.qualified_identifier,
      ))),
    )),

    // The name after . or ->, as in v.xyz, v.s0123, p->b and p->f(). The
    // type of a trailing return, as in -> int, is a member too.
    member: $ => seq(
      choice('.', '->'),
      choice($.identifier, $.call, $.keyword, $.primitive_type),
    ),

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
      alias(token(prec(1, /#[ \t]*include/)), $.preproc_directive),
      optional(field('path', choice($.string, $.system_lib_string))),
    )),

    system_lib_string: _ => /<[^>\n]*>/,

    // A directive with a message to the end of the line.
    preproc_message: $ => seq(
      alias(token(prec(1, /#[ \t]*(error|warning)/)), $.preproc_directive),
      optional($.message),
    ),

    message: _ => token.immediate(/[ \t]+[^\n]*/),

    // A string. The content has a precedence above the comment, so that //
    // in a string is not a comment.
    string: $ => seq(
      '"',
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
      '\'',
      repeat(choice(/[^'\\\n]/, /\\[^\n]/)),
      '\'',
    )),

    // A preprocessing number of the C standard. It holds an integer or a
    // floating-point number in any base, with its suffix, as in 1.0f, 2.0h
    // or 0x1.0p-3f.
    number: _ => /\.?[0-9]([0-9A-Za-z_.]|'[0-9A-Za-z_]|[eEpP][+-])*/,

    // The operator < holds an anonymous node "<", so that the highlight
    // query can find the argument of a template after it.
    operator: _ => choice('<', token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '>', '<=', '>=',
      '&&', '||', '!', '~', '&', '|', '^', '<<', '>>', '=', '+=', '-=', '*=',
      '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '?', '...', '##',
    ))),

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
