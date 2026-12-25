/**
 * @file A small grammar of Vala
 * @license MIT
 */

// xo writes this grammar from the reference manual of Vala, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, basic types, names, members, calls, literals,
// operators, preprocessor directives and groups in parentheses, brackets or
// braces. A group holds its items in nodes element, one for each part
// between two commas. The highlight query finds the parts of a declaration
// from the order of the items, such as the name after class.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "class". The names of the basic types are
// one node primitive_type. A name that holds the word of a keyword starts
// with @, as in @class.
//
// A call is a name with ( after it. The code of GNOME writes a space before
// the (, as in stdout.printf ("x"), so the space does not matter. A keyword
// before ( is not a call, as in if (x).
//
// The grammar reads the angle brackets of a generic type as operators,
// because a flat grammar cannot tell the < of a type from the operator
// "less than".
//
// The sign / starts a regular expression only after an operator, as in
// re = /a+/, or at the start of a part of a group, as in (/a+/, 1). In each
// other place it is an operator.
//
// The grammar needs no external scanner. A string is a regular string, a
// verbatim string """...""", or a template @"..." that holds a node
// variable for each $name and a node interpolation for each $(...).

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'as', 'async', 'base', 'break', 'case', 'catch', 'class',
  'const', 'construct', 'continue', 'default', 'delegate', 'delete', 'do',
  'dynamic', 'else', 'ensures', 'enum', 'errordomain', 'extern', 'finally',
  'for', 'foreach', 'get', 'global', 'if', 'in', 'inline', 'interface',
  'internal', 'is', 'lock', 'namespace', 'new', 'out', 'override', 'owned',
  'params', 'partial', 'private', 'protected', 'public', 'ref', 'requires',
  'return', 'sealed', 'set', 'signal', 'sizeof', 'static', 'struct',
  'switch', 'this', 'throw', 'throws', 'try', 'typeof', 'unlock', 'unowned',
  'using', 'var', 'virtual', 'volatile', 'weak', 'while', 'with', 'yield',
];

const PRIMITIVE_TYPES = [
  'bool', 'char', 'double', 'float', 'int', 'int16', 'int32', 'int64',
  'int8', 'long', 'short', 'size_t', 'ssize_t', 'string', 'string16',
  'string32', 'time_t', 'uchar', 'uint', 'uint16', 'uint32', 'uint64',
  'uint8', 'ulong', 'unichar', 'unichar2', 'ushort', 'va_list', 'void',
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
  name: 'vala',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => seq(
      optional($.hash_bang_line),
      repeat(choice($._item, ',', ')', ']', '}')),
    ),

    hash_bang_line: _ => /#![^\n]*/,

    _item: $ => choice(
      $.keyword,
      $.primitive_type,
      $.boolean,
      $.null,
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.verbatim_string,
      $.template_string,
      $.char,
      $.number,
      $._operation,
      $.preproc_directive,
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

    // A group in parentheses, such as the condition of an if.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an attribute, an index or the rank of an
    // array, as in int[].
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    element: $ => seq(choice($._item, $.regex), repeat($._item)),

    // The name after ., ?. or ->, as in a.b, a?.b () and p->b.
    member: $ => seq(
      choice('.', '?.', '->'),
      choice($.identifier, $.call),
    ),

    // The precedence makes a name and the ( after it a call.
    call: $ => prec(1, seq(
      field('name', $.identifier),
      '(',
      elements($),
      ')',
    )),

    // An operator, with a regular expression after it if there is one.
    _operation: $ => prec.right(seq($.operator, optional($.regex))),

    // A regular expression, as in /[a-z]+/i.
    regex: _ => token(seq(
      '/',
      choice(/[^/*\\\[\n]/, /\\[^\n]/, /\[([^\]\\\n]|\\[^\n])+\]/),
      repeat(choice(/[^/\\\[\n]/, /\\[^\n]/, /\[([^\]\\\n]|\\[^\n])+\]/)),
      '/',
      /[a-z]*/,
    )),

    // A directive of the preprocessor. The symbols after it are names, as
    // in #if DEBUG.
    preproc_directive: _ => /#[ \t]*(if|elif|else|endif)/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{1,2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\[0-7]{1,3}/,
      /\\[^0-7xuU]/,
      /\\[xuU]/,
    ))),

    // A verbatim string. It holds any text, with no escape sequence.
    verbatim_string: _ => token(seq(
      '"""',
      /([^"]|""?[^"])*/,
      '"""',
    )),

    // A template, as in @"$name is $(age + 1)". $$ is a dollar sign.
    template_string: $ => choice(
      seq(
        '@"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$]+/)),
          $.escape_sequence,
          $._template_part,
        )),
        token.immediate('"'),
      ),
      seq(
        '@"""',
        repeat(choice(
          token.immediate(prec(1, /([^"$]|""?[^"$])+/)),
          $._template_part,
        )),
        token.immediate('"""'),
      ),
    ),

    _template_part: $ => choice(
      alias(token.immediate(prec(1, '$$')), $.escape_sequence),
      alias(token.immediate(prec(1, /\$[A-Za-z_][A-Za-z0-9_]*/)), $.variable),
      $.interpolation,
      token.immediate(prec(1, '$')),
    ),

    interpolation: $ => seq(token.immediate(prec(1, '$(')), elements($), ')'),

    char: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // An integer or a real number, in base 10, 16 or 8, with a suffix, such
    // as 10UL, 0xFF or 1.5f. A dot is part of a number only before a digit,
    // so that 1.to_string () is a call.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?([uU][lL]?[lL]?|[lL][lL]?|[fFdD])?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?[fFdD]?/,
      /0[xX][0-9a-fA-F]+([uU][lL]?[lL]?|[lL][lL]?)?/,
    )),

    // The highlight query finds the first operators by their anonymous
    // nodes.
    operator: _ => choice(
      '=', '=>', '<', '>', '?',
      token(choice(
        '+', '-', '*', '/', '%', '~', '++', '--', '==', '!=', '<=', '>=', '&&', '||',
        '!', '&', '|', '^', '<<', '>>', '+=', '-=', '*=', '/=', '%=', '&=',
        '|=', '^=', '<<=', '>>=', '??', '...',
      )),
    ),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    // After @, a name can start with a digit, as in Gdk.Key.@1.
    identifier: _ => /@?[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*|@[0-9][A-Za-z0-9_]*/,

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      /\/\*[^*]*\*+([^/*][^*]*\*+)*\//,
    )),
  },
});
