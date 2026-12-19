/**
 * @file A small grammar of GLSL
 * @license MIT
 */

// xo writes this grammar from the OpenGL Shading Language specification and
// the GLSL extensions of Vulkan, for the code blocks of Markdown (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A shader is a
// list of items: keywords, names, member accesses, calls, literals,
// operators, preprocessor directives and groups in parentheses, brackets or
// braces. A group holds its items in nodes element, one for each part
// between two commas, so that an anchor of a query can find the first item
// of a part. The highlight query finds the parts of a declaration from the
// order of the items, such as the name after struct.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "uniform". The token identifier is the word
// of the grammar. The names of the types, such as vec3, mat4 and
// sampler2D, the built-in variables, such as gl_Position, and the words
// true and false are identifiers, and the highlight query finds them by
// their names. GLSL has more than 200 names of types, and a pattern of the
// query matches them all.
//
// A call is a name with ( right after it, with no space. So f(x) and the
// constructor vec3(1.0) are calls, and the condition in if (x) is a group.
//
// A preprocessor directive is one token, such as #version or # if. The
// grammar does not read a directive to the end of its line. The items after
// it are the items of the shader. The message after #error is one token.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'attribute', 'break', 'buffer', 'case', 'centroid', 'coherent', 'const',
  'continue', 'default', 'demote', 'discard', 'do', 'else', 'flat', 'for',
  'highp', 'if', 'in', 'inout', 'invariant', 'layout', 'lowp', 'mediump',
  'noperspective', 'out', 'patch', 'precise', 'precision', 'readonly',
  'restrict', 'return', 'sample', 'shared', 'smooth', 'struct',
  'subroutine', 'switch', 'uniform', 'varying', 'volatile', 'while',
  'writeonly',
  // The storage qualifiers of ray tracing, mesh shaders and task shaders.
  'callableDataEXT', 'callableDataInEXT', 'hitAttributeEXT',
  'perprimitiveEXT', 'rayPayloadEXT', 'rayPayloadInEXT', 'shaderRecordEXT',
  'taskPayloadSharedEXT',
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
  name: 'glsl',

  extras: $ => [
    /\s/,
    $.comment,
    $.line_continuation,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a shader, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    translation_unit: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.number,
      $.operator,
      $.preproc_directive,
      $.preproc_define,
      $.preproc_message,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a function or the
    // qualifiers after layout.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the size of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, the fields of a struct or the
    // members of a uniform block.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in v.xyz and a.length().
    member: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A directive, such as #version, #extension or # if.
    preproc_directive: _ => /#[ \t]*[A-Za-z_]+/,

    // The directive #define. It is a node of its own, so that the highlight
    // query can find the name of the macro after it.
    preproc_define: _ => token(prec(1, /#[ \t]*define/)),

    // The directive #error, with its message to the end of the line.
    preproc_message: $ => seq(
      alias(token(prec(1, /#[ \t]*error/)), $.preproc_directive),
      optional($.message),
    ),

    message: _ => token.immediate(/[ \t]+[^\n]*/),

    // A string. GLSL has no strings, but #include and the extension
    // GL_EXT_debug_printf take one. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, /\\[^\n]/)),

    // An integer in base 10, 16 or 8, or a floating-point number, with a
    // suffix such as u, f or lf.
    number: _ => token(choice(
      /0[xX][0-9a-fA-F]+[uU]?/,
      /[0-9]+[uU]?/,
      /([0-9]+\.[0-9]*|\.[0-9]+)([eE][+-]?[0-9]+)?([fF]|lf|LF|hf|HF)?/,
      /[0-9]+[eE][+-]?[0-9]+([fF]|lf|LF|hf|HF)?/,
      /[0-9]+([fF]|lf|LF|hf|HF)/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '<', '>', '<=', '>=',
      '&&', '||', '^^', '!', '~', '&', '|', '^', '<<', '>>', '=', '+=', '-=',
      '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '?', '##',
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    line_continuation: _ => /\\\r?\n/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
