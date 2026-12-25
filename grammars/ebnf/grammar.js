/**
 * @file A small grammar of EBNF
 * @license MIT
 */

// xo writes this grammar from ISO/IEC 14977 and from the notation of the
// XML recommendation of W3C, for the code blocks of Markdown (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. One
// grammar reads the two notations and the mixed forms that documents use,
// such as BNF with <name> and the notation of the Go specification. A text
// is a list of items: names, literals, numbers, sets of characters,
// comments, operators and brackets. Brackets do not make a group, and a
// rule has no node. The highlight query finds a definition from the name
// before = or ::=.
//
// Some forms have two meanings, and the grammar tells them apart by their
// text:
//
// - A bracket is an option in ISO, as in [ sign ], and a set of characters
//   in W3C, as in [a-z]. It is a node char_set when it starts with ^ or
//   with a dash, when it holds a range of single characters, a backslash or
//   a code such as #x20, or when it holds only marks, as in [+-]. So [abc]
//   is an option.
// - A question mark is a suffix in W3C, as in a?, and it opens a special
//   sequence in ISO, as in ? any character ?. A question mark right after
//   an operand is a suffix. A special sequence holds a space after its
//   first question mark and before its last one.
// - A backslash is a character like the others in a literal, as in "\".
//   But "\"" is one literal, because many documents write it.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// One character of a set, or a code such as #x20 or \n. A set in an ISO
// option holds no space and no quote, so a set cannot hold them here.
const CHAR = '(#x[0-9a-fA-F]+|\\\\[^\\s]|[^\\s\\]\\["\'`\\\\#|,])';

// A mark, which is not a part of a name or of an ISO option.
const MARK = '([^\\sA-Za-z0-9_\\]\\["\'`\\\\<{}()?|,;\\u0080-\\uFFFF]|\\\\[^\\s])';

// A letter of any script, a digit or an underscore.
const WORD = '[A-Za-z0-9_\\u00C0-\\u1FFF\\u3040-\\uD7FF]';

module.exports = grammar({
  name: 'ebnf',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  rules: {
    grammar: $ => repeat($._item),

    _item: $ => choice(
      seq($._operand, optional(alias(token.immediate(prec(1, '?')), $.operator))),
      $.special,
      $.constraint,
      $.definition,
      $.operator,
      '(',
      '[',
      '{',
      ',',
      ';',
      '.',
    ),

    // The items that a suffix can follow.
    _operand: $ => choice(
      $.name,
      $.nonterminal,
      $.string,
      $.number,
      $.char_code,
      $.char_set,
      ')',
      ']',
      '}',
    ),

    // The name of a rule. It can hold a dash between two letters, as in
    // if-statement. A name of ISO with spaces in it reads as many names.
    name: _ => new RegExp(
      `[A-Za-z_\\u00C0-\\u1FFF\\u3040-\\uD7FF]${WORD}*(-${WORD}+)*`,
    ),

    // The name of a rule in BNF, as in <expression>.
    nonterminal: _ => /<[A-Za-z_][^<>\n]*>/,

    // A literal in quotes. ISO and W3C have no escape sequences.
    string: _ => token(choice(
      /"[^"\n]*"/,
      /"[^"\n]*\\""/,
      /'[^'\n]*'/,
      /'[^'\n]*\\''/,
      /`[^`\n]*`/,
      /\u201C[^\u201D\n]*\u201D/,
      /\u2018[^\u2019\n]*\u2019/,
    )),

    // The number of a repetition, as in 3 * digit.
    number: _ => /[0-9]+/,

    // The code of a character, as in #x20.
    char_code: _ => /#x[0-9a-fA-F]+/,

    // A set of characters, as in [a-zA-Z], [^<&], [#x20-#xD7FF], [ \t] or
    // [+-].
    char_set: _ => token(choice(
      /\[-[^\]\s]*\]/,
      /\[[^\]\n\["'`\\]*\\[^\s]([^\]\n\\]|\\[^\s])*\]/,
      /\[\^\]?[^\]\n]*\]/,
      new RegExp(`\\[${CHAR}*(${CHAR}-${CHAR}|#x[0-9a-fA-F]+)${CHAR}*\\]`),
      new RegExp(`\\[${MARK}+\\]`),
    )),

    // A special sequence of ISO, as in ? any character ?.
    special: _ => /\?[ \t][^?\n]*[ \t]\?/,

    // A constraint of the XML recommendation, as in [ VC: Root Element ].
    constraint: _ => /\[[ \t]*(VC|WFC|NSC|PC|GC)[ \t]*:[^\]\n]*\]/,

    // The symbol between a name and its definition.
    definition: _ => choice('=', '::=', ':=', ':', '->', '\u2192'),

    operator: _ => choice(
      '|', '/', '!', '-', '*', '+', '?', '&', '~', '^', '$', '@', '%', '#',
      '\\', '<', '>', '=>', '..', '...', '\u2026', '\u2014', '\u2013', '\u2212',
    ),

    comment: _ => token(choice(
      seq('(*', /([^*]|\*+[^*)])*\*+/, ')'),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      seq('//', /[^\n]*/),
    )),
  },
});
