/**
 * @file A small grammar of AppleScript
 * @license MIT
 */

// xo writes this grammar from the AppleScript Language Guide, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, commands, names, calls, literals, operators and groups in
// parentheses or braces. A line break is white space, so a statement has no
// end. The highlight query finds the parts of a statement from the order of
// the items, such as the name of a handler after on.
//
// A keyword is a token in any case, as in AppleScript. Each keyword is a
// node keyword, which holds an anonymous node with the name of the keyword,
// such as "tell". The end of a block, such as end tell, is one keyword. So
// a name after end alone is the name of a handler.
//
// A command of more than one word, such as display dialog, is one node
// command, because its words are names in another place. The other words of
// the dictionary of an application are names.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part, such as the label of
// a record.
//
// A comment is -- or # to the end of the line, or it is in (* and *). The
// sign ¬ at the end of a line goes on to the next line. A string is in
// double quotes, with a backslash before an escaped character, and it can
// hold line breaks. Its text is one node string_content, so that the
// injection query can give the text of do shell script to a grammar. The
// grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of AppleScript, without true and false. Some keywords
// have more than one word, such as on error.
const KEYWORDS = [
  'about', 'above', 'after', 'against', 'and', 'apart from', 'around', 'as',
  'aside from', 'at', 'back', 'before', 'beginning', 'behind', 'below',
  'beneath', 'beside', 'between', 'but', 'by', 'considering', 'contain',
  'contains', 'continue', 'copy', 'div', 'does', 'eighth', 'else', 'end',
  'equal', 'equals', 'error', 'every', 'exit', 'fifth', 'first', 'for',
  'fourth', 'from', 'front', 'get', 'given', 'global', 'if', 'ignoring',
  'in', 'instead of', 'into', 'is', 'isn\'t', 'it', 'its', 'last', 'local',
  'me', 'middle', 'mod', 'my', 'ninth', 'not', 'of', 'on', 'on error',
  'onto', 'or', 'out of', 'over', 'property', 'put', 'ref', 'repeat',
  'return', 'returning', 'script', 'second', 'set', 'seventh', 'since',
  'sixth', 'some', 'tell', 'tenth', 'that', 'the', 'then', 'third',
  'through', 'thru', 'timeout', 'times', 'to', 'transaction', 'try',
  'until', 'use', 'using terms from', 'where', 'while', 'whose', 'with',
  'without',
  // The end of a block, and the exit from a loop.
  'end considering', 'end if', 'end ignoring', 'end repeat', 'end script',
  'end tell', 'end timeout', 'end transaction', 'end try',
  'end using terms from', 'exit repeat',
];

// The commands of more than one word, of AppleScript and of its standard
// additions, and do JavaScript of Safari.
const COMMANDS = [
  'choose application', 'choose color', 'choose file', 'choose file name',
  'choose folder', 'choose from list', 'choose remote application',
  'choose url', 'clipboard info', 'close access', 'current date',
  'display alert', 'display dialog', 'display notification',
  'do javascript', 'do shell script', 'get eof', 'get volume settings',
  'info for', 'key code', 'list disks', 'list folder', 'load script',
  'mount volume', 'open for access', 'open location', 'path to',
  'random number', 'run script', 'scripting components', 'set eof',
  'set the clipboard to', 'set volume', 'store script', 'system attribute',
  'system info', 'the clipboard', 'time to GMT',
];

/**
 * Returns a regular expression that matches word in any case. A space in
 * word matches spaces and tabs.
 *
 * @param {string} word
 */
function anyCase(word) {
  let pattern = '';
  for (const c of word) {
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    if (c === ' ') {
      pattern += '[ \\t]+';
    } else {
      pattern += lower === upper ? c : `[${lower}${upper}]`;
    }
  }
  return pattern;
}

/**
 * Returns a keyword: a token that matches word in any case, as an
 * anonymous node with the name word.
 *
 * @param {string} word
 */
function kw(word) {
  return alias(new RegExp(anyCase(word)), word);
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
  name: 'applescript',

  extras: $ => [
    /\s/,
    $.comment,
    $.line_continuation,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($._item, ',')),

    _item: $ => choice(
      $.keyword,
      $.command,
      $.identifier,
      $.call,
      $.string,
      $.raw_data,
      $.number,
      $.boolean,
      $.constant,
      $.operator,
      $.possessive,
      ':',
      $.list,
      $.record,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    command: _ => choice(...COMMANDS.map(kw)),

    // A group in parentheses.
    list: $ => seq('(', elements($), ')'),

    // A list or a record in braces, as in {1, 2} or {name:"a", size:3}.
    record: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // The 's of name's, which gets a property of an object.
    possessive: _ => /['’]s/,

    string: $ => seq('"', optional($.string_content), token.immediate('"')),

    string_content: $ => repeat1(choice($._text, $.escape_sequence)),

    _text: _ => token.immediate(prec(1, /[^"\\]+/)),

    escape_sequence: _ => token.immediate(prec(1, /\\[^\n]/)),

    // A class or data in chevrons, as in «class utf8».
    raw_data: _ => /«[^»\n]*»/,

    // An integer, a real or an ordinal number, as in 10, 1.5E+3 or 2nd.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
      /[0-9]+([sS][tT]|[nN][dD]|[rR][dD]|[tT][hH])/,
    )),

    boolean: _ => choice(kw('true'), kw('false')),

    constant: _ => choice(
      kw('missing value'), kw('current application'),
      kw('text item delimiters'),
    ),

    operator: _ => token(choice(
      '+', '-', '*', '/', '÷', '^', '&', '=', '≠', '/=', '<', '>', '≤', '≥',
      '<=', '>=',
    )),

    line_continuation: _ => '¬',

    // A comment in (* and *) ends at the first *).
    comment: _ => token(choice(
      /--[^\n]*/,
      /#[^\n]*/,
      /\(\*([^*]|\*+[^*)])*\*+\)/,
    )),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text. A name in bars, such as |my name|, is not a keyword.
    identifier: _ => /[A-Za-z_À-ÖØ-öø-ɏ぀-퟿][A-Za-z0-9_À-ÖØ-öø-ɏ぀-퟿]*|\|[^|\n]*\|/,
  },
});
