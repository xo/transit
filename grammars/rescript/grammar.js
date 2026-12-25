/**
 * @file A small grammar of ReScript
 * @license MIT
 */

// xo writes this grammar from the manual of ReScript, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and expression. A source file
// is a list of items: keywords, names, constructors, qualified names,
// literals, operators, function calls, JSX tags and groups in parentheses,
// brackets or braces. A group holds its items in nodes element, one for
// each part between two commas. The highlight query finds the parts of a
// declaration from the order of the items, such as the name after let.
//
// Each reserved word is a node keyword, which holds an anonymous node with
// the name of the word, such as "let". An operator is a node operator. It
// holds an anonymous node for each operator that the highlight query needs,
// such as "=>".
//
// JSX is part of the language. A tag is an item of its own, so the grammar
// does not join an opening tag and its closing tag, and the children between
// them are items. The white space around a < tells a tag from an operator,
// as the formatter of ReScript writes it:
//
// 1. A < right after a name is an operator, as in array<int>.
// 2. Any other < with a name right after it starts a tag, as in <div>.
// 3. Any other < is an operator, as in a < b.
//
// A regular expression is a slash, a pattern on one line and a slash. The
// character after the first slash is not a space, so a / b / c holds two
// divisions.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */. A block comment can hold other block comments, to a
// depth of three.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'as', 'assert', 'async', 'await', 'catch', 'constraint', 'downto',
  'else', 'exception', 'external', 'for', 'if', 'in', 'include', 'lazy',
  'let', 'module', 'mutable', 'of', 'open', 'private', 'rec', 'switch', 'to',
  'try', 'type', 'unpack', 'when', 'while', 'with',
];

/**
 * Returns the pattern of a block comment that holds other block comments to
 * a depth of n. The text of a comment holds no start and no end of a
 * comment, except in the comments that it holds.
 *
 * @param {number} n
 */
