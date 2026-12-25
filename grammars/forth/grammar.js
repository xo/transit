/**
 * @file A small grammar of Forth
 * @license MIT
 */

// xo writes this grammar from the Forth 2012 standard and the manual of
// Gforth, for the code blocks of Markdown (D145). It copies no grammar of
// another project.
//
// The grammar is small and lenient, because it serves a highlighter. A Forth
// source is a list of words with white space between them, and a word can hold
// any other character. So the token word is the word of the grammar, and each
// word that the grammar knows, such as : or if, is a keyword of the
// generated parser. The words are the same in upper case and in lower case.
//
// The grammar groups the words that it knows in nodes, such as control and
// compiler. Each word that is in no group is a node word. The highlight query
// finds the common words of the standard, such as swap and +, by their text,
// which keeps the parser small.
//
// A word that parses the name after it, such as : or variable, makes a node
// definition, reference or import, with the name in a field. The grammar does
// not read a definition up to its ;, so a half-written definition still has
// colors.
//
// A word that parses text up to a quote, such as ." or s", makes a node
// string. The text ends at the quote or at the end of the line. A comment is
// ( ... ) or \ to the end of the line.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The words that start the definition of code.
const COLON = [':', 'code', 'macro:', '::'];

// The words that define a name for a value or for memory.
const DEFINING = [
  '+field', '2constant', '2value', '2variable', 'begin-structure', 'buffer:',
  'cfield:', 'constant', 'create', 'defer', 'dffield:', 'fconstant',
  'ffield:', 'field:', 'fvalue', 'fvariable', 'marker', 'sffield:', 'user',
  'value', 'variable', 'vocabulary', 'cvariable', '2field:', 'wfield:',
  'lfield:',
];

// The words that take the name of another word.
const REFERENCE = [
  '\'', '[\']', '[compile]', '[defined]', '[undefined]', '+to', 'action-of',
  'is', 'postpone', 'see', 'to',
];

// The words that take the name of a file.
const IMPORT = ['include', 'needs', 'require', 'fload'];

// The words of the flow of control.
const CONDITIONAL = [
  '?dup-if', 'ahead', 'case', 'else', 'endcase', 'endif', 'endof', 'if',
  'of', 'then',
];

const REPEAT = [
  '+loop', '-loop', '?do', '?leave', 'again', 'begin', 'do', 'for', 'i', 'j',
  'k', 'leave', 'loop', 'next', 'repeat', 'u+do', 'u-do', 'unloop', 'until',
  'while',
];

const EXCEPTION = ['abort', 'catch', 'endtry', 'restore', 'throw', 'try'];

const RETURN = ['?exit', 'exit'];

// The words that end a definition or change how the compiler works.
const COMPILER = [
  ':noname', ';', ';code', ';]', '[', '[:', '[;]', ']', 'compile,',
  'compile-only', 'does>', 'end-code', 'end-structure', 'immediate',
  'latestxt', 'literal', '2literal', 'fliteral', 'sliteral', 'recurse',
  'recursive', '<builds', ';macro',
];

// The conditional compilation.
const DIRECTIVE = ['[else]', '[endif]', '[if]', '[ifdef]', '[ifundef]', '[then]'];

/**
 * Returns a regular expression that matches word in any case.
 *
 * @param {string} word
 */
function anyCase(word) {
  let pattern = '';
  for (const c of word) {
    const upper = c.toUpperCase();
    if (upper !== c) {
      pattern += `[${c}${upper}]`;
    } else {
      pattern += c.replace(/[\\^$.*+?()[\]{}|/-]/, '\\$&');
    }
  }
  return new RegExp(pattern);
}

/**
 * Returns a rule that matches each word of the list in any case.
 *
 * @param {string[]} words
 */
function words(words) {
  return choice(...words.map(anyCase));
}

