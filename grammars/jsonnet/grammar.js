/**
 * @file A small grammar of Jsonnet
 * @license MIT
 */

// xo writes this grammar from the specification of Jsonnet, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each expression. A file is a list of items: keywords,
// names, selectors, calls, literals, operators and groups in parentheses,
// brackets or braces. The highlight query finds the parts of an object and a
// function from the order of the items, such as the name before a colon.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "local". The token identifier is the word of
// the grammar. true, false, null, self, super and $ are nodes of their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The visibility of a field, :, :: or :::, and the forms +:, +:: and +:::
// are anonymous nodes, so that the highlight query can find a field by them.
//
// The grammar needs no external scanner. A text block, ||| to |||, is one
// token. A comment is // or # to the end of the line, or /* ... */.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'assert', 'else', 'error', 'for', 'function', 'if', 'import', 'importbin',
  'importstr', 'in', 'local', 'tailstrict', 'then',
];

// The forms of the colon of a field.
const COLONS = [':', '::', ':::', '+:', '+::', '+:::'];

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
  name: 'jsonnet',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    document: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.selector,
      $.call,
      $.string,
      $.text_block,
      $.number,
      $.true,
      $.false,
      $.null,
      $.self,
      $.super,
      $.dollar,
      $.operator,
      ...COLONS,
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // An array, an array comprehension or a slice in brackets.
    array: $ => seq('[', elements($), ']'),

    // An object or an object comprehension in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a name or a call.
    selector: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double or single quotes, or a verbatim string, as in
    // @"C:\dir". The content has a precedence above the comment, so that //
    // in a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(token.immediate(prec(1, /[^"\\]+/)), $.escape_sequence)),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(token.immediate(prec(1, /[^'\\]+/)), $.escape_sequence)),
        token.immediate('\''),
      ),
      token(seq('@"', /([^"]|"")*/, '"')),
      token(seq('@\'', /([^']|'')*/, '\'')),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\["'\\\/bfnrt]/,
      /\\u[0-9a-fA-F]{4}/,
    ))),

    // A text block, from ||| to |||. The text can hold | and ||, but not |||.
    text_block: _ => token(seq(
      /\|\|\|-?/,
      /([^|]|\|[^|]|\|\|[^|])*/,
      '|||',
    )),

    number: _ => /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    self: _ => 'self',

    super: _ => 'super',

    // The root object, $.
    dollar: _ => '$',

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '<<', '>>', '&', '|', '^', '~', '!', '&&',
      '||', '<', '>', '<=', '>=', '==', '!=', '=',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      /#[^\n]*/,
      /\/\*[^*]*\*+([^/*][^*]*\*+)*\//,
    )),
  },
});