function blockComment(n) {
  const unit = '[^*/]|\\*+[^*/]|/+[^*/]';
  const nested = n === 0 ? '' : `|/*${blockComment(n - 1)}`;
  return `/\\*(${unit}${nested})*\\*+/`;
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
  name: 'rescript',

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
      $._name,
      $.type_variable,
      $.variant,
      $.label,
      $.decorator,
      $.extension,
      $.member,
      $.call,
      $.string,
      $.template_string,
      $.char,
      $.regex,
      $.number,
      $.operator,
      ';',
      $.list,
      $.array,
      $.block,
      $.jsx_opening_tag,
      $.jsx_closing_tag,
    ),

    keyword: _ => choice(...KEYWORDS),

    boolean: _ => choice('true', 'false'),

    // A name, and the < of the type arguments right after it. The < has a
    // precedence above the other tokens, so that array<int> holds no tag.
    _name: $ => prec.right(seq(
      choice($.identifier, $.constructor, $.qualified),
      optional(alias(token.immediate(prec(2, '<')), $.operator)),
    )),

    // A group in parentheses, such as the parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, a record or a list{1, 2}.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // A qualified name, as in Belt.Array or Array.map. The module is the
    // part up to the last dot before a name.
    qualified: $ => seq(
      alias(/([A-Z][A-Za-z0-9_']*\.)+/, $.module),
      choice(
        alias(token.immediate(/[a-z_][A-Za-z0-9_']*/), $.identifier),
        alias(token.immediate(/[A-Z][A-Za-z0-9_']*/), $.constructor),
        alias(token.immediate(/\\"[^"\n]*"/), $.identifier),
      ),
    ),

    // The name after a dot, as in user.name. A dot alone comes in an object
    // type, as in {. "name": string}.
    member: $ => prec.right(seq('.', optional($._name))),

    call: $ => seq(
      field('name', choice($.identifier, $.constructor, $.qualified)),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A type variable, as in 'a.
    type_variable: _ => /'[A-Za-z_][A-Za-z0-9_']*/,

    // A polymorphic variant, as in #red, #"light blue" or #404.
    variant: _ => /#([A-Za-z_][A-Za-z0-9_']*|"[^"\n]*"|[0-9]+)/,

    // A label of an argument, as in ~name.
    label: _ => /~[a-z_][A-Za-z0-9_']*/,

    // A decorator, as in @module or @@warning. Its arguments are the next
    // group.
    decorator: _ => /@@?[A-Za-z_][A-Za-z0-9_.]*/,

    // An extension point, as in %raw or %%raw. Its argument is the next
    // group.
    extension: _ => /%%?[A-Za-z_][A-Za-z0-9_.]*/,

    // A string in double quotes, which can span lines.
    string: $ => seq(
      '"',
      repeat(choice(
        alias(token.immediate(prec(1, /[^"\\]+/)), $.string_fragment),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    // A string in back quotes, with substitutions ${ ... }. The text has a
    // precedence above the comment, so that // in it stays text.
    template_string: $ => seq(
      '`',
      repeat(choice(
        alias(token.immediate(prec(1, /[^`\\$]+/)), $.string_fragment),
        alias(token.immediate(prec(1, '$')), $.string_fragment),
        $.escape_sequence,
        $.template_substitution,
      )),
      token.immediate('`'),
    ),

    template_substitution: $ => seq(
      token.immediate(prec(2, '${')),
      optional($.element),
      '}',
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[0-9]{3}/,
      /\\[^0-9]/,
      /\\[0-9]/,
    ))),

    // A character in single quotes. It has a precedence above the type
    // variable, because the text 'a' also matches a type variable.
    char: _ => token(prec(1, /'([^'\\\n]|\\[^\n][^'\n]*)'/)),

    // A regular expression, as in /[a-z]+/g. The operator /. of a division
    // with a space after it does not start one.
    regex: _ => token(seq(
      '/',
      choice(/[^\s*/\\\[.]/, /\.[^\s/]/, /\\[^\n]/, /\[([^\]\\\n]|\\[^\n])*\]/),
      repeat(choice(/[^/\\\[\n]/, /\\[^\n]/, /\[([^\]\\\n]|\\[^\n])*\]/)),
      '/',
      /[a-z]*/,
    )),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits, and the suffix n of a bigint.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9_]+)?[nL]?/,
      /0[xX][0-9a-fA-F_]+n?/,
      /0[oO][0-7_]+n?/,
      /0[bB][01_]+n?/,
    )),

    // The highlight query finds the first operators by their anonymous
    // nodes.
    operator: _ => choice(
      '=', ':', '|', '=>', '->', '?', '<',
      token(choice(
        '+', '-', '*', '/', '%', '**', '+.', '-.', '*.', '/.', '++', '==',
        '===', '!=', '!==', '>', '<=', '>=', '&&', '||', '!', '??', ':=',
        '|>', '..', '...', '&', '^', '&&&', '|||', '^^^', '~', '~~~', '<<',
        '>>', '>>>', ':>', '#',
      )),
    ),

    // An opening tag of JSX, as in <div className="a">, or a tag that
    // closes itself, as in <Input value />. The tag <> has no name.
    jsx_opening_tag: $ => choice(
      '<>',
      seq(
        '<',
        field('name', $._jsx_tag_name),
        repeat(choice($.jsx_attribute, $.block)),
        choice('>', '/>'),
      ),
    ),

    jsx_closing_tag: $ => seq(
      '</',
      optional(field('name', $._jsx_tag_name)),
      '>',
    ),

    _jsx_tag_name: $ => alias(
      token.immediate(prec(1, /[A-Za-z_][A-Za-z0-9_'.\-]*/)),
      $.tag_name,
    ),

    // An attribute with a value, or a name alone, as in <Input value />. A ?
    // before the name or the value marks an optional value.
    jsx_attribute: $ => prec.right(seq(
      optional(alias('?', $.operator)),
      field('name', alias(
        choice($.identifier, $.keyword, $._hyphenated_name),
        $.attribute_name,
      )),
      optional(seq(
        alias('=', $.operator),
        optional(alias('?', $.operator)),
        $._jsx_value,
      )),
    )),

    // A name with a hyphen, as in data-id or aria-label.
    _hyphenated_name: _ => /[a-z]+(-[A-Za-z0-9_]+)+/,

    // The value of an attribute, with the members after it, as in
    // value=state.name.
    _jsx_value: $ => prec.right(seq(
      choice(
        $.boolean,
        $.identifier,
        $.constructor,
        $.qualified,
        $.variant,
        $.call,
        $.string,
        $.template_string,
        $.number,
        $.extension,
        $.list,
        $.array,
        $.block,
      ),
      repeat(alias($._jsx_member, $.member)),
    )),

    _jsx_member: $ => seq('.', choice($.identifier, $.qualified)),

    // A constructor, a type or a module, which starts with a capital letter.
    constructor: _ => /[A-Z][A-Za-z0-9_']*/,

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text. A name can
    // be any text in quotes after a backslash, as in \"my-name".
    identifier: _ => token(choice(
      /[a-z_][A-Za-z0-9_']*/,
      /\\"[^"\n]*"/,
    )),

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      new RegExp(blockComment(3)),
    )),
  },
});
