/**
 * @file A small grammar of the Velocity Template Language
 * @license MIT
 */

// xo writes this grammar from the user guide of Apache Velocity 2, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, directives such as #if ($a), references such as
// $user.name and ${user.name}, comments and raw blocks in #[[ ]]#. The
// grammar does not match a directive, such as #if, with its #end. The
// injection query gives the text to the grammar htmllite as one document.
//
// A # before a name that is not a directive of Velocity is a call of a macro
// only when a ( comes right after the name, as in #button("a"). Else it is
// text, as the color #fff. A $ that no name comes after is text, as in $(a).
//
// The part of a reference after a dot is a member only when a letter comes
// right after the dot. So the dot at the end of a sentence is text.
//
// The arguments of a directive hold a list of items: references, names,
// literals, operators and groups. A keyword, such as in or eq, is a name, and
// the highlight query knows it.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The directives that can have arguments.
const DIRECTIVES = [
  'set', 'if', 'elseif', 'foreach', 'include', 'parse', 'evaluate', 'define',
  'macro', 'break', 'stop',
];

// The directives that have no arguments.
const PLAIN_DIRECTIVES = ['else', 'end', 'return'];

/**
 * Returns the two forms of a directive, such as #if and #{if}.
 *
 * @param {string[]} names
 */
function directive(names) {
  return choice(...names.flatMap(name => [`#${name}`, `#{${name}}`]));
}

module.exports = grammar({
  name: 'velocity',

  extras: _ => [/\s/],

  word: $ => $._name,

  rules: {
    template: $ => repeat(choice(
      $.text,
      alias($._space, $.text),
      alias($._special_text, $.text),
      alias($._name, $.text),
      $.comment,
      $.raw_block,
      $.directive,
      $.reference,
    )),

    // The text between the tags.
    text: _ => token(repeat1(/[^$#\\]/)),

    // The white space at the start of a text. The precedence makes it win
    // over the white space of extras, so that no white space of the text is
    // lost.
    _space: _ => token(prec(1, /\s+/)),

    // A $ or a # that starts nothing, and a tag that a \ escapes, as in \$a.
    _special_text: _ => token(choice(
      '$', '#', '$!', '\\',
      /\\+[$#]!?\{?[A-Za-z_]*/,
      /#\{/,
    )),

    comment: _ => token(choice(
      /##[^\n]*/,
      /#\*([^*]|\*+[^*#])*\*+#/,
    )),

    // A block that Velocity does not read, such as #[[ $a ]]#.
    raw_block: $ => seq(
      '#[[',
      optional(alias($._raw_text, $.text)),
      ']]#',
    ),

    _raw_text: _ => token(/([^\]]|\][^\]]|\]\]+[^\]#])+/),

    directive: $ => choice(
      seq(
        alias($._directive, $.directive_name),
        optional(seq(alias($._open_spaced, '('), $._arguments)),
      ),
      alias($._plain_directive, $.directive_name),
      seq(
        alias($._name, $.macro_name),
        alias($._open, '('),
        $._arguments,
      ),
    ),

    _directive: _ => directive(DIRECTIVES),

    _plain_directive: _ => directive(PLAIN_DIRECTIVES),

    // The ( wins over the text, because it has a higher precedence. Spaces
    // can come before the ( of a directive of Velocity.
    _open: _ => token.immediate(prec(2, '(')),

    _open_spaced: _ => token.immediate(prec(2, /[ \t]*\(/)),

    _arguments: $ => seq(repeat($._item), ')'),

    // The name of a directive or of a macro, such as #if or #button. A macro
    // with a body has an @, as in #@box("a").
    _name: _ => /#@?[A-Za-z_][A-Za-z0-9_]*/,

    // A reference, such as $name, $!name, $user.name or ${user.name}. The !
    // makes a reference with no value print nothing.
    reference: $ => choice(
      prec.right(seq($.variable, repeat($._part))),
      seq(
        choice('${', '$!{'),
        repeat($._item),
        '}',
      ),
    ),

    variable: _ => /\$!?[A-Za-z_][A-Za-z0-9_]*/,

    // The parts of a reference after its name. The precedence makes them win
    // over the text. A ( right after the name itself is text, as in Velocity.
    _part: $ => choice(
      prec.right(seq($.member, optional($.arguments))),
      $.index,
    ),

    // The name of a property or of a method, with its dot.
    member: _ => token.immediate(prec(2, /\.[A-Za-z_][A-Za-z0-9_]*/)),

    // The arguments of a method.
    arguments: $ => seq(alias($._open, '('), $._arguments),

    index: $ => seq(
      alias(token.immediate(prec(2, '[')), '['),
      repeat($._item),
      ']',
    ),

    _item: $ => choice(
      $.reference,
      prec.right(seq(
        $.identifier,
        optional($.arguments),
        repeat($._part),
      )),
      $.string,
      $.number,
      $.operator,
      ',',
      ':',
      $.list,
      $.array,
      $.map,
    ),

    // A group in parentheses, as in ($a + 1).
    list: $ => seq('(', repeat($._item), ')'),

    // A list or a range, as in [1, 2] or [1..5].
    array: $ => seq('[', repeat($._item), ']'),

    // A map, as in {"a": 1}.
    map: $ => seq('{', repeat($._item), '}'),

    // A string in double quotes can hold references, as in "Hello $name".
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$]+/)),
          $.escape_sequence,
          alias($._string_reference, $.reference),
          token.immediate('$'),
        )),
        token.immediate('"'),
      ),
      token(/'([^'\\]|\\[\s\S])*'/),
    ),

    escape_sequence: _ => token.immediate(/\\[\s\S]/),

    _string_reference: $ => choice(
      prec.right(seq(
        alias($._immediate_variable, $.variable),
        repeat($._part),
      )),
      seq(
        choice(
          alias(token.immediate('${'), '${'),
          alias(token.immediate('$!{'), '$!{'),
        ),
        repeat($._item),
        '}',
      ),
    ),

    _immediate_variable: _ => token.immediate(/\$!?[A-Za-z_][A-Za-z0-9_]*/),

    number: _ => token(/[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/),

    operator: _ => token(choice(
      '=', '+', '-', '*', '/', '%', '==', '!=', '<', '>', '<=', '>=', '&&',
      '||', '!', '|', '..', '?',
    )),

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,
  },
});
