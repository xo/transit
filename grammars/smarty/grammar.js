/**
 * @file A small grammar of Smarty
 * @license MIT
 */

// xo writes this grammar from the documentation of Smarty 5, for the code
// blocks of Markdown (D145). It copies no grammar of another project. It
// has the shape of the grammar twig, but it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, tags in { } and comments in {* *}. The
// grammar does not match a tag, such as {if}, with its end, such as {/if}.
// The injection query gives the text to the grammar htmllite as one
// document.
//
// A { with white space or a } after it is text, as in Smarty. So most of
// the CSS and the JavaScript of a page is text.
//
// The grammar does not read the form of each tag. A tag holds a list of
// items: names, variables, the names of attributes, calls, members,
// modifiers, literals, operators and groups in parentheses or brackets. The
// highlight query finds the parts of a tag from the order of the items,
// such as the name of the tag first. A keyword, such as foreach or eq, is a
// name, and the highlight query knows it.
//
// The grammar needs no external scanner. A block {literal} ends at the first
// {/literal}, and a block {php} ends at the first {/php}.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns a token for the raw text of the block name: text that does not
 * hold {/name.
 *
 * @param {string} name
 */
function rawText(name) {
  // The part after {/: each letter of name in turn, or a character that
  // differs from it.
  let tail = '';
  for (let i = name.length - 1; i >= 0; i--) {
    const c = name[i];
    tail = i === name.length - 1 ? `[^${c}{]` : `([^${c}{]|${c}${tail})`;
  }
  return token(new RegExp(`([^{]|\\{+([^{/]|/${tail}))+`));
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
  name: 'smarty',

  extras: _ => [/\s/],

  word: $ => $.identifier,

  rules: {
    template: $ => repeat(choice(
      $.text,
      $.tag,
      $.literal_block,
      $.php_block,
      $.comment,
    )),

    // The text between the tags. A { with white space or a } after it is
    // text. The text does not start with white space.
    text: _ => token(seq(
      choice(/[^{\s]/, /\{[\s}]/),
      repeat(choice(/[^{]/, /\{[\s}]/)),
    )),

    // A block {literal}, which holds text that Smarty does not read.
    literal_block: $ => seq(
      alias('{literal}', $.block_tag),
      optional(alias($._literal_text, $.text)),
      alias('{/literal}', $.block_tag),
    ),

    _literal_text: _ => rawText('literal'),

    // A block {php} of Smarty 2 and 3. The injection query gives its text
    // to the grammar phplite.
    php_block: $ => seq(
      alias('{php}', $.block_tag),
      optional(alias($._php_text, $.raw_text)),
      alias('{/php}', $.block_tag),
    ),

    _php_text: _ => rawText('php'),

    // A tag, such as {$name}, {if $x}, {/if} or {include file="a.tpl"}. A
    // tag can hold another tag, as in {include file={$name}}.
    tag: $ => seq(
      '{',
      optional('/'),
      repeat(choice($._item, ',')),
      '}',
    ),

    _item: $ => choice(
      $.identifier,
      $.attribute,
      $.variable,
      $.config_variable,
      $.call,
      $.member,
      $.modifier,
      $.string,
      $.number,
      $.operator,
      '=',
      ':',
      ';',
      $.list,
      $.array,
      $.tag,
    ),

    // The name of an attribute of a tag, as in file="a.tpl".
    attribute: $ => prec(1, seq($.identifier, '=')),

    // A group in parentheses, as in ($a + 1).
    list: $ => seq('(', elements($), ')'),

    // An array, as in [1, 2], or an index, as in $items[0].
    array: $ => seq('[', elements($), ']'),

    element: $ => repeat1($._item),

    // The part after a dot, an arrow or two colons, as in $user.name,
    // $user->name(), Shop::VERSION or $items.$key. The @ gives a property
    // of a loop, as in $item@index.
    member: $ => seq(
      choice('.', '->', '?->', '::', '@'),
      choice($.identifier, $.call, $.variable, $.number, $.tag),
    ),

    // A modifier with its parameters after colons, as in $x|truncate:30.
    // An @ before the name gives it the whole array.
    modifier: $ => seq(
      '|',
      optional('@'),
      choice($.identifier, $.call),
    ),

    call: $ => seq(
      field('name', choice($.identifier, $.variable)),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes can hold variables, as in "Hello $name".
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$]+/)),
          $.escape_sequence,
          alias($._immediate_variable, $.variable),
          token.immediate('$'),
        )),
        token.immediate('"'),
      ),
      token(/'([^'\\]|\\(.|\n))*'/),
    ),

    escape_sequence: _ => token.immediate(/\\(.|\n)/),

    _immediate_variable: _ => token.immediate(/\$[A-Za-z_][A-Za-z0-9_]*/),

    // A variable. $$name is a variable whose name another one holds.
    variable: _ => /\$+[A-Za-z_][A-Za-z0-9_]*/,

    // A variable of a configuration file, as in {#title#}.
    config_variable: _ => /#[A-Za-z_][A-Za-z0-9_]*#/,

    number: _ => token(choice(
      /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '**', '++', '--', '==', '!=', '<>', '===',
      '!==', '<', '>', '<=', '>=', '<=>', '&&', '||', '!', '&', '^', '~',
      '?', '??', '?:', '=>', '+=', '-=', '*=', '/=', '.=', '%=', '..',
    )),

    // A name can hold a - between two letters, as in data-id=5.
    identifier: _ => /\\?[A-Za-z_][A-Za-z0-9_]*([-\\][A-Za-z0-9_]+)*/,

    comment: _ => token(/\{\*([^*]|\*+[^*}])*\*+\}/),
  },
});
