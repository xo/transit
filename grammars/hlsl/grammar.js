/**
 * @file A small grammar of HLSL
 * @license MIT
 */

// xo writes this grammar from the reference of HLSL by Microsoft and the
// documentation of the DirectX Shader Compiler, for the code blocks of
// Markdown (D145). It has the rules of the small grammar cpplite, with the
// forms of HLSL, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, qualified names, member accesses, calls,
// literals, operators, attributes, preprocessor directives and groups in
// parentheses, brackets or braces. A group holds its items in nodes
// element, one for each part between two commas, so that an anchor of a
// query can find the first item of a part. The highlight query finds the
// parts of a declaration from the order of the items, such as the name
// after struct.
//
// The reserved words are one node keyword. The names of the types, such as
// float4x4 and Texture2D, the semantics, such as SV_Position, the words
// true and false, and the words that are keywords only in some places, such
// as triangle and pass, are identifiers. The highlight query finds them by
// their names. HLSL has hundreds of names of types, and a few patterns of
// the query match them all.
//
// An attribute in single brackets, such as [numthreads(8, 8, 1)] or
// [unroll], has the form of an index. So it is a group in brackets, and the
// highlight query finds it by its name.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group.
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
  'asm', 'break', 'case', 'cbuffer', 'centroid', 'class', 'column_major',
  'const', 'continue', 'default', 'discard', 'do', 'else', 'enum', 'export',
  'extern', 'for', 'globallycoherent', 'groupshared', 'if', 'in', 'inline',
  'inout', 'interface', 'linear', 'namespace', 'nointerpolation',
  'noperspective', 'operator', 'out', 'precise', 'private', 'protected',
  'public', 'return', 'row_major', 'sample', 'sampler_state', 'shared',
  'sizeof', 'snorm', 'static', 'static_assert', 'struct', 'switch', 'tbuffer',
  'technique', 'technique10', 'technique11', 'template', 'typedef',
  'typename', 'uniform', 'unorm', 'unsigned', 'using', 'volatile', 'while',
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
  name: 'hlsl',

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

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or an attribute such as
    // [numthreads(8, 8, 1)].
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    // An attribute, such as [[vk::binding(0, 1)]].
    attribute: $ => seq('[[', elements($), ']]'),

    element: $ => repeat1($._item),

    // A name with a scope, as in Light::Sun, ::f() or a::b::c. The name
    // after :: can be missing in a half-written text.
    qualified_identifier: $ => prec.right(1, seq(
      optional(field('scope', alias($.identifier, $.namespace_identifier))),
      '::',
      optional(field('name', choice(
        $.identifier,
        $.call,
        $.qualified_identifier,
      ))),
    )),

    // The name after a dot, as in v.xyz and tex.Sample(s, uv). A pointer of
    // SPIR-V and an effect of an old version can hold ->.
    member: $ => seq(
      choice('.', '->'),
      choice($.identifier, $.call, $.keyword),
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
      alias(token(prec(1, /#[ \t]*include/)),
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

    // An integer or a floating-point number, with its suffix. The number
    // stops before a second dot, so 0.5.xxx is a number and a member.
    number: _ => token(choice(
      /0[xX][0-9a-fA-F]+[uUlL]*/,
      /0[bB][01]+[uUlL]*/,
      /[0-9]+[uUlL]*/,
      /([0-9]+\.[0-9]*|\.[0-9]+)([eE][+-]?[0-9]+)?[fFhHlL]?/,
      /[0-9]+([eE][+-]?[0-9]+)[fFhHlL]?/,
      /[0-9]+[fFhH]/,
      /1\.#(INF|IND|QNAN)[fF]?/,
    )),

    // The operator < holds an anonymous node "<", so that the highlight
    // query can find the argument of a template after it.
    operator: _ => choice('<', token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '>', '<=', '>=',
      '&&', '||', '!', '~', '&', '|', '^', '<<', '>>', '=', '+=',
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
