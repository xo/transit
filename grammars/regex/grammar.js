/**
 * @file A small grammar of regular expressions
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It reads
// the common syntax of the regular expressions of Perl, PCRE, Python,
// JavaScript, Java, .NET and Go. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// pattern is a list of items: characters, escapes, character sets, groups,
// quantifiers, anchors and the operator | of an alternation. A quantifier
// is an item after the item that it repeats, and an alternation is not a
// node. A group holds its items, so that the brackets of a group match.
//
// A line break is white space, so a code block can hold one pattern on each
// line. Other white space is a character of the pattern.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The escapes that stand for one character, such as \n, \x41 and \u00e9.
// The last form takes any other character, such as \. or \k.
const ESCAPE = choice(
  /x[0-9a-fA-F]{2}/,
  /x\{[0-9a-fA-F]+\}/,
  /u[0-9a-fA-F]{4}/,
  /u\{[0-9a-fA-F]+\}/,
  /c[A-Za-z]/,
  /0[0-7]{0,2}/,
  /o\{[0-7]+\}/,
  /[^\r\n]/,
);

module.exports = grammar({
  name: 'regex',

  extras: _ => [
    /\r?\n/,
  ],

  rules: {
    pattern: $ => repeat($._item),

    _item: $ => choice(
      $.pattern_character,
      $.any_character,
      $.escape_sequence,
      $.character_class_escape,
      $.unicode_property,
      $.assertion,
      $.anchor,
      $.backreference,
      $.character_class,
      $.group,
      $.flags_group,
      $.comment,
      $.quantifier,
      $.alternation,
    ),

    // A character that stands for itself. ] { and } stand for themselves
    // where they do not close a set or make a quantifier.
    pattern_character: _ => /[^\\^$.|?*+()\[\r\n]/,

    any_character: _ => '.',

    escape_sequence: _ => token(seq('\\', ESCAPE)),

    // A class of characters, such as \d, \w and \s.
    character_class_escape: _ => token(prec(1, /\\[dDwWsShHvVRNX]/)),

    // A class of Unicode, such as \p{L}, \pL and \P{Greek}.
    unicode_property: _ => token(prec(1, /\\[pP]([A-Za-z]|\{[^}\r\n]*\})/)),

    // An assertion of a boundary, such as \b, or of the start or the end of
    // the input, such as \A and \z.
    assertion: _ => token(prec(1, /\\[bBAzZG]/)),

    anchor: _ => choice('^', '$'),

    // A reference to a group, by its number or by its name, such as \1,
    // \k<name>, \g{-1} and (?P=name).
    backreference: $ => choice(
      token(prec(1, /\\[1-9][0-9]*/)),
      token(prec(1, /\\g-?[0-9]+/)),
      token(prec(1, /\\g\{-?[0-9]+\}/)),
      seq(
        choice('\\k<', '\\g<'),
        $.group_name,
        '>',
      ),
      seq(
        choice('\\k\'', '\\g\''),
        $.group_name,
        '\'',
      ),
      seq(
        choice('\\k{', '\\g{'),
        $.group_name,
        '}',
      ),
      seq(
        choice('(?P=', '(?P>', '(?&'),
        $.group_name,
        ')',
      ),
    ),

    // A set of characters in brackets, such as [a-z_] or [^0-9].
    character_class: $ => seq(
      '[',
      optional('^'),
      repeat(choice(
        $.class_range,
        $._class_atom,
        '-',
      )),
      ']',
    ),

    // A range, such as a-z. A - at the end of a set, as in [a-], is a range
    // with no end, because the grammar does not look ahead.
    class_range: $ => prec.right(1, seq(
      $._class_atom,
      '-',
      optional($._class_atom),
    )),

    _class_atom: $ => choice(
      alias($.class_character, $.pattern_character),
      $.escape_sequence,
      $.character_class_escape,
      $.unicode_property,
      $.posix_class,
    ),

    class_character: _ => /[^\\\]\r\n-]/,

    // A class of POSIX in a set, such as [:alpha:].
    posix_class: _ => token(prec(1, /\[:\^?[a-z]+:\]/)),

    // A group: a capturing group, a group with a name, a group that does
    // not capture, a lookahead, a lookbehind, an atomic group or a group
    // that resets the numbers of its branches.
    group: $ => seq(
      choice(
        '(',
        '(?:',
        '(?=',
        '(?!',
        '(?<=',
        '(?<!',
        '(?>',
        '(?|',
        seq(choice('(?<', '(?P<'), $.group_name, '>'),
        seq('(?\'', $.group_name, '\''),
      ),
      repeat($._item),
      ')',
    ),

    group_name: _ => /[A-Za-z_][A-Za-z0-9_]*/,

    // Flags, such as (?i), (?im-sx) and (?i:...).
    flags_group: $ => seq(
      '(?',
      $.flags,
      choice(
        ')',
        seq(':', repeat($._item), ')'),
      ),
    ),

    flags: _ => /\^?[a-zA-Z]+(-[a-zA-Z]*)?|-[a-zA-Z]+/,

    comment: _ => token(prec(1, /\(\?#[^)]*\)/)),

    // A quantifier, such as *, +?, {2,} or {1,3}+. The ? after a quantifier
    // makes it lazy, and the + makes it possessive.
    quantifier: _ => token(seq(
      choice(
        '*',
        '+',
        '?',
        /\{[0-9]+(,[0-9]*)?\}/,
        /\{,[0-9]+\}/,
      ),
      optional(choice('?', '+')),
    )),

    alternation: _ => '|',
  },
});