module.exports = grammar({
  name: 'forth',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.word,

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice(
      $.definition,
      $.synonym,
      $.reference,
      $.import,
      $.character,
      $.string,
      $.locals,
      $.control,
      $.compiler,
      $.directive,
      $.boolean,
      $.number,
      $.word,
    ),

    // A comment comes before the words, so that a \ at the end of a line is a
    // comment. The word ( with no ) after it is a word.
    comment: _ => token(choice(
      /\\[gG]?/,
      /\\[gG]?[ \t\r][^\n]*/,
      /\(\s[^)]*\)/,
      /#![ \t]?\/[^\n]*/,
    )),

    // A word that defines a name, and the name, as in : square or variable x.
    definition: $ => choice(
      seq(alias(words(COLON), $.colon), field('name', $.word)),
      seq(alias(words(DEFINING), $.defining), field('name', $.word)),
    ),

    // The word synonym takes the new name and the old name.
    synonym: $ => seq(
      alias(anyCase('synonym'), $.defining),
      field('name', $.word),
      field('old', $.word),
    ),

    // A word that takes the name of another word, as in ['] dup or to x.
    reference: $ => seq(
      alias(words(REFERENCE), $.parsing),
      field('name', $.word),
    ),

    // A file, as in include lib.fs.
    import: $ => seq(
      alias(words(IMPORT), $.parsing),
      field('path', $.word),
    ),

    // The code of a character, as in [char] ( or 'a'. The character has a
    // precedence above the comment, so that [char] ( starts no comment.
    character: $ => choice(
      seq(
        alias(words(['char', '[char]', '[ctrl]', 'ctrl']), $.parsing),
        alias(token.immediate(prec(2, /\s+[^\s]+/)), $.text),
      ),
      /'[^\s]'/,
    ),

    // A word that parses text up to a quote, such as ." or abort". The text
    // of s\" can hold \". The word .( parses text up to ). A quote alone
    // starts a string in Open Firmware.
    string: $ => choice(
      seq(
        alias(/"|[^\s"\\\[]+"/, $.parsing),
        optional(alias(token.immediate(prec(2, /[ \t][^"\n]*"?/)), $.text)),
      ),
      seq(
        alias(/[^\s"\\]+\\"/, $.parsing),
        optional(alias(token.immediate(prec(2, /[ \t]([^"\\\n]|\\[^\n])*"?/)), $.text)),
      ),
      seq(
        alias('.(', $.parsing),
        optional(alias(token.immediate(prec(2, /[ \t][^)\n]*\)?/)), $.text)),
      ),
    ),

    // The local names of a definition, as in {: a b | c -- d :}, { a b } or
    // locals| a b |.
    locals: _ => token(choice(
      /\{:\s([^:]|:[^}])*:\}/,
      /\{[ \t][^{}\n]*[ \t]\}/,
      /[lL][oO][cC][aA][lL][sS]\|\s[^|\n]*\|/,
    )),

    control: $ => choice(
      alias(words(CONDITIONAL), $.conditional),
      alias(words(REPEAT), $.repeat),
      alias(words(EXCEPTION), $.exception),
      alias(words(RETURN), $.return),
    ),

    compiler: _ => words(COMPILER),

    directive: _ => words(DIRECTIVE),

    boolean: _ => words(['true', 'false']),

    // An integer in the current base, or with a prefix for its base, as in
    // $FF, #10 or %101, or a floating-point number, as in 1e or 2.5e-3. A dot
    // makes a double number, as in 100.000.
    number: _ => choice(
      /[+-]?[0-9][0-9.,:]*/,
      /[+-]?[0-9]+(\.[0-9]*)?[eE][+-]?[0-9]*/,
      /[+-]?\$[+-]?[0-9a-fA-F]+\.?/,
      /0[xX][0-9a-fA-F]+/,
      /[#&][+-]?[0-9]+\.?/,
      /%[+-]?[01]+\.?/,
    ),

    word: _ => /[^\s]+/,
  },
});
