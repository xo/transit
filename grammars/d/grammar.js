/**
 * @file A small grammar of D
 * @license MIT
 */

// xo writes this grammar from the language specification of D, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A source file
// is a list of items: keywords, names, basic types, attributes, member
// accesses, calls, literals, operators and groups in parentheses, brackets
// or braces. A group holds its items in nodes element, one for each part
// between two commas, so that an anchor of a query can find the first item
// of a part. The highlight query finds the parts of a declaration from the
// order of the items, such as the name of a function after its type.
//
// The reserved words are one node keyword, and the names of the basic
// types are one node primitive_type. The token identifier is the word of
// the grammar. The special tokens, such as __FILE__, are identifiers, and
// the highlight query finds them by their names.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group. The arguments of a template come
// after !, as in to!string(x), and ! is an operator.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, /* ... */ or /+ ... +/. A comment /+ ... +/ can nest in D, but here
// it ends at the first +/. A comment ///, /** or /++ documents a
// declaration.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'alias', 'align', 'asm', 'assert', 'auto', 'body', 'break',
  'case', 'cast', 'catch', 'class', 'const', 'continue', 'debug', 'default',
  'delegate', 'delete', 'deprecated', 'do', 'else', 'enum', 'export',
  'extern', 'false', 'final', 'finally', 'for', 'foreach',
  'foreach_reverse', 'function', 'goto', 'if', 'immutable', 'import', 'in',
  'inout', 'interface', 'invariant', 'is', 'lazy', 'macro', 'mixin',
  'module', 'new', 'nothrow', 'null', 'out', 'override', 'package',
  'pragma', 'private', 'protected', 'public', 'pure', 'ref', 'return',
  'scope', 'shared', 'static', 'struct', 'super', 'switch', 'synchronized',
  'template', 'this', 'throw', 'true', 'try', 'typeid', 'typeof', 'union',
  'unittest', 'version', 'while', 'with', '__gshared', '__traits',
  '__vector', '__parameters',
];

const PRIMITIVE_TYPES = [
  'bool', 'byte', 'ubyte', 'short', 'ushort', 'int', 'uint', 'long',
  'ulong', 'cent', 'ucent', 'char', 'wchar', 'dchar', 'float', 'double',
  'real', 'ifloat', 'idouble', 'ireal', 'cfloat', 'cdouble', 'creal',
  'void', 'string', 'wstring', 'dstring', 'size_t', 'ptrdiff_t',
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
  name: 'd',

  extras: $ => [
    /\s/,
    $.comment,
    $.doc_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.primitive_type,
      $.identifier,
      $.attribute,
      $.member,
      $.call,
      $.string,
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

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or an array literal.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or the members of a class.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a name or a call, as in a.b or a.b(c).
    member: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An attribute, as in @safe, @nogc or @property, or an attribute that a
    // user defines, as in @Name.
    attribute: _ => /@[A-Za-z_][A-Za-z0-9_]*/,

    // A string in double quotes, with escape sequences, a raw string, as in
    // r"a\b" or `a\b`, or a hex string, as in x"0A". A suffix c, w or d
    // gives the type of its characters. The content has a precedence above
    // the comment, so that // in a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\]+/)),
          $.escape_sequence,
        )),
        token.immediate(/"[cwd]?/),
      ),
      token(seq(/[rx]"[^"]*"/, optional(/[cwd]/))),
      token(seq(/`[^`]*`/, optional(/[cwd]/))),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\['"?\\0abfnrtv]/,
      /\\x[0-9a-fA-F]{2}/,
      /\\[0-7]{1,3}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\&[A-Za-z]+;/,
    ))),

    character: _ => token(seq(
      '\'',
      choice(/[^'\\\n]/, /\\[^\n]/, /\\x[0-9a-fA-F]{2}/, /\\u[0-9a-fA-F]{4}/),
      '\'',
    )),

    // An integer or a floating-point number, in base 10, 16 or 2, with _
    // between digits and a suffix, as in 10UL, 1.5f or 2.0i.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?[fFLuUi]*/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?[fFLi]*/,
      /0[xX][0-9a-fA-F_]+(\.[0-9a-fA-F_]*)?([pP][+-]?[0-9_]+)?[fFLuUi]*/,
      /0[bB][01_]+[LuU]*/,
    )),

    operator: _ => token(choice(
      '/', '/=', '..', '...', '&', '&=', '&&', '|', '|=', '||', '-',
      '-=', '--', '+', '+=', '++', '<', '<=', '<<', '<<=', '>', '>=', '>>=',
      '>>>=', '>>', '>>>', '!', '!=', '?', '$', '=', '==', '*', '*=', '%',
      '%=', '^', '^=', '^^', '^^=', '~', '~=', '=>', '#',
    )),

    // The rules come after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*/,

    comment: _ => token(choice(
      seq('//', optional(seq(/[^\/\n]/, /[^\n]*/))),
      seq('////', /[^\n]*/),
      seq('/*', /[^*]/, /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      '/**/',
      seq('/+', /[^+]/, /[^+]*\++([^/+][^+]*\++)*/, '/'),
      '/++/',
    )),

    doc_comment: _ => token(choice(
      seq('///', optional(seq(/[^\/\n]/, /[^\n]*/))),
      seq('/**', /[^*]/, /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      seq('/++', /[^+]/, /[^+]*\++([^/+][^+]*\++)*/, '/'),
    )),
  },
});
