/**
 * @file A small grammar of Crystal
 * @license MIT
 */

// xo writes this grammar from the language reference of Crystal, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A text is a list of items:
// keywords, names, constants, variables, symbols, literals, operators,
// calls, method names after a dot, macros, annotations and groups in
// parentheses, brackets or braces. A line break is white space, so the
// grammar reads no block, and a missing end does not change the tree. A
// group holds its items in nodes element, one for each part between two
// commas. The highlight query finds the parts of a text from the order of
// the items, such as the name after def.
//
// A slash starts a regular expression or it is a division, and the grammar
// tells them apart by the item before it, as the grammar rubylite does. An
// operand is a name, a constant, a variable, a literal or a group in
// parentheses or brackets. After an operand, a slash is a division. In any
// other place, such as at the start of the text or after an operator, a
// keyword or a comma, a slash starts a regular expression. The parameters
// of a block, as in do |x| or { |x| }, come in the same places as a
// regular expression, and after an operand a | is an operator, as in
// String | Nil.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "def". The token identifier is the word of
// the grammar. self, nil, true and false are nodes of their own.
//
// A call is a name or a constant with ( right after it, with no space, as
// in puts(x) or Array(Int32). A call with no parentheses, as in puts x, is
// a name and its arguments.
//
// A macro expression is a group between {{ and }}, and a macro tag is a
// group between {% and %}. An annotation is a group between @[ and ], as in
// @[Link("m")].
//
// The grammar needs no external scanner. A percent literal, such as
// %w(a b), is one token, and its delimiters do not nest. The grammar reads
// no heredoc. A heredoc, as in <<-EOS, is an operator and a constant, and
// the lines of its body read as items.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'alias', 'annotation', 'as', 'asm', 'begin', 'break', 'case',
  'class', 'def', 'do', 'else', 'elsif', 'end', 'ensure', 'enum', 'extend',
  'for', 'fun', 'if', 'in', 'include', 'instance_sizeof', 'lib', 'macro',
  'module', 'next', 'of', 'offsetof', 'out', 'pointerof', 'private',
  'protected', 'require', 'rescue', 'return', 'select', 'sizeof', 'struct',
  'super', 'then', 'type', 'typeof', 'uninitialized', 'union', 'unless',
  'until', 'verbatim', 'when', 'while', 'with', 'yield',
];

