/**
 * @file A small grammar of Visual Basic .NET
 * @license MIT
 */

// xo writes this grammar from the language reference of Visual Basic, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of items:
// keywords, names, members, calls, literals, operators and groups in
// parentheses or braces. A line break is white space, so a statement has no
// end. The highlight query finds the parts of a statement from the order of
// the items, such as the name after Sub or the type after As.
//
// A keyword is a token in any case, as in Visual Basic. Each keyword is a
// node keyword, which holds an anonymous node with the name of the keyword,
// such as "Sub". The token identifier is the word of the grammar, so a word
// of the list of keywords is always a keyword. True, False and Nothing are
// nodes of their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A comment is ' or REM to the end of the line. A _ at the end of a line
// goes on to the next line. A directive is # and a word, such as #If or
// #End Region. A date is in signs #, such as #1/2/2024#. A string is in
// double quotes, with "" for a quote. An interpolated string, such as
// $"x = {x}", holds its expressions in nodes interpolation. The grammar
// needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords of Visual Basic, and the words that are keywords only in
// some places, such as Async and Preserve.
const KEYWORDS = [
  'AddHandler', 'AddressOf', 'Alias', 'And', 'AndAlso', 'As', 'Async',
  'Await', 'Boolean', 'ByRef', 'Byte', 'ByVal', 'Call', 'Case', 'Catch',
  'CBool', 'CByte', 'CChar', 'CDate', 'CDbl', 'CDec', 'Char', 'CInt',
  'Class', 'CLng', 'CObj', 'Compare', 'Const', 'Continue', 'CSByte',
  'CShort', 'CSng', 'CStr', 'CType', 'CUInt', 'CULng', 'CUShort', 'Custom',
  'Date', 'Decimal', 'Declare', 'Default', 'Delegate', 'Dim', 'DirectCast',
  'Do', 'Double', 'Each', 'Else', 'ElseIf', 'End', 'EndIf', 'Enum', 'Erase',
  'Error', 'Event', 'Exit', 'Explicit', 'Finally', 'For', 'Friend', 'From',
  'Function', 'Get', 'GetType', 'Global', 'GoSub', 'GoTo', 'Handles', 'If',
  'Implements', 'Imports', 'In', 'Infer', 'Inherits', 'Integer',
  'Interface', 'Is', 'IsNot', 'Iterator', 'Let', 'Lib', 'Like', 'Long',
  'Loop', 'Me', 'Mod', 'Module', 'MustInherit', 'MustOverride', 'MyBase',
  'MyClass', 'NameOf', 'Namespace', 'Narrowing', 'New', 'Next', 'Not',
  'NotInheritable', 'NotOverridable', 'Object', 'Of', 'Off', 'On',
  'Operator', 'Option', 'Optional', 'Or', 'OrElse', 'Overloads',
  'Overridable', 'Overrides', 'ParamArray', 'Partial', 'Preserve',
  'Private', 'Property', 'Protected', 'Public', 'RaiseEvent', 'ReadOnly',
  'ReDim', 'RemoveHandler', 'Resume', 'Return', 'SByte', 'Select', 'Set',
  'Shadows', 'Shared', 'Short', 'Single', 'Static', 'Step', 'Stop',
  'Strict', 'String', 'Structure', 'Sub', 'SyncLock', 'Then', 'Throw',
  'To', 'Try', 'TryCast', 'TypeOf', 'UInteger', 'ULong', 'Until', 'UShort',
  'Using', 'Variant', 'Wend', 'When', 'Where', 'While', 'Widening', 'With',
  'WithEvents', 'WriteOnly', 'Xor', 'Yield',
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
  name: 'vbnet',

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
      $.interpolated_string,
      $.number,
      $.date,
      $.boolean,
      $.nothing,
      $.directive,
      $.operator,
      ':',
      $.list,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the arguments of a call or the
    // parameters of a procedure.
    list: $ => seq('(', elements($), ')'),

    // A group in braces, such as the items of an array or a collection.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b or a.b(), or after ?. or !.
    member: $ => seq(
      choice('.', '?.', '!'),
      choice($.identifier, $.call, $.keyword),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in double quotes, with "" for a quote. A c after the
    // string makes it a character, as in "a"c.
    string: _ => /"([^"\n]|"")*"[cC]?/,

    // A string with a $ before it, whose expressions are in braces. {{ and
    // }} are braces of the text.
    interpolated_string: $ => seq(
      '$"',
      repeat(choice(
        $._interpolated_content,
        $.escape_sequence,
        $.interpolation,
      )),
      token.immediate('"'),
    ),

    _interpolated_content: _ => token.immediate(prec(1, /[^"{}\n]+/)),

    escape_sequence: _ => token.immediate(choice('""', '{{', '}}')),

    // An expression in an interpolated string, with its format after a
    // colon, as in {x:N2}.
    interpolation: $ => seq(
      token.immediate('{'),
      repeat(choice($._item, ',')),
      optional($.format),
      '}',
    ),

    format: _ => /:[^}"\n]*/,

    // An integer or a float, in base 10, 16, 8 or 2, with the letter or the
    // sign of its type, as in 10L, &HFF or 1.5D.
    number: _ => token(seq(
      choice(
        /&[hH][0-9a-fA-F_]+/,
        /&[oO][0-7_]+/,
        /&[bB][01_]+/,
        /[0-9][0-9_]*(\.[0-9_]+)?([eE][+-]?[0-9]+)?/,
        /\.[0-9]+([eE][+-]?[0-9]+)?/,
      ),
      optional(/[A-Za-z]{1,2}|[@!#%&]/),
    )),

    // A date and a time, as in #1/2/2024# or #10:30 AM#.
    date: _ => /#[0-9][^#\n]*#/,

    boolean: _ => choice(kw('True'), kw('False')),

    nothing: _ => kw('Nothing'),

    // A directive of the preprocessor, such as #If, #Region or #End If.
    directive: _ => /#[ \t]*([eE][nN][dD][ \t]+[A-Za-z]+|[A-Za-z]+)/,

    operator: _ => token(choice(
      '+', '-', '*', '/', '\\', '^', '&', '=', '<>', '<', '>', '<=', '>=',
      '<<', '>>', '+=', '-=', '*=', '/=', '\\=', '^=', '&=', '<<=', '>>=',
      ':=', '?',
    )),

    line_continuation: _ => '_',

    // A comment is ' or REM to the end of the line. The rule comes before
    // the rule identifier, so that REM alone on a line is a comment.
    comment: _ => token(choice(
      /'[^\n]*/,
      /[rR][eE][mM]([ \t][^\n]*)?/,
    )),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text. A name can end in $ or %, the sign of its type, as in
    // Left$. A name in brackets, such as [End], is not a keyword.
    identifier: _ => /([A-Za-z][A-Za-z0-9_]*|_[A-Za-z0-9_]+)[$%]?|\[[^\]\n]+\]/,
  },
});
