/**
 * @file A small grammar of Raku
 * @license MIT
 */

// xo writes this grammar from the documentation of Raku, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each statement. A text is a list of items:
// keywords, names, variables, literals, operators, calls, method calls and
// groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas. The highlight query
// finds the parts of a text from the order of the items, such as the name
// after sub.
//
// Some characters have two meanings, and the grammar tells them apart by
// the item before them, as the grammar perl does. An operand is a variable,
// a literal, a call, a method call or a group in parentheses or brackets,
// with the subscripts after it. After an operand, / is a division, < is the operator "less
// than", % is the operator modulo and & is a junction. In any other place,
// such as at the start of the text or after a name, a keyword, an operator
// or a block, / starts a regular expression, < starts a list of words, as
// in <a b c>, % starts a hash and & starts the name of a routine. The rules
// _run and _chunk below hold this order.
//
// A subscript comes right after an operand with no space, as in @a[0],
// %h{$k} or %h<key>, as Raku reads it.
//
// The quotes q, qq, Q and qw, the regular expressions m and rx, and the
// substitutions s and tr are tokens, with their adverbs, as in m:i/a/. A
// grammar with no external scanner cannot keep the delimiter, so each token
// knows the delimiters that people use: / | ! ' ", and the pairs (), [], {}
// and <>, with one level of nesting. A string in double quotes holds a node
// for each variable and each block that Raku interpolates, and for each
// escape sequence.
//
// A Pod block, from a line =begin to a line =end, is one token, and so is a
// line such as =head1 or =item.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'my', 'our', 'has', 'state', 'constant', 'sub', 'method', 'submethod',
  'multi', 'proto', 'only', 'class', 'role', 'grammar', 'module', 'package',
  'unit', 'token', 'rule', 'regex', 'enum', 'subset', 'is', 'does', 'but',
  'of', 'returns', 'where', 'if', 'elsif', 'else', 'unless', 'with',
  'orwith', 'without', 'for', 'loop', 'while', 'until', 'repeat', 'given',
  'when', 'default', 'return', 'last', 'next', 'redo', 'take', 'gather',
  'do', 'try', 'CATCH', 'CONTROL', 'use', 'need', 'import', 'require', 'so',
  'not', 'and', 'or', 'xor', 'andthen', 'orelse', 'eq', 'ne', 'lt', 'gt',
  'le', 'ge', 'leg', 'cmp', 'eqv', 'x', 'xx', 'div', 'mod', 'gcd', 'lcm',
  'BEGIN', 'END', 'INIT', 'ENTER', 'LEAVE', 'KEEP', 'UNDO', 'FIRST', 'NEXT',
  'LAST', 'PRE', 'POST', 'start', 'react', 'whenever', 'supply', 'await',
  'lazy', 'eager',
];

// The delimiters of a quote that the grammar knows, each one the same at
// the start and at the end.
const SINGLE = ['/', '|', '!', '\'', '"'];

// The pairs of delimiters of a quote that the grammar knows.
const PAIRS = [['(', ')'], ['[', ']'], ['{', '}'], ['<', '>']];

// A name, with - or ' between two parts and :: between two names, as in
// is-deeply, isn't or Foo::Bar.
const NAME = '[A-Za-z_][A-Za-z0-9_]*([-\'][A-Za-z_][A-Za-z0-9_]*)*(::[A-Za-z_][A-Za-z0-9_]*([-\'][A-Za-z_][A-Za-z0-9_]*)*)*';

// The adverbs of a quote, as in :i or :g or :to.
const ADVERBS = '(:!?[A-Za-z0-9]+)*';

/**
 * Returns a character for a regular expression, with a backslash before it
 * if it has a meaning in a regular expression.
 *
 * @param {string} c
 */
function esc(c) {
  return '\\^$.|?*+()[]{}/-'.includes(c) ? '\\' + c : c;
}

/**
 * Returns a regular expression that matches the text of a quote between
 * two delimiters d, with the delimiters.
 *
 * @param {string} d
 */
function single(d) {
  return `${esc(d)}([^${esc(d)}\\\\]|\\\\(.|\\n))*${esc(d)}`;
}

/**
 * Returns a regular expression that matches the text of a quote between
 * the pair of delimiters o and c, with the delimiters. The text can hold
 * one level of the same pair.
 *
 * @param {string} o
 * @param {string} c
 */
