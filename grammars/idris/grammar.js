/**
 * @file A small grammar of Idris 2
 * @license MIT
 */

// xo writes this grammar from the documentation of Idris 2, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression. A source file
// is a list of items: keywords, names, constructors, qualified names,
// accessors, holes, directives, literals, operators and groups in
// parentheses, brackets or braces. The grammar has no layout rule. A line
// break and the indentation are white space, so where, let, do and of are
// items like the others. The highlight query finds the parts of a
// declaration from the order of the items, such as the name before a colon.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "where". The token identifier is the word of
// the grammar. An operator is a node operator. It holds an anonymous node
// for each reserved operator, such as ":" or "->".
//
// A name can have a prime, as in x', and any character outside ASCII, as in
// α or x₁, because Idris 2 reads each such character as a letter. A
// character literal is a token that ends with a quote, so the lexer takes it
// when it is longer than a quote alone. A qualified name is a node
// qualified, which holds a node module for its prefix, such as Data.Vect.,
// and the name after it. A projection, as in p.x, is a name and a node
// accessor, .x.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or {- ... -}. A block comment can hold other block comments, to a
// depth of three. A comment ||| of the documentation is a node of its own. A
// raw string #"..."# is one token, for one or two characters #.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'auto', 'autobind', 'case', 'covering', 'data', 'default', 'do', 'else',
  'export', 'failing', 'forall', 'if', 'implementation', 'implicit',
  'import', 'impossible', 'in', 'infix', 'infixl', 'infixr', 'interface',
  'let', 'module', 'mutual', 'namespace', 'of', 'open', 'parameters',
  'partial', 'prefix', 'private', 'proof', 'public', 'record', 'rewrite',
  'then', 'total', 'typebind', 'using', 'where', 'with',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = [
  ':', '=', ':=', '\\', '|', '<-', '->', '=>', '@', '~', '..', '.', '!', '`',
  '\'',
];

// The characters of an operator, but the dash.
const SYMBOL = '!#$%&*+./<=>?@\\\\^|~:';

// The first character of a constructor, and the characters of a name.
const UPPER = 'A-Z\\u00C0-\\u00D6\\u00D8-\\u00DE\\u0391-\\u03A9ℂℍℕℙℚℝℤ';
const NAME = '[A-Za-z0-9_\']|[^\\x00-\\xA0]';

/**
 * Returns the pattern of a block comment that opens with {- and closes with
 * -}, and that holds other block comments to the given depth.
 *
 * @param {number} depth
 */
function blockComment(depth) {
  // A part of the comment that does not open or close a comment.
  const plain = '[^{\\-]|\\{+[^{\\-]|-+(\\{+[^{\\-]|[^{}\\-])';
  const inner = depth > 1 ? `|-*\\{*${blockComment(depth - 1)}` : '';
  return `\\{-(${plain}${inner})*-+\\}`;
}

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
  name: 'idris',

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
      $.qualified,
      $.constructor,
      $.identifier,
      $.accessor,
      $.hole,
      $.directive,
      $.infix,
      $.string,
      $.raw_string,
      $.char,
      $.number,
      $.operator,
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as a tuple or an argument (x : Nat).
    list: $ => seq('(', elements($), ')'),

    // A list in brackets.
    array: $ => seq('[', elements($), ']'),

    // An implicit argument, an update of a record or a block in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A qualified name, as in Data.Vect or Vect.map. The module is the part
    // up to the last dot. The name is absent in Prelude.(+).
    qualified: $ => prec.right(seq(
      alias(new RegExp(`([${UPPER}](${NAME})*\\.)+`), $.module),
      optional(choice(
        alias(token.immediate(new RegExp(`[${UPPER}](${NAME})*`)), $.constructor),
        alias(token.immediate(new RegExp(`([a-z_]|[^\\x00-\\xA0])(${NAME})*`)), $.identifier),
      )),
    )),

    // A projection of a record, as in p.x or (.x).
    accessor: _ => new RegExp(`\\.([a-z_]|[^\\x00-\\xA0])(${NAME})*`),

    // A hole, as in ?rest.
    hole: _ => new RegExp(`\\?([A-Za-z_]|[^\\x00-\\xA0])(${NAME})*`),

    // A directive of the compiler, as in %default or %hint.
    directive: _ => /%[A-Za-z_][A-Za-z0-9_]*/,

    // A function in back quotes, which acts as an operator, as in `div`.
    infix: _ => new RegExp(`\`([${UPPER}](${NAME})*\\.)*([A-Za-z_]|[^\\x00-\\xA0])(${NAME})*\``),

    // A string in double quotes, or in three double quotes, which can span
    // lines. The content has a precedence above the comment, so that -- in
    // a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(2, /[^"\\\n]+/)),
          $.interpolation,
          $.escape_sequence,
          $._backslash,
        )),
        token.immediate('"'),
      ),
      seq(
        '"""',
        repeat(choice(
          token.immediate(prec(2, /([^"\\]|"[^"\\]|""[^"\\])+/)),
          $.interpolation,
          $.escape_sequence,
          $._backslash,
        )),
        token.immediate('"""'),
      ),
    ),

    // An expression in a string, as in "\{show x}".
    interpolation: $ => seq(
      alias(token.immediate(prec(2, '\\{')), '\\{'),
      repeat(choice($._item, ',')),
      '}',
    ),

    escape_sequence: _ => token.immediate(prec(2, choice(
      /\\[abfnrtv\\"'&]/,
      /\\[0-9]+/,
      /\\x[0-9a-fA-F]+/,
      /\\o[0-7]+/,
      /\\[A-Z][A-Z0-9]{1,2}/,
    ))),

    // A backslash that starts no escape sequence is part of the string.
    _backslash: _ => token.immediate(/\\[^\n]?/),

    // A raw string, as in #"a\b"# or ##"a"b"##. It has a precedence above
    // the operator.
    raw_string: _ => token(prec(1, choice(
      /#"([^"]|"+[^"#])*"+#/,
      /##"([^"]|"+[^"#]|"+#[^"#])*"+##/,
    ))),

    // A character in single quotes, as in 'a' or '\n'.
    char: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9]+([eE][+-]?[0-9]+)?)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[oO][0-7_]+/,
      /0[bB][01_]+/,
    )),

    // An operator, such as + or >>=. Two dashes alone start a comment, so an
    // operator that starts with a dash holds another character.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}][${SYMBOL}\\-]*`),
      new RegExp(`-[${SYMBOL}][${SYMBOL}\\-]*`),
      '-',
    ),

    // A constructor, a type or a module, which starts with a capital letter.
    constructor: _ => new RegExp(`[${UPPER}](${NAME})*`),

    // The rule comes after the rules keyword and constructor, because the
    // token that comes first wins when two tokens match the same text.
    identifier: _ => new RegExp(`([a-z_]|[^\\x00-\\xA0])(${NAME})*`),

    // A comment of the documentation, as in ||| The length.
    doc_comment: _ => token(prec(1, /\|\|\|[^\n]*/)),

    comment: _ => token(prec(1, choice(
      /--[^\n]*/,
      new RegExp(blockComment(3)),
    ))),
  },
});
