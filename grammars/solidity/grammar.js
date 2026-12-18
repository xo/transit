/**
 * @file A small grammar of Solidity
 * @license MIT
 */

// xo writes this grammar from the documentation of Solidity, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each declaration and statement. A source unit
// is a list of items: keywords, names, selectors, calls, literals,
// operators and groups in parentheses, brackets or braces. The highlight
// query finds the parts of a declaration from the order of the items, such
// as the name after contract or function.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "contract". The token identifier is the word
// of the grammar. The elementary types, such as uint256 and bytes32, are
// identifiers, because their names follow a pattern, and the highlight
// query finds them by their names. The units of a number, such as ether and
// days, are a node unit.
//
// A pragma is the keyword pragma, a name and the rest of the directive up to
// the semicolon, such as ^0.8.20.
//
// The grammar reads an assembly block with the same items, so the
// operators of Yul, such as :=, and the words let and leave are in the
// grammar too.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */. A NatSpec comment is /// to the end of the line, or
// /** ... */.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'anonymous', 'as', 'assembly', 'break', 'calldata', 'case',
  'catch', 'constant', 'constructor', 'continue', 'contract', 'default',
  'delete', 'do', 'else', 'emit', 'enum', 'error', 'event', 'external',
  'fallback', 'for', 'from', 'function', 'global', 'if', 'immutable',
  'import', 'indexed', 'interface', 'internal', 'is', 'leave', 'let',
  'library', 'mapping', 'memory', 'modifier', 'new', 'override', 'payable',
  'private', 'public', 'pure', 'receive', 'return', 'returns', 'storage',
  'struct', 'switch', 'transient', 'try', 'type', 'unchecked', 'using',
  'view', 'virtual', 'while',
];

// The units of a number.
const UNITS = [
  'wei', 'gwei', 'ether', 'seconds', 'minutes', 'hours', 'days', 'weeks',
  'years',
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

/**
 * Returns a string in the quote q, with a node for each escape sequence.
 * The content has a precedence above the comment, so that // in a string is
 * not a comment.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} q
 */
function quoted($, q) {
  return seq(
    q,
    repeat(choice(
      token.immediate(prec(1, new RegExp(`[^${q}\\\\\\n]+`))),
      $.escape_sequence,
    )),
    token.immediate(q),
  );
}

module.exports = grammar({
  name: 'solidity',

  extras: $ => [
    /\s/,
    $.comment,
    $.doc_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_unit: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.pragma,
      $.keyword,
      $.identifier,
      $.selector,
      $.call,
      $.string,
      $.hex_string,
      $.unicode_string,
      $.number,
      $.unit,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    unit: _ => choice(...UNITS),

    // A pragma, as in pragma solidity ^0.8.20;.
    pragma: $ => seq(
      'pragma',
      field('name', $.identifier),
      optional(field('value', alias(/[^;\s][^;]*/, $.version))),
    ),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the length of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as the body of a contract or a block.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a name or a call.
    selector: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    string: $ => choice(quoted($, '"'), quoted($, '\'')),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[\\'"nrtbfv0\n]/,
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
    ))),

    // A string of hex digits, as in hex"00ff".
    hex_string: _ => /hex("[0-9a-fA-F_]*"|'[0-9a-fA-F_]*')/,

    // A string of Unicode text, as in unicode"Hello 😃".
    unicode_string: _ => /unicode("([^"\\\n]|\\.)*"|'([^'\\\n]|\\.)*')/,

    // An integer or a decimal number, with _ between two digits, or a
    // number in hex, such as an address.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE]-?[0-9][0-9_]*)?/,
      /\.[0-9][0-9_]*([eE]-?[0-9][0-9_]*)?/,
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '**', '&', '|', '^', '~', '!', '<<', '>>',
      '>>>', '&&', '||', '==', '!=', '<', '>', '<=', '>=', '=', '+=', '-=',
      '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '++', '--',
      '?', '=>', '->', ':=',
    )),

    identifier: _ => /[A-Za-z_$][A-Za-z0-9_$]*/,

    // A comment, // to the end of the line or /* ... */. A comment that
    // starts with //// is not a NatSpec comment, and neither is /**/.
    comment: _ => token(choice(
      seq('//', optional(seq(/[^\/\n]/, /[^\n]*/))),
      seq('////', /[^\n]*/),
      seq('/*', choice('*/', seq(/[^*]/, /[^*]*\*+([^/*][^*]*\*+)*/, '/'))),
    )),

    // A NatSpec comment, /// to the end of the line or /** ... */.
    doc_comment: _ => token(choice(
      seq('///', optional(seq(/[^\/\n]/, /[^\n]*/))),
      seq('/**', /([^*\/][^*]*)?\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