// The pairs of delimiters of a percent literal. A delimiter that is not an
// opening bracket also closes the literal.
const PERCENT_DELIMITERS = [
  ['\\(', '\\)'], ['\\[', '\\]'], ['\\{', '\\}'], ['<', '>'], ['\\|', '\\|'],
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

/**
 * Returns a pattern for a percent literal whose letters are one of kinds,
 * such as %w(a b) for the kinds w.
 *
 * @param {string} kinds
 * @param {string} suffix the pattern after the closing delimiter
 */
function percent(kinds, suffix) {
  const bodies = PERCENT_DELIMITERS.map(([open, close]) =>
    `${open}([^\\\\${close}]|\\\\[\\s\\S])*${close}`);
  return new RegExp(`%${kinds}(${bodies.join('|')})${suffix}`);
}

module.exports = grammar({
  name: 'crystal',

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
      $.block_parameters,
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
      $.hash_key,
      $.object,
      $.macro_tag,
      $.annotation,
      ':',
      ';',
    ),

    // The operators that only an operand can come before.
    _infix: $ => alias(choice('/', '/=', '//', '//=', '|'), $.operator),

    _operand: $ => choice(
      $.identifier,
      $.constant,
      $.instance_variable,
      $.class_variable,
      $.global_variable,
      $.self,
      $.nil,
      $.true,
      $.false,
      $.number,
      $.string,
      $.character,
      $.command,
      $.symbol,
      $.list,
      $.array,
      $.call,
      $.member,
      $.macro_expression,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a hash, a tuple or a block.
    object: $ => seq('{', elements($), '}'),

    // A macro expression, as in {{ name.id }}.
    macro_expression: $ => seq('{{', elements($), '}}'),

    // A macro tag, as in {% if flag?(:linux) %} or {% end %}.
    macro_tag: $ => seq('{%', elements($), '%}'),

    // An annotation, as in @[Link("m")] or @[JSON::Field(key: "id")].
    annotation: $ => seq('@[', elements($), ']'),

    element: $ => $._items,

    // The parameters of a block, as in do |a, (b, c)| or { |x| }.
    block_parameters: $ => seq(
      '|',
      repeat(choice(
        $.identifier,
        $.operator,
        $.list,
        $.constant,
        ',',
        ':',
      )),
      '|',
    ),

    // The name of a method after a dot, as in a.b, a&.b and a.b(), or a
    // constant after ::, as in A::B.
    member: $ => seq(
      choice('.', '&.', '::'),
      choice($.identifier, $.constant, $.call),
    ),

    call: $ => seq(
      field('name', choice($.identifier, $.constant)),
      token.immediate('('),
      elements($),
      ')',
    ),

    self: _ => 'self',

    nil: _ => 'nil',

    true: _ => 'true',

    false: _ => 'false',

    // An integer or a float, in base 10, 16, 8 or 2, with _ between digits
    // and a suffix of its type, as in 1_i64, 1u8 or 1.5f32.
    number: _ => token(seq(
      choice(
        /[0-9](_?[0-9])*(\.[0-9](_?[0-9])*)?([eE][+-]?[0-9](_?[0-9])*)?/,
        /0x[0-9a-fA-F](_?[0-9a-fA-F])*/,
        /0o[0-7](_?[0-7])*/,
        /0b[01](_?[01])*/,
      ),
      optional(/_?([iu](8|16|32|64|128)|f(32|64))/),
    )),

    // A string in double quotes, with #{} in it, or a percent literal of a
    // string, such as %w(a b) or %q(x).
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
      $._percent_string,
    ),

    // The text of a string in double quotes. A # that does not start #{
    // is text. It is a token of its own, so that the lexer never reads a
    // comment from a # in a string.
    _double_content: _ => token.immediate(prec(1, /[^"\\#]+/)),

    _hash: _ => token.immediate(prec(1, '#')),

    _percent_string: _ => token(percent('[qQwi]?', '')),

    escape_sequence: _ => token.immediate(seq('\\', choice(
      /u\{[0-9a-fA-F ]+\}/,
      /u[0-9a-fA-F]{4}/,
      /x[0-9a-fA-F]{2}/,
      /[0-7]{1,3}/,
      /[^ux0-7]/,
    ))),

    // A #{} in a string. The token #{ has a precedence over a comment.
    interpolation: $ => seq(
      token.immediate(prec(2, '#{')),
      optional($.element),
      '}',
    ),

    // A command in back quotes.
    command: $ => seq(
      '`',
      repeat(choice(
        $._command_content,
        $._hash,
        $.escape_sequence,
        $.interpolation,
      )),
      '`',
    ),

    _command_content: _ => token.immediate(prec(1, /[^`\\#]+/)),

    // A character, as in 'a', '\n' or '\u{1F600}'.
    character: _ => token(seq(
      '\'',
      choice(/[^'\\\n]/, /\\[^\n]/, /\\u[0-9a-fA-F]{4}/, /\\u\{[0-9a-fA-F]+\}/),
      '\'',
    )),

    // A symbol, as in :name, :name?, :+ or :"a b".
    symbol: _ => token(choice(
      /:[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*[?!=]?/,
      /:"([^"\\]|\\[\s\S])*"/,
      /:(\[\]=?|<=>|===?|=~|!=|!~|!|\*\*|[+\-*\/%<>~^&|]|<<|>>|<=|>=)/,
    )),

    // A key of a hash or a named tuple, or a named argument, as in name: 1.
    // A key that starts with a capital letter is a constant and a colon, so
    // that A::B stays a constant.
    hash_key: _ => /[a-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*[?!]?:/,

    // A regular expression is a slash, a pattern on one line and a slash,
    // with flags after it, or a percent literal %r. A slash in a class in
    // brackets, as in /[/]/, does not end it.
    regex: $ => choice(
      seq(
        '/',
        field('pattern', $.regex_pattern),
        token.immediate('/'),
        optional(field('flags', $.regex_flags)),
      ),
      token(percent('r', '[imx]*')),
    ),

    regex_pattern: _ => token.immediate(prec(-1, seq(
      choice(/[^ \t/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/),
      repeat(choice(/[^/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/)),
    ))),

    regex_flags: _ => token.immediate(/[imx]+/),

    instance_variable: _ => /@[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*/,

    class_variable: _ => /@@[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*/,

    // A global variable, as in $~, $? or $1.
    global_variable: _ => token(choice(
      /\$[A-Za-z_][A-Za-z0-9_]*/,
      /\$[0-9]+\??/,
      /\$[~?!]/,
    )),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '%=', '**=', '<<=', '>>=', '&=', '|=', '^=',
      '&&=', '||=', '&+', '&-', '&*', '&+=', '&-=', '&*=',
      '==', '===', '!=', '<=>', '=~', '!~', '<', '<=', '>', '>=', '<<', '>>',
      '+', '-', '*', '**', '%', '!', '~', '&', '^', '&&', '||',
      '=>', '->', '..', '...', '?',
    )),

    // The rules come after the rules that hold keywords, such as nil,
    // because the token that comes first wins when two tokens match the
    // same text. A constant can end with ?, as in String? for a type that
    // can be nil.
    constant: _ => /[A-Z][A-Za-z0-9_]*\??/,

    identifier: _ => /[a-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*[?!]?/,

    comment: _ => /#[^\n]*/,
  },
});
