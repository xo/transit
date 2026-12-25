/**
 * @file A small grammar of CUE
 * @license MIT
 */

// xo writes this grammar from the specification of the CUE language, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each expression. A file is a list of items: keywords,
// names, selectors, calls, attributes, literals, operators and groups in
// parentheses, brackets or braces. A line break is white space, so the
// grammar does not read the comma that CUE adds at the end of a line. The
// highlight query finds a field from the order of the items, such as the
// name before a colon.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "for". The token identifier is the word of
// the grammar. A name that starts with # or _# is an identifier too. The
// words package and import are keywords only at the top of the file and only
// before the name or the path that they need. true, false, null, _ and _|_
// are nodes of their own.
//
// The signs :, ?: and !: of a field are anonymous nodes, so that the
// highlight query can find a field by them.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A string has a rule for each kind
// of quote, with no # or with one # around it. A string with two # around it
// is one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = ['else', 'for', 'if', 'in', 'let'];

// The signs after the name of a field.
const COLONS = [':', '?:', '!:'];

// The kinds of quote.
const QUOTES = ['"', '\'', '"""', '\'\'\''];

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
 * Returns a string between quotes q, with the sign # around it when hash is
 * #. The sign # also comes after the backslash of each escape sequence.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} q
 * @param {string} hash
 */
function quoted($, q, hash) {
  // Only a string in three quotes holds a line break.
  const content = new RegExp(`[^\\\\${q[0]}${q.length === 1 ? '\\n' : ''}]+`);
  const parts = [
    token.immediate(prec(1, content)),
    alias(hash ? $._raw_escape : $._escape, $.escape_sequence),
    alias(hash ? $._raw_interpolation : $._interpolation, $.interpolation),
    token.immediate(/\\/),
  ];
  if (hash || q.length === 3) {
    parts.push(token.immediate(new RegExp(q[0])));
  }
  return seq(hash + q, repeat(choice(...parts)), token.immediate(q + hash));
}

/**
 * Returns the escape sequences that start with the text start.
 *
 * @param {string} start
 */
function escape(start) {
  return token.immediate(prec(1, choice(
    new RegExp(`${start}[abfnrtv/\\\\'"]`),
    new RegExp(`${start}[0-7]{3}`),
    new RegExp(`${start}x[0-9a-fA-F]{2}`),
    new RegExp(`${start}u[0-9a-fA-F]{4}`),
    new RegExp(`${start}U[0-9a-fA-F]{8}`),
    new RegExp(`${start}[ \\t]*\\r?\\n`),
  )));
}

module.exports = grammar({
  name: 'cue',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice(
      $._item,
      $.package_clause,
      $.import_declaration,
      alias(choice('package', 'import'), $.identifier),
      ',',
    )),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.selector,
      $.call,
      $.attribute,
      $.string,
      $.number,
      $.true,
      $.false,
      $.null,
      $.top,
      $.bottom,
      $.operator,
      '=',
      '?',
      ...COLONS,
      $.list,
      $.array,
      $.object,
    ),

    package_clause: $ => prec(1, seq(
      alias($._package, $.keyword),
      field('name', $.identifier),
    )),

    // import "strings", import s "strings" or import ( ... ).
    import_declaration: $ => prec(1, seq(
      alias($._import, $.keyword),
      choice(
        $.import_spec,
        seq('(', repeat(seq($.import_spec, optional(','))), ')'),
      ),
    )),

    _package: _ => prec(1, 'package'),

    _import: _ => prec(1, 'import'),

    import_spec: $ => seq(
      optional(field('name', $.identifier)),
      field('path', $.string),
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses.
    list: $ => seq('(', elements($), ')'),

    // A list, an index, a slice or a pattern of labels in brackets.
    array: $ => seq('[', elements($), ']'),

    // A struct in braces.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The part after a dot: a name, a string or a call.
    selector: $ => seq('.', choice(
      $.identifier,
      $.call,
      $.string,
      alias($.keyword, $.identifier),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An attribute, as in @go(Name,type=string). Its body is text, strings
    // and groups in parentheses.
    attribute: $ => seq(
      field('name', $.attribute_name),
      optional(seq(token.immediate('('), repeat($._attribute_part), ')')),
    ),

    attribute_name: _ => /@[A-Za-z_][A-Za-z0-9_.]*/,

    _attribute_part: $ => choice(
      alias($._attribute_text, $.text),
      $.string,
      $._attribute_group,
    ),

    _attribute_text: _ => /[^()"'#\s]+|#/,

    _attribute_group: $ => seq('(', repeat($._attribute_part), ')'),

    // The content of a string has a precedence above the comment, so that //
    // in a string is not a comment.
    string: $ => choice(
      ...QUOTES.map(q => quoted($, q, '')),
      ...QUOTES.map(q => quoted($, q, '#')),
      token(/##"([^"]|"[^#]|"#[^#])*"##/),
    ),

    _escape: _ => escape('\\\\'),

    _raw_escape: _ => escape('\\\\#'),

    // \( ... ), or \#( ... ) in a string with # around it.
    _interpolation: $ => seq(
      token.immediate(prec(1, '\\(')),
      elements($),
      ')',
    ),

    _raw_interpolation: $ => seq(
      token.immediate(prec(1, '\\#(')),
      elements($),
      ')',
    ),

    // A number can end with a multiplier, as in 1.5Gi.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+|[KMGTP]i?)?/,
      /[0-9][0-9_]*\.([eE][+-]?[0-9_]+)?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+|[KMGTP]i?)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0b[01_]+/,
      /0o[0-7_]+/,
    )),

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    // _ is every value.
    top: _ => '_',

    // _|_ is an error.
    bottom: _ => '_|_',

    operator: _ => token(choice(
      '+', '-', '*', '/', '&', '|', '&&', '||', '==', '!=', '=~', '!~', '<',
      '<=', '>', '>=', '!', '~', '...',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /(_?#)?[\p{L}_$][\p{L}\p{Nd}_$]*/,

    comment: _ => /\/\/[^\n]*/,
  },
});
