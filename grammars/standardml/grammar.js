/**
 * @file A small grammar of Standard ML
 * @license MIT
 */

// xo writes this grammar from the Definition of Standard ML (Revised) and
// from the documents of its Basis Library, for the code blocks of Markdown
// (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression. A source file
// is a list of items: keywords, names, constructors, qualified names,
// record selectors, literals, operators and groups in parentheses, brackets
// or braces. A line break is white space, and ; is an item. The highlight
// query finds the parts of a declaration from the order of the items, such
// as the name after fun or datatype.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "val". The token identifier is the word of
// the grammar. An operator is a node operator. It holds an anonymous node
// for each reserved operator, such as "=>" or "|".
//
// Standard ML does not tell a constructor from a variable by its form. By
// convention, a constructor and a structure start with a capital letter, so
// such a name is a node constructor. A qualified name is a node qualified,
// which holds a node module for its prefix, such as List., and the name
// after it.
//
// The grammar needs no external scanner. A comment (* ... *) can hold other
// comments, to a depth of three.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstype', 'and', 'andalso', 'as', 'case', 'datatype', 'do', 'else', 'end',
  'eqtype', 'exception', 'fn', 'fun', 'functor', 'handle', 'if', 'in',
  'include', 'infix', 'infixr', 'let', 'local', 'nonfix', 'of', 'op', 'open',
  'orelse', 'raise', 'rec', 'sharing', 'sig', 'signature', 'struct',
  'structure', 'then', 'type', 'val', 'where', 'while', 'with', 'withtype',
];

// The operators that the language reserves. The highlight query finds them
// by their anonymous nodes.
const RESERVED = [':', ':>', '|', '=', '=>', '->', '#', '...', '.'];

// The characters of an operator.
const SYMBOL = '!%&$#+\\-/:<=>?@\\\\~`^|*';

/**
 * Returns the pattern of a comment that holds other comments to the given
 * depth.
 *
 * @param {number} depth
 */
function comment(depth) {
  // A part of the comment that does not open or close a comment.
  const plain = '[^(*]|\\(+[^(*]|\\*+(\\(+[^(*]|[^()*])';
  const inner = depth > 1 ? `|\\**\\(*${comment(depth - 1)}` : '';
  return `\\(\\*(${plain}${inner})*\\*+\\)`;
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
  name: 'standardml',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.qualified,
      $.constructor,
      $.identifier,
      $.type_variable,
      $.selector,
      $.string,
      $.char,
      $.number,
      $.boolean,
      $.operator,
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as a tuple or a sequence (a; b).
    list: $ => seq('(', elements($), ')'),

    // A list in brackets. A vector #[a, b] is the operator # and a list.
    array: $ => seq('[', elements($), ']'),

    // A record, a record pattern or a record type in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A qualified name, as in List.map, Map.Key.ord_key or Int.+. The
    // module is the part up to the last dot.
    qualified: $ => seq(
      alias(/([A-Za-z][A-Za-z0-9_']*\.)+/, $.module),
      choice(
        alias(token.immediate(/[a-z_][A-Za-z0-9_']*/), $.identifier),
        alias(token.immediate(/[A-Z][A-Za-z0-9_']*/), $.constructor),
        alias(token.immediate(new RegExp(`[${SYMBOL}]+`)), $.operator),
      ),
    ),

    // A type variable, as in 'a, or ''a for a type with equality.
    type_variable: _ => /'+[A-Za-z0-9_][A-Za-z0-9_']*/,

    // The function that gives a field of a record or a tuple, as in #name
    // or #1.
    selector: _ => /#[ \t]*[A-Za-z0-9][A-Za-z0-9_']*/,

    // A string in double quotes. The content has a precedence above the
    // comment, so that (* in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    // An escape sequence. A backslash, white space and a backslash join the
    // parts of a string on two lines.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[^\s\^u0-9]/,
      /\\\^[@-_]/,
      /\\[0-9]{3}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\\s+\\/,
    ))),

    // A character, as in #"a" or #"\n".
    char: _ => /#"([^"\\\n]|\\[^\s\^0-9]|\\u[0-9a-fA-F]{4}|\\\^[@-_]|\\[0-9]{3})*"/,

    // An integer, a word or a real number. A tilde is the minus sign, as in
    // ~1 or 1.5E~3.
    number: _ => token(prec(1, choice(
      /~?[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE]~?[0-9]+)?/,
      /~?0x[0-9a-fA-F][0-9a-fA-F_]*/,
      /~?0b[01][01_]*/,
      /0w[0-9][0-9_]*/,
      /0wx[0-9a-fA-F][0-9a-fA-F_]*/,
      /0wb[01][01_]*/,
    ))),

    boolean: _ => choice('true', 'false'),

    // An operator, such as + or ::.
    operator: _ => choice(
      ...RESERVED,
      new RegExp(`[${SYMBOL}]+`),
    ),

    // A constructor, a structure or a signature, which starts with a capital
    // letter by convention.
    constructor: _ => /[A-Z][A-Za-z0-9_']*/,

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the same
    // text. A name that starts with _, such as _import, is a form of MLton.
    identifier: _ => /[a-z_][A-Za-z0-9_']*/,

    comment: _ => token(new RegExp(comment(3))),
  },
});
