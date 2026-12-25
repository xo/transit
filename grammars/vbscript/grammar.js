/**
 * @file A small grammar of VBScript
 * @license MIT
 */

// xo writes this grammar from the language reference of VBScript, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
// It has the form of the small grammar of VBA, in grammars/vba, with the
// keywords and the literals of VBScript.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, names, members, calls, literals, operators and groups in
// parentheses. A line break is white space, so a statement has no end. The
// highlight query finds the parts of a statement from the order of the
// items, such as the name after Sub.
//
// A keyword is a token in any case, as in VBScript. Each keyword is a node
// keyword, which holds an anonymous node with the name of the keyword, such
// as "Sub". The token identifier is the word of the grammar, so a word of
// the list of keywords is always a keyword, but not after a dot. The end of
// a block, such as End Sub, and an exit, such as Exit For, are one keyword
// each. So a name on the line after End Sub is not the name of a procedure.
// True, False, Nothing, Null and Empty are nodes of their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A comment is ' or Rem to the end of the line. A _ at the end of a line
// goes on to the next line. A date is in signs #, such as #1/2/2024#. A
// string is in double quotes, with "" for a quote. The grammar needs no
// external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords of VBScript.
const KEYWORDS = [
  'And', 'ByRef', 'ByVal', 'Call', 'Case', 'Class', 'Const', 'Default',
  'Dim', 'Do', 'Each', 'Else', 'ElseIf', 'End', 'Eqv', 'Erase', 'Error',
  'Exit', 'Explicit', 'For', 'Function', 'Get', 'GoTo', 'If', 'Imp', 'In',
  'Is', 'Let', 'Loop', 'Me', 'Mod', 'New', 'Next', 'Not', 'On', 'Option',
  'Or', 'Preserve', 'Private', 'Property', 'Public', 'ReDim', 'Resume',
  'Select', 'Set', 'Step', 'Stop', 'Sub', 'Then', 'To', 'Until', 'WEnd',
  'While', 'With', 'Xor',
];

// The keywords of two words: the end of a block, and an exit from one.
const PAIRS = [
  'End Class', 'End Function', 'End If', 'End Property', 'End Select',
  'End Sub', 'End With', 'Exit Do', 'Exit For', 'Exit Function',
  'Exit Property', 'Exit Sub',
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
  name: 'vbscript',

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
      $.identifier,
      $.member,
      $.call,
      $.string,
      $.number,
      $.date,
      $.boolean,
      $.constant,
      $.operator,
      ':',
      $.list,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw), ...PAIRS.map(kw)),

    // A group in parentheses, such as an operand or the arguments of a call
    // with a space before them.
    list: $ => seq('(', elements($), ')'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b or a.b(). After a dot, a keyword is a
    // name too, as in http.Get().
    member: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes, with "" for a quote.
    string: _ => /"([^"\n]|"")*"/,

    // An integer or a float, in base 10, 16 or 8, as in 1.5E3 or &HFF&.
    number: _ => token(choice(
      /&[hH][0-9a-fA-F]+&?/,
      /&[oO]?[0-7]+&?/,
      /[0-9]+(\.[0-9]*)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
    )),

    // A date and a time, as in #1/2/2024# or #January 2, 2024#.
    date: _ => /#[^#\n]+#/,

    boolean: _ => choice(kw('True'), kw('False')),

    // The values Nothing, Null and Empty.
    constant: _ => choice(kw('Nothing'), kw('Null'), kw('Empty')),

    operator: _ => token(choice(
      '+', '-', '*', '/', '\\', '^', '&', '=', '<>', '<', '>', '<=', '>=',
    )),

    line_continuation: _ => '_',

    // A comment is ' or Rem to the end of the line. The rule comes before
    // the rule identifier, so that Rem alone on a line is a comment.
    comment: _ => token(choice(
      /'[^\n]*/,
      /[rR][eE][mM]([ \t][^\n]*)?/,
    )),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text. A name in brackets, such as [my name], is not a keyword.
    identifier: _ => /[A-Za-zÀ-ɏ][A-Za-z0-9_À-ɏ]*|_[A-Za-z0-9_]+|\[[^\]\n]*\]/,
  },
});
