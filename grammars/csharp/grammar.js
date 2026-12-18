/**
 * @file A small grammar of C#, for the code blocks of Markdown
 * @license MIT
 */

// xo writes this grammar from the C# language reference, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, member accesses, calls, element
// accesses, literals, operators, preprocessor directives and groups in
// parentheses, brackets or braces. A group holds its items in nodes
// element, one for each part between two commas, so that an anchor of a
// query can find the first item of a part. The highlight query finds the
// parts of a declaration from the order of the items, such as the name
// after class.
//
// The reserved words and the contextual keywords are one node keyword, and
// the names of the built-in types are one node primitive_type. A contextual
// keyword, such as var, async, record or the words of a query expression
// of LINQ, is a keyword in each place. A name that holds the word of a
// keyword starts with @, as in @class. The words value, add, remove and
// file are names, because a program often uses them as names.
//
// A call is a name with ( right after it, with no space, and an element
// access is a name with [ right after it. So f(x) is a call and a[0] is an
// element access, but the condition in if (x) is a group, and an attribute,
// as in [Serializable], is a group in brackets.
//
// The grammar reads the angle brackets of a generic type as operators,
// because a flat grammar cannot tell the < of a type from the operator
// "less than". A lambda is a name or a group in parentheses, the operator
// => and an expression or a block.
//
// A preprocessor directive is one token, such as #if or #nullable. The
// grammar does not read a directive to the end of its line. The text after
// #region, #endregion, #error or #warning is one token.
//
// The grammar needs no external scanner. A string is a regular string, a
// verbatim string @"...", an interpolated string $"..." with its
// substitutions in braces, or a raw string """...""". A raw string with
// more than three quotes, or an interpolated raw string with more than one
// $, does not end at the right place.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  // The reserved words.
  'abstract', 'as', 'base', 'break', 'case', 'catch', 'checked', 'class',
  'const', 'continue', 'default', 'delegate', 'do', 'else', 'enum', 'event',
  'explicit', 'extern', 'finally', 'fixed', 'for', 'foreach', 'goto', 'if',
  'implicit', 'in', 'interface', 'internal', 'is', 'lock', 'namespace',
  'new', 'operator', 'out', 'override', 'params', 'private', 'protected',
  'public', 'readonly', 'ref', 'return', 'sealed', 'sizeof', 'stackalloc',
  'static', 'struct', 'switch', 'this', 'throw', 'try', 'typeof',
  'unchecked', 'unsafe', 'using', 'virtual', 'volatile', 'while',
  // The contextual keywords.
  'alias', 'and', 'async', 'await', 'get', 'global', 'init', 'managed',
  'nameof', 'not', 'notnull', 'or', 'partial', 'record', 'required',
  'scoped', 'set', 'unmanaged', 'var', 'when', 'where', 'with', 'yield',
  // The contextual keywords of a query expression.
  'ascending', 'by', 'descending', 'equals', 'from', 'group', 'into',
  'join', 'let', 'on', 'orderby', 'select',
];

const PRIMITIVE_TYPES = [
  'bool', 'byte', 'char', 'decimal', 'double', 'dynamic', 'float', 'int',
  'long', 'nint', 'nuint', 'object', 'sbyte', 'short', 'string', 'uint',
  'ulong', 'ushort', 'void',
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
  name: 'csharp',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    compilation_unit: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.primitive_type,
      $.boolean,
      $.null,
      $.identifier,
      $.member,
      $.call,
      $.element_access,
      $.string,
      $.verbatim_string,
      $.interpolated_string,
      $.raw_string,
      $.char,
      $.number,
      $.operator,
      $.preproc_directive,
      $.preproc_message,
      ';',
      ':',
      '::',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // A group in parentheses, such as the parameters of a method.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an attribute, the rank of an array, as
    // in int[], or a collection expression.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after ., ?. or ->, as in a.b, a?.b(), a.b[0] and p->b.
    member: $ => seq(
      choice('.', '?.', '->'),
      choice($.identifier, $.call, $.element_access),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    element_access: $ => seq(
      field('name', $.identifier),
      token.immediate('['),
      elements($),
      ']',
    ),

    // A directive, such as #if, #nullable or # endif.
    preproc_directive: _ => /#[ \t]*[a-z]+/,

    // A directive with a text to the end of the line.
    preproc_message: $ => seq(
      alias(token(prec(1, /#[ \t]*(region|endregion|error|warning)/)),
        $.preproc_directive),
      optional($.message),
    ),

    message: _ => token.immediate(/[ \t]+[^\n]*/),

    // A regular string, with an optional suffix u8. The content has a
    // precedence above the comment, so that // in a string is not a
    // comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
      optional(alias(token.immediate(/[uU]8/), $.literal_suffix)),
    ),

    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /x[0-9a-fA-F]{1,4}/,
      /u[0-9a-fA-F]{4}/,
      /U[0-9a-fA-F]{8}/,
      /[^\n]/,
    )))),

    // A verbatim string. "" is a quote, and the string can hold a line
    // break.
    verbatim_string: $ => seq(
      '@"',
      repeat(choice(
        token.immediate(prec(1, /[^"]+/)),
        alias(token.immediate('""'), $.escape_sequence),
      )),
      token.immediate('"'),
      optional(alias(token.immediate(/[uU]8/), $.literal_suffix)),
    ),

    // An interpolated string, which can be verbatim or raw. {{ and }} are
    // braces.
    interpolated_string: $ => choice(
      seq(
        '$"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\{}\n]+/)),
          $.escape_sequence,
          $._brace_escape,
          $.interpolation,
        )),
        '"',
      ),
      seq(
        choice('$@"', '@$"'),
        repeat(choice(
          token.immediate(prec(1, /[^"{}]+/)),
          alias(token.immediate('""'), $.escape_sequence),
          $._brace_escape,
          $.interpolation,
        )),
        '"',
      ),
      seq(
        '$"""',
        repeat(choice(
          token.immediate(prec(1, /[^"{}]+/)),
          token.immediate(prec(1, choice('"', '""', '}'))),
          $.interpolation,
        )),
        token.immediate(prec(2, '"""')),
      ),
    ),

    _brace_escape: $ => alias(
      token.immediate(prec(1, choice('{{', '}}'))),
      $.escape_sequence,
    ),

    // A substitution, as in {x}, {x,5} or {x:N2}.
    interpolation: $ => seq('{', elements($), '}'),

    // A raw string. It holds any text, with no escape sequence.
    raw_string: _ => seq(
      choice('"""', /\$\$+"""/),
      repeat(token.immediate(prec(1, choice(/[^"]+/, '"', '""')))),
      token.immediate(prec(2, '"""')),
    ),

    char: _ => token(seq(
      '\'',
      repeat(choice(/[^'\\\n]/, /\\[^\n]/)),
      '\'',
    )),

    // An integer or a real number, in base 10, 16 or 2, with _ between
    // digits and a suffix, such as 1_000UL, 0xFF, 1.5e3 or 2.5m.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?([uU][lL]?|[lL][uU]?|[fFdDmM])?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?[fFdDmM]?/,
      /0[xX][0-9a-fA-F_]+([uU][lL]?|[lL][uU]?)?/,
      /0[bB][01_]+([uU][lL]?|[lL][uU]?)?/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '<', '>', '<=', '>=',
      '&&', '||', '!', '~', '&', '|', '^', '<<', '>>', '>>>', '=', '+=',
      '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '?',
      '??', '??=', '=>', '..',
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /@?[A-Za-z_À-￿][A-Za-z0-9_À-￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
