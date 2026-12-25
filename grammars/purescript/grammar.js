/**
 * @file A small grammar of PureScript
 * @license MIT
 */

// xo writes this grammar from the language reference of PureScript, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression. A source file
// is a list of items: keywords, names, constructors, qualified names,
// accessors, literals, operators and groups in parentheses, brackets or
// braces. The grammar has no layout rule. A line break and the indentation
// are white space, so where, let and of are items like the others. The
// highlight query finds the parts of a declaration from the order of the
// items, such as the name before ::.
//
// Each reserved word is a node keyword, which holds an anonymous node with
// the name of the word, such as "data". The words that are keywords only in
// some places, such as as, hiding and role, are identifiers. An operator is
// a node operator. It holds an anonymous node for each reserved operator,
// such as "::" or "->".
//
// A qualified name is a node qualified, which holds a node module for its
// prefix, such as Data.Map., and the name after it. A field of a record, as
// in user.name, is a name and a node accessor, .name.
//
// The grammar needs no external scanner. A comment is -- to the end of the
// line, or {- ... -}. A string in three quotes is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'ado', 'case', 'class', 'data', 'derive', 'do', 'else', 'forall',
  'foreign', 'if', 'import', 'in', 'infix', 'infixl', 'infixr', 'instance',
  'let', 'module', 'newtype', 'of', 'then', 'type', 'where', '∀',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = [
  '::', '=', '|', '<-', '->', '=>', '<=', '\\', '..', ':', '.', '@',
  '∷', '←', '→', '⇒', '⇐',
];

// The characters of an operator, but the dash: the ASCII ones, the arrows,
// the mathematical symbols and the other symbols of Unicode.
const SYMBOL = '!#$%&*+./<=>?@\\\\^|~:\\u2190-\\u21FF\\u2201-\\u23FF\\u25A0-\\u2BFF';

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
  name: 'purescript',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.boolean,
      $.qualified,
      $.constructor,
      $.identifier,
      $.accessor,
      $.infix,
      $.string,
      $.raw_string,
      $.char,
      $.number,
      $.operator,
      ';',
      $.list,
      $.array,
      $.record,
    ),

    keyword: _ => choice(...KEYWORDS),

    boolean: _ => choice('true', 'false'),

    // A group in parentheses, such as a row of types, or an operator in
    // parentheses, as in (<>).
    list: $ => seq('(', elements($), ')'),

    // An array in brackets.
    array: $ => seq('[', elements($), ']'),

    // A record, a record type or an update of a record in braces.
    record: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A qualified name, as in Map.lookup, Data.Map or Array.!!. The module
    // is the part up to the last dot.
    qualified: $ => seq(
      alias(/([A-Z][A-Za-z0-9_']*\.)+/, $.module),
      choice(
        alias(token.immediate(/[a-z_][A-Za-z0-9_']*/), $.identifier),
        alias(token.immediate(/[A-Z][A-Za-z0-9_']*/), $.constructor),
        alias(token.immediate(new RegExp(`[${SYMBOL}\\-]+`)), $.operator),
      ),
    ),

    // A field of a record, as in user.name or _.name.
    accessor: _ => /\.[a-z_][A-Za-z0-9_']*/,

    // A function in back quotes, which acts as an operator, as in `div`.
    infix: _ => /`([A-Z][A-Za-z0-9_']*\.)*[A-Za-z_][A-Za-z0-9_']*`/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that -- in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    // An escape sequence. A string goes on to the next line with a backslash
    // before the line break and a backslash after the indentation.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]+/,
      /\\\s+\\/,
      /\\[^\sx]/,
    ))),

    raw_string: _ => /"""([^"]|""?[^"])*""""*/,

    // A character in single quotes, as in 'a' or '\n'.
    char: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // An integer or a floating-point number, in base 10 or 16, with _
    // between digits. A dot is part of a number only before a digit, so that
    // 1..5 is a range.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /0x[0-9a-fA-F]+/,
    )),

    // An operator, such as + or >>=. Two dashes or more alone start a
    // comment, so an operator that starts with a dash holds another
    // character.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}][${SYMBOL}\\-]*`),
      new RegExp(`-+[${SYMBOL}][${SYMBOL}\\-]*`),
      '-',
    ),

    // A constructor, a type or a module, which starts with a capital letter.
    constructor: _ => /[A-Z][A-Za-z0-9_']*/,

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[a-z_][A-Za-z0-9_']*/,

    comment: _ => token(choice(
      new RegExp(`--+([^${SYMBOL}\\-\\n][^\\n]*)?`),
      /\{-([^\-]|-+[^\-}])*-+\}/,
    )),
  },
});