function pair(o, c) {
  const plain = `[^${esc(o)}${esc(c)}\\\\]|\\\\(.|\\n)`;
  return `${esc(o)}(${plain}|${esc(o)}(${plain})*${esc(c)})*${esc(c)}`;
}

/**
 * Returns a regular expression that matches the text of a quote with one
 * part, as in q(a) or m/a/. White space can come before a pair.
 */
function onePart() {
  return `(${SINGLE.map(single).join('|')}|\\s*(${PAIRS.map(([o, c]) => pair(o, c)).join('|')}))`;
}

/**
 * Returns a regular expression that matches the text of a substitution, as
 * in s/a/b/ or tr/a-z/A-Z/.
 */
function twoParts() {
  const singles = SINGLE.map(d => {
    const body = `([^${esc(d)}\\\\]|\\\\(.|\\n))*`;
    return `${esc(d)}${body}${esc(d)}${body}${esc(d)}`;
  });
  return `(${singles.join('|')})`;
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
  name: 'raku',

  extras: $ => [
    /\s/,
    $.comment,
    $.doc_comment,
    $.pod,
  ],

  word: $ => $.identifier,

  // A name is the name of a call when ( comes right after it, and a name
  // alone in other places. The parser tries both.
  conflicts: $ => [
    [$._run],
  ],

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => seq(
      optional($._items),
      repeat(seq(choice(',', ')', ']', '}'), optional($._items))),
    ),

    // A list of items. A _chunk ends in a place where a regular expression
    // can come, and a _run ends after an operand.
    _items: $ => choice(
      seq(repeat1($._chunk), optional($._run)),
      $._run,
    ),

    _chunk: $ => choice(
      $._prefix,
      seq($._run, $._prefix),
    ),

    _run: $ => seq(
      choice(
        $.regex,
        $.words,
        alias($._hash, $.variable),
        alias($._code, $.variable),
        $._operand,
      ),
      repeat(choice($._operand, $.subscript)),
    ),

    // The items that a regular expression can follow.
    _prefix: $ => choice(
      $.keyword,
      $.identifier,
      $.operator,
      $.colonpair,
      $.block,
      ';',
      ':',
      '->',
    ),

    _operand: $ => choice(
      $.variable,
      $.number,
      $.version,
      $.string,
      $.quote,
      $.match,
      $.substitution,
      $.list,
      $.array,
      $.call,
      $.method,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a routine or a list.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or a hash.
    block: $ => seq('{', elements($), '}'),

    // A subscript right after an operand, with no space, as in @a[0],
    // %h{$k} or %h<key>.
    subscript: $ => choice(
      seq(alias(token.immediate(prec(1, '[')), '['), elements($), ']'),
      seq(alias(token.immediate(prec(1, '{')), '{'), elements($), '}'),
      alias(token.immediate(prec(1, /<[^<>\n]*>/)), $.words),
    ),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the key of a
    // hash before =>.
    element: $ => $._items,

    // A method call, as in $x.say, .^name or $obj.new(1).
    method: $ => seq(
      choice('.', '.^', '.?', '.+', '.*', '.&'),
      choice($.identifier, $.call),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A scalar or an array, with an optional twigil, as in $x, $.name,
    // $!name, $*OUT, $^a, @list, $0, $/ or $<name>.
    variable: _ => token(choice(
      new RegExp(`[$@][.!*?^:=~]?${NAME}`),
      /\$[0-9]+/,
      /\$<[A-Za-z_][\w-]*>/,
      /[$@][\/_!¢]/,
      /[$@]/,
    )),

    // A hash, as in %h, %*ENV or %_.
    _hash: _ => token(choice(new RegExp(`%[.!*?^:=~]?${NAME}`), '%_')),

    // The name of a routine, as in &foo or &infix:<+>.
    _code: _ => new RegExp(`&[.!*?^:=~]?${NAME}(:<[^>\\n]*>)?`),

    // A pair in the colon form, as in :name, :!name or :name(1).
    colonpair: _ => new RegExp(`:!?${NAME}`),

    // A number is a decimal number with an optional exponent, or a
    // hexadecimal, octal or binary integer, with _ between digits. An i
    // after a number makes it imaginary.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?i?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[bB][01_]+/,
      /0[oO][0-7_]+/,
      /0[dD][0-9_]+/,
    )),

    // A version, as in v6 or v6.d.
    version: _ => /v[0-9]+(\.[0-9a-z*]+)*\+?/,

    // A string in single quotes or in corner brackets, or a string in
    // double quotes with the variables and the blocks that Raku
    // interpolates. A string can hold a newline.
    string: $ => choice(
      /'([^'\\]|\\(.|\n))*'/,
      /「[^」]*」/,
      seq(
        '"',
        repeat(choice(
          $.string_content,
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('"'),
      ),
    ),

    // The text of a string in double quotes. A $, an @ or a { that does
    // not start an interpolation is text.
    string_content: _ => choice(
      token.immediate(prec(1, /[^"\\$@{]+/)),
      token.immediate(prec(1, /[$@{]/)),
    ),

    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /x[0-9a-fA-F]+/,
      /x\[[0-9a-fA-F,\s]+\]/,
      /c\[[^\]\n]*\]/,
      /o[0-7]+/,
      /./,
      /\n/,
    )))),

    // A variable in a string in double quotes, with its subscripts and
    // method calls, as in $x, @list[], %h{'key'}, $obj.name() or $h<key>,
    // or a block, as in {$x + 1}.
    interpolation: _ => token.immediate(prec(2, choice(
      seq(
        choice(
          new RegExp(`\\$[.!*?^]?${NAME}`),
          /\$[0-9]+/,
          /\$<[A-Za-z_][\w-]*>/,
          new RegExp(`[@%&][.!*?^]?${NAME}`),
        ),
        repeat(choice(
          /\[[^\]"\n]*\]/,
          /\{[^}"\n]*\}/,
          /<[^>"\n]*>/,
          new RegExp(`\\.${NAME}\\([^)"\\n]*\\)`),
        )),
      ),
      /\{[^}"\n]*\}/,
    ))),

    // A list of words, as in <a b c> or «a $b».
    words: _ => token(choice(
      /<[^<>=\s][^<>\n]*>/,
      /<>/,
      /«[^»]*»/,
    )),

    // A quote q, qq, Q or qw, with its adverbs, as in qw<a b c> or q:w/a/.
    quote: _ => token(new RegExp(`(qq|qw|qqw|q|Q)${ADVERBS}${onePart()}`)),

    // A regular expression m or rx, with its adverbs, as in m:i/a/ or
    // rx{a+}.
    match: _ => token(new RegExp(`(m|rx)${ADVERBS}${onePart()}`)),

    // A substitution s or tr, as in s:g/a/b/ or tr/a..z/A..Z/.
    substitution: _ => token(new RegExp(`(s|tr|S|TR)${ADVERBS}${twoParts()}`)),

    // A regular expression in slashes, as in /a+/. The token has a
    // precedence above the operator //, so that split //, $s holds a
    // regular expression.
    regex: _ => token(prec(1, /\/([^\/\\\n]|\\.)*\//)),

    operator: _ => token(choice(
      '=', ':=', '::=', '+=', '-=', '*=', '/=', '~=', '.=', '//=', '||=',
      '&&=', '==', '!=', '===', '=:=', '=~=', '~~', '!~~', '<', '>', '<=',
      '>=', '<=>', '+', '-', '*', '/', '%', '%%', '**', '~', '?', '!', '??',
      '!!', '&&', '||', '//', '^^', '&', '|', '^', '..', '..^', '^..',
      '^..^', '...', '=>', '-->', '++', '--', '>>', '<<', '»', '«',
      '\\',
    )),

    // A Pod block, from a line =begin to a line that starts with =end, or
    // to the end of the text, or one line such as =head1 or =item.
    pod: _ => token(choice(
      seq(
        /=begin[ \t][^\n]*/,
        repeat(seq('\n', /([^=\n][^\n]*|=([^e\n][^\n]*|e([^n\n][^\n]*|n([^d\n][^\n]*)?)?)?)?/)),
        optional(seq('\n', /=end[^\n]*/)),
      ),
      /=(head[1-6]|item[1-9]?|para|comment|for|config|code|defn|table)([ \t][^\n]*)?/,
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => new RegExp(NAME),

    // A comment is # to the end of the line, or a comment in a line, as in
    // #`(text).
    comment: _ => token(choice(
      prec(-1, /#[^\n]*/),
      /#`\([^)]*\)/,
      /#`\[[^\]]*\]/,
      /#`\{[^}]*\}/,
      /#`<[^>]*>/,
    )),

    // A comment of a declaration, as in #| text or #= text.
    doc_comment: _ => token(/#[|=][^\n]*/),
  },
});
