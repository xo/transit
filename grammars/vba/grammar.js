/**
 * @file A small grammar of VBA, Visual Basic for Applications
 * @license MIT
 */

// xo writes this grammar from the language reference of VBA, for the code
// blocks of Markdown (D145). It copies no grammar of another project. It
// has the form of the small grammar of Visual Basic .NET, in
// grammars/vbnet, with the keywords and the literals of VBA.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, names, members, calls, literals, operators and groups in
// parentheses. A line break is white space, so a statement has no end. The
// highlight query finds the parts of a statement from the order of the
// items, such as the name after Sub or the type after As.
//
// A keyword is a token in any case, as in VBA. Each keyword is a node
// keyword, which holds an anonymous node with the name of the keyword, such
// as "Sub". The token identifier is the word of the grammar, so a word of
// the list of keywords is always a keyword. The list leaves out the words
// that a program also uses as names, such as Print, Input and Len. True,
// False, Nothing, Null and Empty are nodes of their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A comment is ' or Rem to the end of the line. A _ at the end of a line
// goes on to the next line. A directive is # and a word, such as #If or
// #End If. A date is in signs #, such as #1/2/2024#, and a file number is
// # and a number, as in Print #1. A string is in double quotes, with "" for
// a quote. The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords of VBA.
const KEYWORDS = [
  'Alias', 'And', 'Any', 'As', 'Attribute', 'Base', 'Boolean', 'ByRef',
  'Byte', 'ByVal', 'Call', 'Case', 'CBool', 'CByte', 'CCur', 'CDate',
  'CDbl', 'CDec', 'CInt', 'CLng', 'CLngLng', 'CLngPtr', 'Compare', 'Const',
  'CSng', 'CStr', 'Currency', 'CVar', 'CVErr', 'Date', 'Declare',
  'DefBool', 'DefByte', 'DefCur', 'DefDate', 'DefDbl', 'DefInt', 'DefLng',
  'DefLngLng', 'DefLngPtr', 'DefObj', 'DefSng', 'DefStr', 'DefVar', 'Dim',
  'Do', 'Double', 'Each', 'Else', 'ElseIf', 'End', 'EndIf', 'Enum', 'Eqv',
  'Erase', 'Error', 'Event', 'Exit', 'Explicit', 'For', 'Friend',
  'Function', 'Get', 'Global', 'GoSub', 'GoTo', 'If', 'Imp', 'Implements',
  'In', 'Integer', 'Is', 'Let', 'Lib', 'Like', 'Long', 'LongLong',
  'LongPtr', 'Loop', 'Me', 'Mod', 'Module', 'New', 'Next', 'Not', 'Object',
  'On', 'Option', 'Optional', 'Or', 'ParamArray', 'Preserve', 'Private',
  'Property', 'PtrSafe', 'Public', 'RaiseEvent', 'ReDim', 'Resume',
  'Return', 'Select', 'Set', 'Single', 'Static', 'Step', 'Stop', 'String',
  'Sub', 'Then', 'To', 'Type', 'TypeOf', 'Until', 'Variant', 'Wend', 'While',
  'With', 'WithEvents', 'Xor',
];

/**
 * Returns a regular expression that matches word in any case.
 *
 * @param {string} word
 */
function anyCase(word) {
  let pattern = '';
  for (const c of word) {
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    pattern += lower === upper ? c : `[${lower}${upper}]`;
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
  name: 'vba',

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
      $.file_number,
      $.boolean,
      $.constant,
      $.directive,
      $.operator,
      ':',
      ';',
      $.list,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the arguments of a call or the
    // parameters of a procedure.
    list: $ => seq('(', elements($), ')'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b or a.b(), or after !, as in rs!Name.
    member: $ => seq(
      choice('.', '!'),
      choice($.identifier, $.call, $.keyword),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes, with "" for a quote.
    string: _ => /"([^"\n]|"")*"/,

    // An integer or a float, in base 10, 16 or 8, with the sign of its
    // type, as in 10&, &HFF or 1.5#.
    number: _ => token(seq(
      choice(
        /&[hH][0-9a-fA-F]+/,
        /&[oO]?[0-7]+/,
        /[0-9]+(\.[0-9]+)?([eEdD][+-]?[0-9]+)?/,
        /\.[0-9]+([eEdD][+-]?[0-9]+)?/,
      ),
      optional(/[@!#%&^]/),
    )),

    // A date and a time, as in #1/2/2024# or #10:30 AM#.
    date: _ => /#[0-9][^#\n]*#/,

    // The number of an open file, as in Print #1.
    file_number: _ => /#[0-9]+/,

    boolean: _ => choice(kw('True'), kw('False')),

    // The values Nothing, Null and Empty.
    constant: _ => choice(kw('Nothing'), kw('Null'), kw('Empty')),

    // A directive of the preprocessor, such as #If, #Const or #End If.
    directive: _ => /#[ \t]*([eE][nN][dD][ \t]+[A-Za-z]+|[A-Za-z]+)/,

    operator: _ => token(choice(
      '+', '-', '*', '/', '\\', '^', '&', '=', '<>', '<', '>', '<=', '>=',
      ':=',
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
    // same text. A name can end in $ or %, the sign of its type, as in
    // Left$. A name in brackets, such as [A1], is not a keyword.
    identifier: _ => /([A-Za-z][A-Za-z0-9_]*|_[A-Za-z0-9_]+)[$%]?|\[[^\]\n]+\]/,
  },
});
