/**
 * @file A small grammar of CUDA C++
 * @license MIT
 */

// xo writes this grammar from the CUDA C++ Programming Guide of NVIDIA and
// the C++ standard, for the code blocks of Markdown (D145). It has the rules
// of the small grammar cpplite, and it adds the forms of CUDA. It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, qualified names, member accesses, calls,
// kernel launches, literals, operators, attributes, preprocessor directives
// and groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas, so that an anchor of
// a query can find the first item of a part. The highlight query finds the
// parts of a declaration from the order of the items, such as the name after
// class.
//
// The reserved words are one node keyword, with the words of CUDA, such as
// __global__. The names of the basic types are one node primitive_type. The
// vector types, such as float4 and dim3, and the built-in variables, such as
// threadIdx, are identifiers. The literals true, false and nullptr, the
// word this and the words that are keywords only in some places, such as
// final and override, are identifiers. The highlight query finds them by
// their names.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group.
//
// The grammar reads the angle brackets of a template as operators, because
// a flat grammar cannot tell the < of a template from the operator "less
// than". So std::vector<int> is a qualified name, the operator <, the type
// int and the operator >. A lambda is a group in brackets, a group in
// parentheses and a block.
//
// A qualified name is a name, ::, and a name or a call, as in std::string
// or std::max(a, b). The scope before :: is a node namespace_identifier.
//
// A preprocessor directive is one token, such as #define or # if. The
// grammar does not read a directive to the end of its line. The items after
// it are the items of the text. The path after #include is a string or a
// system path in angle brackets, and the message after #error or #warning
// is one token.
//
// The grammar needs no external scanner. A number is a preprocessing
// number of the standard, so a suffix such as UL, f or _km and a digit
// separator ' are part of it. A raw string, such as R"(a\b)" or
// R"x(a)x", is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'alignas', 'alignof', 'and', 'and_eq', 'asm', 'bitand', 'bitor', 'break',
  'case', 'catch', 'class', 'co_await', 'co_return', 'co_yield', 'compl',
  'concept', 'const', 'const_cast', 'consteval', 'constexpr', 'constinit',
  'continue', 'decltype', 'default', 'delete', 'do', 'dynamic_cast', 'else',
  'enum', 'explicit', 'export', 'extern', 'for', 'friend', 'goto', 'if',
  'inline', 'mutable', 'namespace', 'new', 'noexcept', 'not', 'not_eq',
  'operator', 'or', 'or_eq', 'private', 'protected', 'public', 'register',
  'reinterpret_cast', 'requires', 'return', 'sizeof', 'static',
  'static_assert', 'static_cast', 'struct', 'switch', 'template',
  'thread_local', 'throw', 'try', 'typedef', 'typeid', 'typename', 'union',
  'using', 'virtual', 'volatile', 'while', 'xor', 'xor_eq', '__constant__',
  '__device__', '__forceinline__', '__global__', '__grid_constant__',
  '__host__', '__managed__', '__noinline__', '__nv_noinline__',
  '__restrict__', '__shared__',
];

const PRIMITIVE_TYPES = [
  'auto', 'bool', 'char', 'char8_t', 'char16_t', 'char32_t', 'double',
  'float', 'int', 'long', 'short', 'signed', 'unsigned', 'void', 'wchar_t',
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
  name: 'cuda',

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
      $.launch,
      $.string,
      $.raw_string,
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

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the capture of a lambda.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    // An attribute, such as [[nodiscard]] or [[gnu::always_inline]].
    attribute: $ => seq('[[', elements($), ']]'),

    element: $ => repeat1($._item),

    // A name with a scope, as in std::string, ::f() or a::b::c. The name
    // after :: can be missing, as in A::~A(), where ~ is an operator.
    qualified_identifier: $ => prec.right(1, seq(
      optional(field('scope', alias($.identifier, $.namespace_identifier))),
      '::',
      optional(field('name', choice(
        $.identifier,
        $.call,
        $.qualified_identifier,
      ))),
    )),

    // The name after ., ->, .* or ->*, as in a.b, p->b and p->f(). The type
    // of a trailing return, as in -> int or -> decltype(x), is a member
    // too.
    member: $ => seq(
      choice('.', '->', '.*', '->*'),
      choice($.identifier, $.call, $.keyword, $.primitive_type),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // The configuration of a kernel call, as in f<<<grid, block>>>(x). The
    // arguments after it are a group in parentheses. The token >>> is valid
    // only here, so vector<vector<vector<int>>> reads as operators.
    launch: $ => seq('<<<', elements($), '>>>'),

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

    // A string, with a prefix of its encoding and the suffix of a user
    // literal, as in "abc"s. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      choice('"', 'L"', 'u"', 'U"', 'u8"'),
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
      optional($.literal_suffix),
    ),

    literal_suffix: _ => token.immediate(/[A-Za-z_][A-Za-z0-9_]*/),

    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /x[0-9a-fA-F]*/,
      /u[0-9a-fA-F]{4}/,
      /U[0-9a-fA-F]{8}/,
      /[0-7]{1,3}/,
      /[^xuU0-7]/,
      /[uU]/,
    )))),

    // A raw string: an optional prefix, R", a delimiter, (, the content, ),
    // the delimiter and ". Without a scanner, the token cannot compare the
    // delimiter at the end with the delimiter at the start. So when the
    // delimiter is empty, the content cannot hold )", and when it is not
    // empty, the content cannot hold ) with the characters of a delimiter
    // and " after it.
    raw_string: _ => token(seq(
      optional(choice('L', 'u', 'U', 'u8')),
      choice(
        /R"\(([^)]|\)+[^)"])*\)+"/,
        /R"[^ ()\\"\t\n\r]+\(([^)]|(\)[^ ()\\"\t\n\r]*)*\)([ (\\\t\n\r"]|[^ ()\\"\t\n\r]+[ (\\\t\n\r]))*(\)[^ ()\\"\t\n\r]*)*\)[^ ()\\"\t\n\r]+"/,
      ),
      optional(/[A-Za-z_][A-Za-z0-9_]*/),
    )),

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

    // The operator < holds an anonymous node "<", so that the highlight
    // query can find the argument of a template after it.
    operator: _ => choice('<', token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '>', '<=', '>=',
      '<=>', '&&', '||', '!', '~', '&', '|', '^', '<<', '>>', '=', '+=',
      '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '?', '...',
      '##',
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
