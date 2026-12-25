/**
 * @file A small grammar of WGSL
 * @license MIT
 */

// xo writes this grammar from the WebGPU Shading Language specification of
// the W3C, for the code blocks of Markdown (D145). It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A shader is a
// list of items: keywords, names, attributes, member accesses, calls,
// literals, operators and groups in parentheses, brackets or braces. A
// group holds its items in nodes element, one for each part between two
// commas, so that an anchor of a query can find the first item of a part.
// The highlight query finds the parts of a declaration from the order of
// the items, such as the name after struct.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "fn". The token identifier is the word of
// the grammar. The names of the types, such as vec3f and texture_2d, the
// address spaces, such as storage, and the words true and false are
// identifiers, and the highlight query finds them by their names.
//
// A call is a name with ( right after it, with no space. So f(x) and the
// constructor vec3f(1.0) are calls, and the condition in if (x) is a group.
//
// The grammar reads the angle brackets of a template as operators, because
// a flat grammar cannot tell the < of a template from the operator "less
// than". So array<f32, 4> is a name, the operator <, a name, a comma, a
// number and the operator >. The operator < holds an anonymous node "<", so
// that the highlight query can find the name after it.
//
// WGSL has no preprocessor, but many projects, such as Bevy, use one. So
// the grammar reads a directive, such as #import or #ifdef, a value, such as
// #{GROUP}, and a name with a scope, such as mesh::View.
//
// The grammar needs no external scanner. A block comment nests, so it is a
// rule and not a token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'alias', 'break', 'case', 'const', 'const_assert', 'continue',
  'continuing', 'default', 'diagnostic', 'discard', 'else', 'enable', 'fn',
  'for', 'if', 'let', 'loop', 'override', 'requires', 'return', 'struct',
  'switch', 'var', 'while',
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
  name: 'wgsl',

  extras: $ => [
    /\s/,
    $.comment,
    $.block_comment,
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
      $.attribute,
      $.member,
      $.call,
      $.string,
      $.number,
      $.operator,
      $.preproc_directive,
      $.preproc_value,
      ';',
      ':',
      '::',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as a condition.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or the members of a struct.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // An attribute, such as @vertex or @location(0). The words const and
    // diagnostic are keywords and names of attributes. The words if and else
    // are attributes of the extension WESL.
    attribute: $ => prec.right(seq(
      '@',
      field('name', choice(
        $.identifier,
        alias(choice('const', 'diagnostic', 'else', 'if'), $.identifier),
      )),
      optional(seq(token.immediate('('), elements($), ')')),
    )),

    // The name after a dot, as in v.xyz.
    member: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A directive of a preprocessor, such as #import or #ifdef.
    preproc_directive: _ => /#[ \t]*[A-Za-z_]+/,

    // A value that a preprocessor puts in the text, as in #{GROUP}.
    preproc_value: _ => /#\{[^}\n]*\}/,

    // A string. WGSL has no strings, but the path after #import can be one.
    string: _ => /"[^"\n]*"/,

    // An integer or a floating-point number, in base 10 or 16, with a suffix
    // i, u, f or h.
    number: _ => token(choice(
      /[0-9]+[iufh]?/,
      /([0-9]+\.[0-9]*|\.[0-9]+)([eE][+-]?[0-9]+)?[fh]?/,
      /[0-9]+[eE][+-]?[0-9]+[fh]?/,
      /0[xX][0-9a-fA-F]+[iu]?/,
      /0[xX]([0-9a-fA-F]+\.?[0-9a-fA-F]*|\.[0-9a-fA-F]+)([pP][+-]?[0-9]+[fh]?)?/,
    )),

    operator: _ => choice('<', '->', token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '>', '<=', '>=', '&&',
      '||', '!', '~', '&', '|', '^', '<<', '>>', '=', '+=', '-=', '*=', '/=',
      '%=', '&=', '|=', '^=', '<<=', '>>=',
    ))),

    // A name can hold letters of any script. The rule comes after the rules
    // that hold keywords, because the token that comes first wins when two
    // tokens match the same text.
    identifier: _ => /[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00B7-\uFFFF]*/,

    comment: _ => /\/\/[^\n]*/,

    // A block comment can hold another block comment. Its tokens
    // have a precedence above the line comment, so // in a block
    // comment is not a line comment.
    block_comment: $ => seq(
      token(prec(1, '/*')),
      repeat(choice(
        token.immediate(prec(1, /[^*\/]+/)),
        token.immediate(prec(1, '*')),
        token.immediate(prec(1, '/')),
        $.block_comment,
      )),
      token.immediate(prec(1, '*/')),
    ),
  },
});
