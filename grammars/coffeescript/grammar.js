/**
 * @file A small grammar of CoffeeScript
 * @license MIT
 */

// xo writes this grammar from the documentation of CoffeeScript 2, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement, and it does not read the
// indentation. A text is a list of items: keywords, names, properties of
// this, keys, literals, operators, calls, names after a dot and groups in
// parentheses, brackets or braces. A line break is white space, so the
// grammar reads no block. A group holds its items in nodes element, one
// for each part between two commas. The highlight query finds the parts of
// a text from the order of the items, such as the parameters before ->.
//
// A slash starts a regular expression or it is a division, and the grammar
// tells them apart by the item before it, as the grammar rubylite does. An
// operand is a name, a literal or a group in parentheses or brackets.
// After an operand, a slash is a division. In any other place, such as at
// the start of the text or after an operator, a keyword or a comma, a
// slash starts a regular expression. So a / b holds a division, and
// x = /a/g holds a regular expression.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "class". The token identifier is the word
// of the grammar. The values true, false, yes, no, on, off, null and
// undefined are identifiers, and the highlight query finds them by their
// names.
//
// A call is a name with ( right after it, with no space. A call with no
// parentheses, as in console.log x, is a name and its arguments. A key is
// one token, a name and the colon right after it, as in name: 1.
//
// The grammar needs no external scanner. A comment is # to the end of the
// line, or ### ... ###. A string in double quotes or in triple double
// quotes holds a node interpolation for each #{}. The text of JavaScript in
// back quotes is one node javascript_content, which the injection query
// gives to javascriptlite.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'await', 'break', 'by', 'catch', 'class', 'continue', 'debugger',
  'default', 'delete', 'do', 'else', 'export', 'extends', 'finally', 'for',
  'from', 'if', 'import', 'in', 'instanceof', 'is', 'isnt', 'loop', 'new',
  'not', 'of', 'or', 'own', 'return', 'super', 'switch', 'then', 'this',
  'throw', 'try', 'typeof', 'unless', 'until', 'when', 'while', 'yield',
];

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
  name: 'coffeescript',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text. The items between two of them are an element,
    // as in a group, so that one pattern of a query finds them in both
    // places.
    program: $ => seq(
      optional($.element),
      repeat(seq(choice(',', ')', ']', '}'), optional($.element))),
    ),

    // A list of items. A _chunk ends in a place where a regular expression
    // can come, and a _run ends after an operand.
    _items: $ => choice(
      seq(repeat1($._chunk), optional($._run)),
      $._run,
    ),

    _chunk: $ => choice(
      $._prefix,
      seq($._run, choice($._prefix, $._infix)),
    ),

    _run: $ => seq(
      choice($.regex, $._operand),
      repeat($._operand),
    ),

    // The items that a regular expression can follow.
    _prefix: $ => choice(
      $.keyword,
      $.operator,
      $.arrow,
      $.key,
      $.object,
      ':',
      ';',
    ),

    // The operators that only an operand can come before.
    _infix: $ => alias(choice('/', '/=', '//', '//=', '%%', '%%='), $.operator),

    _operand: $ => choice(
      $.identifier,
      $.property,
      $.number,
      $.string,
      $.javascript,
      $.list,
      $.array,
      $.call,
      $.member,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call or the
    // parameters of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as an object.
    object: $ => seq('{', elements($), '}'),

    element: $ => $._items,

    // A key of an object, as in name: 1 or @name: 1. A key that starts
    // with a capital letter is a name and a colon, so that A::b stays a
    // name and a member.
    key: _ => /@?[a-z_$\u00C0-\uFFFF][A-Za-z0-9_$\u00C0-\uFFFF]*:/,

    // The name after a dot, as in a.b, a?.b and a.b(), or the name of a
    // member of a prototype, as in A::b.
    member: $ => seq(
      choice('.', '?.', '::'),
      choice($.identifier, $.call),
    ),

    call: $ => seq(
      field('name', choice($.identifier, $.property)),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A property of this, as in @name, or @ alone.
    property: _ => /@([A-Za-z_$\u00C0-\uFFFF][A-Za-z0-9_$\u00C0-\uFFFF]*)?/,

    // An integer or a float, in base 10, 16, 8 or 2, with _ between digits.
    // A suffix n makes a BigInt.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?n?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*n?/,
      /0[oO][0-7][0-7_]*n?/,
      /0[bB][01][01_]*n?/,
    )),

    // A string in double quotes or in triple double quotes, with #{} in
    // it, or a string in single quotes or in triple single quotes.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          $._double_content,
          $._hash,
          $.escape_sequence,
          $.interpolation,
        )),
        '"',
      ),
      seq(
        '"""',
        repeat(choice(
          $._block_content,
          $._hash,
          $.escape_sequence,
          $.interpolation,
        )),
        '"""',
      ),
      /'([^'\\]|\\[\s\S])*'/,
      /'''([^']|'[^']|''[^'])*'''/,
    ),

    // The text of a string in double quotes. A # that does not start #{
    // is text. It is a token of its own, so that the lexer never reads a
    // comment from a # in a string.
    _double_content: _ => token.immediate(prec(1, /[^"\\#]+/)),

    // The text of a string in triple quotes, which can hold one or two
    // quotes in a row.
    _block_content: _ => token.immediate(prec(1, /([^"\\#]|"[^"\\#]|""[^"\\#])+/)),

    _hash: _ => token.immediate(prec(1, '#')),

    escape_sequence: _ => token.immediate(seq('\\', choice(
      /u\{[0-9a-fA-F]+\}/,
      /u[0-9a-fA-F]{4}/,
      /x[0-9a-fA-F]{2}/,
      /[^ux]/,
    ))),

    // A #{} in a string. The token #{ has a precedence over a comment.
    interpolation: $ => seq(
      token.immediate(prec(2, '#{')),
      optional($.element),
      '}',
    ),

    // JavaScript in back quotes, as in `a = 1` or ```a = 1```.
    javascript: $ => choice(
      seq(
        '`',
        optional(alias($._javascript_line, $.javascript_content)),
        token.immediate('`'),
      ),
      seq(
        '```',
        optional(alias($._javascript_block, $.javascript_content)),
        token.immediate('```'),
      ),
    ),

    _javascript_line: _ => token.immediate(prec(1, /([^`\\]|\\[\s\S])+/)),

    _javascript_block: _ => token.immediate(prec(1, /([^`]|`[^`]|``[^`])+/)),

    // A regular expression is a slash, a pattern on one line and a slash,
    // with flags after it, or a pattern on many lines between /// and ///.
    // A slash in a class in brackets, as in /[/]/, does not end it.
    regex: $ => choice(
      seq(
        '/',
        field('pattern', $.regex_pattern),
        token.immediate('/'),
        optional(field('flags', $.regex_flags)),
      ),
      token(seq(
        '///',
        /([^\/\\]|\\[\s\S]|\/[^\/]|\/\/[^\/])*/,
        '///',
        /[dgimsuy]*/,
      )),
    ),

    regex_pattern: _ => token.immediate(prec(-1, seq(
      choice(/[^ \t/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/),
      repeat(choice(/[^/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/)),
    ))),

    regex_flags: _ => token.immediate(/[dgimsuy]+/),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '**=', '%=', '<<=', '>>=', '>>>=', '&=', '|=',
      '^=', '&&=', '||=', '?=', '==', '!=', '<', '<=', '>', '>=', '<<', '>>',
      '>>>', '+', '-', '*', '**', '%', '!', '~', '&', '|', '^', '&&', '||',
      '?', '++', '--', '..', '...',
    )),

    // The arrow of a function, -> or =>.
    arrow: _ => choice('->', '=>'),

    // The rule comes after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_$\u00C0-\uFFFF][A-Za-z0-9_$\u00C0-\uFFFF]*/,

    // A comment, # to the end of the line, or a block comment between ###
    // and ###.
    comment: _ => token(choice(
      seq('#', optional(seq(/[^#\n]/, /[^\n]*/))),
      seq('##', optional(seq(/[^#\n]/, /[^\n]*/))),
      seq('####', /[^\n]*/),
      seq('###', /[^#]/, /([^#]|#[^#]|##[^#])*/, '###'),
    )),
  },
});
