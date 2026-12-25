/**
 * @file A small grammar of the templates of Go
 * @license MIT
 */

// xo writes this grammar from the documentation of the package text/template
// of Go, for the code blocks of Markdown (D145). It copies no grammar of
// another project. It reads the templates of text/template, of html/template
// and of Helm.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, actions in {{ }} and comments in {{/* */}}. The
// grammar does not match an action, such as {{ if }}, with its {{ end }}.
//
// The language of the text is not in the template. The injection query
// injections.scm gives the text to the grammar htmllite as one document. The
// query injections-yaml.scm gives it to the grammar yaml, for a chart of
// Helm. So the text keeps its white space, because YAML needs its
// indentation.
//
// The grammar does not read the form of each action. An action holds a list
// of items: keywords, names of functions, variables, fields, literals,
// operators and groups in parentheses. The highlight query finds the parts
// from the order of the items.
//
// Each keyword is a node keyword, which holds an anonymous node with the name
// of the keyword, such as "range". The token identifier is the word of the
// grammar.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'block', 'break', 'continue', 'define', 'else', 'end', 'if', 'range',
  'template', 'with',
];

// The first character of a name.
const LETTER = 'A-Za-z_\\u00aa-\\uffff';

module.exports = grammar({
  name: 'gotemplate',

  extras: _ => [/\s/],

  word: $ => $.identifier,

  rules: {
    template: $ => repeat(choice(
      $.text,
      alias($._space, $.text),
      alias($._brace, $.text),
      $.comment,
      $.action,
    )),

    // The text between the actions.
    text: _ => token(repeat1(choice(/[^{]/, /\{[^{]/))),

    // The white space at the start of a text. The precedence makes it win
    // over the white space of extras, so that no white space of the text is
    // lost.
    _space: _ => token(prec(1, /\s+/)),

    // A { right before an action or at the end of the file.
    _brace: _ => '{',

    // A comment, such as {{/* a */}} or {{- /* a */ -}}.
    comment: _ => token(
      /\{\{-?\s*\/\*([^*]|\*+[^*\/])*\*+\/\s*-?\}\}/,
    ),

    action: $ => seq(
      choice('{{', '{{-'),
      repeat($._item),
      choice('}}', '-}}'),
    ),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.variable,
      $.field,
      $.dot,
      $.string,
      $.raw_string,
      $.rune,
      $.number,
      $.list,
      ':=',
      '=',
      '|',
      ',',
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, as in (index .Items 0).
    list: $ => seq('(', repeat($._item), ')'),

    // The value of the cursor, as in {{ . }}.
    dot: _ => '.',

    // A field, a method or a key of a map, as in .Name. The path .User.Name
    // is two fields.
    field: $ => seq(
      '.',
      alias($._field_name, $.identifier),
    ),

    _field_name: _ => token.immediate(
      new RegExp(`[${LETTER}][${LETTER}0-9]*`),
    ),

    // A variable, such as $item. The variable $ is the data of the template.
    variable: _ => new RegExp(`\\$([${LETTER}][${LETTER}0-9]*)?`),

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(/\\([0-7]{3}|x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|[^\n])/),

    raw_string: _ => /`[^`]*`/,

    rune: _ => /'([^'\\\n]|\\[^\n][^'\\\n]*)'/,

    number: _ => token(choice(
      /[+-]?[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9]+)?i?/,
      /[+-]?0[xX][0-9a-fA-F_]+/,
      /[+-]?0[oObB][0-7_]+/,
    )),

    identifier: _ => new RegExp(`[${LETTER}][${LETTER}0-9]*`),
  },
});
