/**
 * @file A small grammar of Haskell
 * @license MIT
 */

// xo writes this grammar from the Haskell 2010 report and the manual of GHC,
// for the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression. A source file
// is a list of items: keywords, names, constructors, qualified names,
// literals, operators and groups in parentheses, brackets or braces. The
// grammar has no layout rule. A line break and the indentation are white
// space, so where, let, do and of are items like the others. The highlight
// query finds the parts of a declaration from the order of the items, such
// as the name before ::.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "where". The token identifier is the word of
// the grammar. The words qualified, as and hiding are identifiers, because
// they are keywords only in an import. An operator is a node operator. It
// holds an anonymous node for each reserved operator, such as "::" or "->".
//
// A name can have a prime, as in x'. A character literal is a token that
// ends with a quote, as in 'a', so the lexer takes it when it is longer than
// a quote alone. A qualified name is a node qualified, which holds a node
// module for its prefix, such as Data.Map., and the name after it.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or {- ... -}. A block comment can hold other block comments, to a
// depth of three. A pragma {-# ... #-} is a node of its own.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'case', 'class', 'data', 'default', 'deriving', 'do', 'else', 'family',
  'forall', 'foreign', 'if', 'import', 'in', 'infix', 'infixl', 'infixr',
  'instance', 'let', 'module', 'newtype', 'of', 'then', 'type', 'where',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = ['..', ':', '::', '=', '\\', '|', '<-', '->', '@', '~', '=>'];

// The characters of an operator, but the dash.
const SYMBOL = '!#$%&*+./<=>?@\\\\^|~:';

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
  name: 'haskell',

  extras: $ => [
    /\s/,
    $.comment,
    $.pragma,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.qualified,
      $.constructor,
      $.identifier,
      $.infix,
      $.string,
      $.char,
      $.number,
      $.operator,
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as a tuple or an operator section.
    list: $ => seq('(', elements($), ')'),

    // A list in brackets.
    array: $ => seq('[', elements($), ']'),

    // A record or an explicit block in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A qualified name, as in Map.lookup, Data.Map or M.!. The module is the
    // part up to the last dot.
    qualified: $ => seq(
      alias(/([A-Z][A-Za-z0-9_']*\.)+/, $.module),
      choice(
        alias(token.immediate(/[a-z_][A-Za-z0-9_']*/), $.identifier),
        alias(token.immediate(/[A-Z][A-Za-z0-9_']*/), $.constructor),
        alias(token.immediate(new RegExp(`[${SYMBOL}\\-]+`)), $.operator),
      ),
    ),

    // A function in back quotes, which acts as an operator, as in `div`.
    infix: _ => /`([A-Z][A-Za-z0-9_']*\.)*[A-Za-z_][A-Za-z0-9_']*`/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that -- in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
        $._backslash,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[abfnrtv\\"'&]/,
      /\\[0-9]+/,
      /\\x[0-9a-fA-F]+/,
      /\\o[0-7]+/,
      /\\\^[A-Z@\[\\\]^_]/,
      /\\[A-Z][A-Z0-9]{1,2}/,
    ))),

    // A backslash that starts no escape sequence is part of the string.
    _backslash: _ => token.immediate(/\\[^\n]?/),

    // A character in single quotes, as in 'a' or '\n'.
    char: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[oO][0-7_]+/,
      /0[bB][01_]+/,
    )),

    // An operator, such as + or >>=. Two dashes or more alone start a
    // comment, so an operator that starts with a dash holds another
    // character. A quote alone marks a promoted constructor or a name of
    // Template Haskell.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}][${SYMBOL}\\-]*`),
      new RegExp(`-+[${SYMBOL}][${SYMBOL}\\-]*`),
      '-',
      '\'',
      '\'\'',
    ),

    // A constructor, a type or a module, which starts with a capital letter.
    constructor: _ => /[A-Z][A-Za-z0-9_']*/,

    // The rule comes after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    identifier: _ => /[a-z_][A-Za-z0-9_']*/,

    comment: _ => token(choice(
      new RegExp(`--+([^${SYMBOL}\\-\\n][^\\n]*)?`),
      new RegExp(blockComment(3)),
    )),

    pragma: _ => token(prec(1, /\{-#([^#]|#+[^#\-]|#+-[^}#])*#+-\}/)),
  },
});
