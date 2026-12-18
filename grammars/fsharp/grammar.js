/**
 * @file A small grammar of F#
 * @license MIT
 */

// xo writes this grammar from the F# language reference, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression, and it does
// not read the indentation. A source file is a list of items: keywords,
// names, type variables, calls, literals, operators and groups in
// parentheses, brackets or braces. An attribute, such as [<EntryPoint>], is
// a group in brackets. A computation expression, such as
// async { ... }, is a name and a group in braces. The highlight query finds
// the parts of a declaration from the order of the items, such as the name
// after let or type.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "let". The token identifier is the word of
// the grammar. A keyword with !, such as let! and return!, is a token of
// its own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A unit of measure is the text in angle brackets right after a number, as
// in 9.8<m/s^2>. Other angle brackets, as in List<int>, are operators.
//
// The grammar needs no external scanner. A block comment (* ... *) does not
// nest, so the first *) ends it. (*) is the operator *, not a comment.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'and', 'as', 'assert', 'base', 'begin', 'class', 'const',
  'default', 'delegate', 'do', 'done', 'downcast', 'downto', 'elif', 'else',
  'end', 'exception', 'extern', 'false', 'finally', 'fixed', 'for', 'fun',
  'function', 'global', 'if', 'in', 'inherit', 'inline', 'interface',
  'internal', 'lazy', 'let', 'match', 'member', 'module', 'mutable',
  'namespace', 'new', 'not', 'null', 'of', 'open', 'or', 'override',
  'private', 'public', 'rec', 'return', 'select', 'sig', 'static', 'struct',
  'then', 'to', 'true', 'try', 'type', 'upcast', 'use', 'val', 'void',
  'when', 'while', 'with', 'yield',
];

// The keywords of a computation expression, with !.
const BANG_KEYWORDS = [
  'let!', 'use!', 'do!', 'yield!', 'return!', 'match!', 'and!',
];

// The escape sequences of a string and of a character.
const ESCAPE = choice(
  /\\[ntbrafv\\"'0]/,
  /\\[0-9]{3}/,
  /\\x[0-9a-fA-F]{2}/,
  /\\u[0-9a-fA-F]{4}/,
  /\\U[0-9a-fA-F]{8}/,
);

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
  name: 'fsharp',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.type_variable,
      $.selector,
      $.call,
      $.string,
      $.verbatim_string,
      $.triple_quoted_string,
      $.interpolated_string,
      $.character,
      $.number,
      $.unit_of_measure,
      $.operator,
      $.directive,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS, ...BANG_KEYWORDS),

    // A group in parentheses, such as the parameters of a function or a
    // tuple.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets: a list [ ... ], an array [| ... |] or an
    // attribute, such as [<EntryPoint>]. The forms of a bracket need not
    // match, so that the parse table stays small. A node of its own for an
    // attribute costs about 80 parse states.
    array: $ => seq(
      choice('[', '[|', '[<'),
      elements($),
      choice(']', '|]', '>]'),
    ),

    // A group in braces: a record, an anonymous record {| ... |} or the
    // body of a computation expression.
    block: $ => seq(choice('{', '{|'), elements($), choice('}', '|}')),

    element: $ => repeat1($._item),

    // The part after a dot: a name or a call.
    selector: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A name, with ' after the first letter as in x', or a name in double
    // back quotes, as in ``a name``.
    identifier: _ => token(choice(
      /[A-Za-z_À-￿][A-Za-z0-9_'À-￿]*/,
      /``([^`\n]|`[^`\n])+``/,
    )),

    // A type variable, such as 'a or 'T. A character, such as 'a', is a
    // longer token, so it wins.
    type_variable: _ => /'[A-Za-z_][A-Za-z0-9_]*/,

    // A string in double quotes, with B after it for a byte array. The
    // content has a precedence above the comment, so that // in a string is
    // not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate(/"B?/),
    ),

    escape_sequence: _ => token.immediate(prec(1, ESCAPE)),

    // A verbatim string, such as @"C:\temp", where "" is a quote.
    verbatim_string: _ => token(/@"([^"]|"")*"B?/),

    // A string in three quotes, which holds quotes and line breaks.
    triple_quoted_string: _ => token(/"""([^"]|"[^"]|""[^"])*"""/),

    // An interpolated string, such as $"x = {x}" or $"""{x}""". In the
    // first two forms, {{ and }} stand for a brace.
    interpolated_string: $ => choice(
      seq(
        '$"',
        repeat(choice(
          token.immediate(prec(1, /([^"\\{}]|\{\{|\}\})+/)),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('"'),
      ),
      seq(
        choice('$@"', '@$"'),
        repeat(choice(
          token.immediate(prec(1, /([^"{}]|""|\{\{|\}\})+/)),
          $.interpolation,
        )),
        token.immediate('"'),
      ),
      seq(
        '$"""',
        repeat(choice(
          token.immediate(prec(1, /([^"{}]|"[^"{}]|""[^"{}])+/)),
          $.interpolation,
        )),
        token.immediate('"""'),
      ),
    ),

    // An expression in an interpolated string. A format, as in {x:N2},
    // is an item after :.
    interpolation: $ => seq('{', repeat($._item), '}'),

    character: _ => token(seq(
      '\'',
      choice(/[^'\\\n]/, ESCAPE),
      '\'',
      optional('B'),
    )),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with
    // _ between two digits and a suffix of its type, such as 1L, 0x1Fuy or
    // 1.5m.
    number: _ => token(seq(
      choice(
        /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
        /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
        /0[oO][0-7][0-7_]*/,
        /0[bB][01][01_]*/,
      ),
      optional(choice(
        'y', 'uy', 's', 'us', 'l', 'u', 'ul', 'UL', 'L', 'uL', 'n', 'un',
        'f', 'F', 'lf', 'LF', 'm', 'M', 'I',
      )),
    )),

    // A unit of measure right after a number, as in 9.8<m/s^2>.
    unit_of_measure: $ => seq(
      $.number,
      alias(token.immediate(/<[A-Za-z0-9_ ^*\/()-]+>/), $.measure),
    ),

    // An operator, such as |>, >>, ->, ::, :=, <> or a custom operator. (*)
    // is an operator, not the start of a comment.
    operator: _ => choice(
      token(/[!%&*+\-./<=>?@^|~:$]+/),
      token(prec(2, '(*)')),
    ),

    // A directive, such as #if DEBUG, #r "nuget: X" or #nowarn.
    directive: _ => /#[a-z]+/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('(*', /[^*]*\*+([^)*][^*]*\*+)*/, ')'),
    )),
  },
});
