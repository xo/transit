/**
 * @file A small grammar of Bicep
 * @license MIT
 */

// xo writes this grammar from the documentation of Azure Bicep, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It does
// not read the form of each expression. A file is a list of items:
// declarations, decorators, keywords, names, selectors, calls, literals,
// operators and groups in parentheses, brackets or braces. A line break is
// white space. The highlight query finds the parts of an object from the
// order of the items, such as the name before a colon.
//
// Bicep reserves almost no word, so param, type or output can also be the
// name of a property. Such a word starts a declaration only when a name or a
// string comes after it, at the top of the file. In any other place it is an
// identifier. In a body, only resource starts a declaration.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "param". The token identifier is the word of
// the grammar. true, false and null are nodes of their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. Line breaks also
// separate the parts of a group, and such parts are in one element.
//
// The sign ? right after an item, as in string?, is an operator. The sign ?
// after a space is an anonymous node, because it starts a conditional
// expression. So the highlight query can find the name between ? and :.
//
// The grammar needs no external scanner. A string has a rule for each kind
// of quote, with a node for each escape sequence and each interpolation.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords that come before the name of a declaration.
const DECLARATIONS = [
  'assert', 'func', 'metadata', 'module', 'output', 'param', 'resource',
  'type', 'var',
];

// The keywords that come before the path of a file or of an extension.
const IMPORTS = ['extends', 'extension', 'import', 'provider', 'using'];

// The keywords inside a declaration or an expression.
const KEYWORDS = ['as', 'existing', 'for', 'from', 'if', 'in', 'with'];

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
 * Returns a string with interpolations.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} open the start of the string
 * @param {RuleOrLiteral[]} parts the parts of its content
 * @param {string} interpolation the start of an interpolation
 * @param {string} close the end of the string
 */
function template($, open, parts, interpolation, close) {
  return seq(
    open,
    repeat(choice(
      ...parts,
      alias($[interpolation], $.interpolation),
    )),
    token.immediate(close),
  );
}

module.exports = grammar({
  name: 'bicep',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice(
      $._item,
      $.declaration,
      $.import,
      $._target_scope,
      alias($._soft_keyword, $.identifier),
      ',',
    )),

    _item: $ => choice(
      $.directive,
      $.decorator,
      $.keyword,
      $.identifier,
      $.selector,
      $.call,
      $.string,
      $.number,
      $.true,
      $.false,
      $.null,
      $.operator,
      '=',
      '=>',
      '?',
      ':',
      $.list,
      $.array,
      $.object,
    ),

    // param name, var name, resource name and the other declarations. The
    // name of a function holds its parameters, as in func f(a string).
    declaration: $ => prec(1, seq(
      alias($._declaration_keyword, $.keyword),
      field('name', $._name),
    )),

    _declaration_keyword: _ => prec(1, choice(...DECLARATIONS)),

    // The start of using 'main.bicep', import * as x from 'y.bicep' and the
    // other statements that name a file.
    import: $ => prec(1, seq(
      alias($._import_keyword, $.keyword),
      field('path', choice($.string, $.identifier, $.object, '*')),
    )),

    _import_keyword: _ => prec(1, choice(...IMPORTS)),

    _target_scope: $ => alias($._scope_keyword, $.keyword),

    _scope_keyword: _ => 'targetScope',

    // A word of a declaration that is a usual name in this place.
    _soft_keyword: _ => prec(-1, choice(...DECLARATIONS, ...IMPORTS)),

    _name: $ => choice(
      $.identifier,
      $.call,
      alias($._soft_keyword, $.identifier),
      alias($.keyword, $.identifier),
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a lambda.
    list: $ => seq('(', elements($), ')'),

    // An array, a loop or an index in brackets.
    array: $ => seq('[', elements($), ']'),

    // An object or an object type in braces.
    object: $ => seq('{', elements($), '}'),

    // A word such as param is not a keyword in a group.
    element: $ => repeat1(choice(
      $._item,
      alias($._nested_declaration, $.declaration),
      alias('resource', $.identifier),
    )),

    // A child resource in the body of a resource.
    _nested_declaration: $ => prec(1, seq(
      alias($._resource_keyword, $.keyword),
      field('name', $.identifier),
    )),

    _resource_keyword: _ => prec(1, 'resource'),

    // The part after a dot or after ::, a name or a call.
    selector: $ => seq(
      choice('.', '.?', '::'),
      choice($.identifier, $.call, alias($.keyword, $.identifier)),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A decorator, as in @description('text') or @sys.secure().
    decorator: $ => prec.right(seq(
      '@',
      optional(seq(alias($.identifier, $.namespace), '.')),
      choice($.identifier, $.call),
    )),

    // The content has a precedence above the comment, so that // in a string
    // is not a comment. A string in three quotes has no escape sequence. It
    // has an interpolation only when one or two $ come before it.
    string: $ => choice(
      template($, '\'', [
        token.immediate(prec(1, /[^'\\$\n]+/)),
        token.immediate(prec(1, '$')),
        $.escape_sequence,
        $._backslash,
      ], '_interpolation', '\''),
      template($, '$\'\'\'', [
        token.immediate(prec(1, /[^'$]+/)),
        token.immediate(/'/),
        token.immediate(prec(1, '$')),
      ], '_interpolation', '\'\'\''),
      template($, '$$\'\'\'', [
        token.immediate(prec(1, /[^'$]+/)),
        token.immediate(/'/),
        token.immediate(prec(1, '$')),
      ], '_double_interpolation', '\'\'\''),
      token(/'''([^']|'[^']|''[^'])*'''+/),
    ),

    _interpolation: $ => seq(
      token.immediate(prec(1, '${')),
      elements($),
      '}',
    ),

    _double_interpolation: $ => seq(
      alias(token.immediate(prec(1, '$${')), '${'),
      elements($),
      '}',
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[\\'nrt$]/,
      /\\u\{[0-9a-fA-F]+\}/,
    ))),

    // A backslash that starts no escape sequence is an error in Bicep. The
    // grammar reads it as a part of the string.
    _backslash: _ => token.immediate(/\\/),

    number: _ => /[0-9]+/,

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    operator: _ => choice(
      token(choice(
        '+', '-', '*', '/', '%', '<', '<=', '>', '>=', '==', '!=', '=~',
        '!~', '&&', '||', '??', '!', '|', '...',
      )),
      token.immediate('?'),
    ),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // A directive for the linter, as in #disable-next-line no-unused-params.
    directive: _ => token(prec(1, /#[a-z][^\n]*/)),

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      /\/\*[^*]*\*+([^/*][^*]*\*+)*\//,
    )),
  },
});
