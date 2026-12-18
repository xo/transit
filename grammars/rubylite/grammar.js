/**
 * @file A small grammar of Ruby
 * @license MIT
 */

// xo writes this grammar from the documentation of the syntax of Ruby 3.4,
// for the code blocks of Markdown (D145). It lives next to the fixture
// grammar ruby, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A text is a list of items:
// keywords, names, constants, variables, symbols, literals, operators,
// calls, method names after a dot and groups in parentheses, brackets or
// braces. A line break is white space, so the grammar reads no block, and a
// missing end does not change the tree. A group holds its items in nodes
// element, one for each part between two commas. The highlight query finds
// the parts of a text from the order of the items, such as the name after
// def.
//
// A slash starts a regular expression or it is a division, and the grammar
// tells them apart by the item before it, as the grammar javascriptlite
// does. An operand is a name, a constant, a variable, a literal or a group
// in parentheses or brackets. After an operand, a slash is a division. In
// any other place, such as at the start of the text or after an operator,
// a keyword or a comma, a slash starts a regular expression. So a / b
// holds a division, and x =~ /a/ holds a regular expression. The
// parameters of a block, as in do |x| or { |x| }, come in the same places
// as a regular expression, and after an operand a | is an operator.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "def". The token identifier is the word of
// the grammar. self, super, nil, true and false are nodes of their own.
//
// A call is a name with ( right after it, with no space. A call with no
// parentheses, as in puts x, is a name and its arguments.
//
// The grammar needs no external scanner. A percent literal, such as
// %w[a b], is one token, and its delimiters do not nest. A heredoc needs
// the delimiter of its first line to find its end. A grammar with no
// external scanner cannot keep the delimiter, so the grammar knows the
// delimiters in DELIMITERS. The body of the heredoc starts at the end of
// the line of <<~EOS, and one token reads its lines up to the first line
// that holds only one of these delimiters. The rest of the line of <<~EOS,
// such as .strip or , x), reads as items. If the delimiter is another
// word, << is an operator, and the lines of the body read as items.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'alias', 'and', 'begin', 'break', 'case', 'class', 'def', 'defined?',
  'do', 'else', 'elsif', 'end', 'ensure', 'for', 'if', 'in', 'module',
  'next', 'not', 'or', 'redo', 'rescue', 'retry', 'return', 'then', 'undef',
  'unless', 'until', 'when', 'while', 'yield',
];

// The delimiters of a heredoc that the grammar knows.
const DELIMITERS = [
  'EOS', 'EOF', 'EOT', 'EOM', 'EOL', 'END', 'TEXT', 'TXT', 'MSG', 'DOC',
  'HEREDOC', 'SQL', 'HTML', 'XML', 'JSON', 'YAML', 'RUBY', 'SH',
];

// The pairs of delimiters of a percent literal. A delimiter that is not an
// opening bracket also closes the literal.
const PERCENT_DELIMITERS = [
  ['\\(', '\\)'], ['\\[', '\\]'], ['\\{', '\\}'], ['<', '>'], ['\\|', '\\|'],
  ['!', '!'], ['/', '/'], ['\\^', '\\^'], ['~', '~'],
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
 * such as %w[a b] for the kinds wW.
 *
 * @param {string} kinds
 * @param {string} suffix the pattern after the closing delimiter
 */
function percent(kinds, suffix) {
  const bodies = PERCENT_DELIMITERS.map(([open, close]) =>
    `${open}([^\\\\${close}]|\\\\[\\s\\S])*${close}`);
  return new RegExp(`%${kinds}(${bodies.join('|')})${suffix}`);
}

/**
 * Returns a regular expression that matches the rest of a line, with its
 * newline, after the characters of the node of a trie. The line is not one
 * of the words of the trie.
 *
 * @param {Map<string, any>} node
 * @param {boolean} word whether the characters of the node are a word
 * @param {string} skip the characters that the first character cannot be
 */
function notWords(node, word, skip) {
  const alts = [];
  if (!word) {
    alts.push('\\n');
  }
  const next = [...node.keys()].filter(c => c !== '').join('');
  alts.push(`[^\\n${skip}${next}][^\\n]*\\n`);
  for (const c of next) {
    alts.push(c + notWords(node.get(c), node.get(c).has(''), ''));
  }
  return `(${alts.join('|')})`;
}

/**
 * Returns a regular expression that matches one line of the body of a
 * heredoc, with its newline, that is not a line of a delimiter of
 * DELIMITERS. The line can start with spaces and tabs.
 */
function bodyLine() {
  const root = new Map();
  for (const d of DELIMITERS) {
    let node = root;
    for (const c of d) {
      if (!node.has(c)) {
        node.set(c, new Map());
      }
      node = node.get(c);
    }
    node.set('', new Map());
  }
  return `[ \\t]*${notWords(root, false, ' \\t')}`;
}

module.exports = grammar({
  name: 'rubylite',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  // At a heredoc in a group, the parser tries both a heredoc in the
  // element and a heredoc that holds the closing parenthesis. The
  // parenthesis in the rest of the first line tells them apart.
  conflicts: $ => [
    [$._items],
    [$._run],
  ],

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
      ':',
      ';',
    ),

    // The operators that only an operand can come before.
    _infix: $ => alias(choice('/', '/=', '|'), $.operator),

    _operand: $ => choice(
      $._simple,
      $.heredoc,
    ),

    // The operands that the rest of the line of a heredoc can hold.
    _simple: $ => choice(
      $.identifier,
      $.constant,
      $.instance_variable,
      $.class_variable,
      $.global_variable,
      $.self,
      $.super,
      $.nil,
      $.true,
      $.false,
      $.number,
      $.string,
      $.subshell,
      $.symbol,
      $.list,
      $.array,
      $.call,
      $.member,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call. A heredoc
    // can hold the closing parenthesis, as in foo(<<~EOS).
    list: $ => seq('(', elements($), $._close_parenthesis),

    _close_parenthesis: $ => choice(')', alias($._heredoc_parenthesis, $.heredoc)),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a hash or a block.
    object: $ => seq('{', elements($), '}'),

    element: $ => $._items,

    // The parameters of a block, as in do |a, (b, c), *rest, k: 1, &blk|.
    block_parameters: $ => seq(
      '|',
      repeat(choice(
        $.identifier,
        $.hash_key,
        $.operator,
        $.list,
        $.number,
        $.string,
        $.symbol,
        $.constant,
        $.nil,
        $.true,
        $.false,
        ',',
        ';',
      )),
      '|',
    ),

    // The name of a method after a dot, as in a.b, a&.b and a.b(), or a
    // constant or a method after ::, as in A::B.
    member: $ => seq(
      choice('.', '&.', '::'),
      choice($.identifier, $.constant, $.call),
    ),

    call: $ => seq(
      field('name', choice($.identifier, $.constant)),
      token.immediate('('),
      elements($),
      $._close_parenthesis,
    ),

    self: _ => 'self',

    super: _ => 'super',

    nil: _ => 'nil',

    true: _ => 'true',

    false: _ => 'false',

    // An integer, a float, a rational or an imaginary number, in base 10,
    // 16, 8 or 2, with _ between two digits.
    number: _ => token(choice(
      /[0-9](_?[0-9])*(\.[0-9](_?[0-9])*)?([eE][+-]?[0-9](_?[0-9])*)?r?i?/,
      /0[xX][0-9a-fA-F](_?[0-9a-fA-F])*/,
      /0[oO]?[0-7](_?[0-7])*/,
      /0[bB][01](_?[01])*/,
      /0[dD][0-9](_?[0-9])*/,
    )),

    // A string in double quotes, with #{} in it, a string in single quotes,
    // or a percent literal of a string, such as %w[a b] or %Q(x).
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
      $._single_string,
      $._percent_string,
    ),

    // The text of a string in double quotes. A # that does not start #{
    // is text. It is a token of its own, so that the lexer never reads a
    // comment from a # in a string.
    _double_content: _ => token.immediate(prec(1, /[^"\\#]+/)),

    _hash: _ => token.immediate(prec(1, '#')),

    _single_string: _ => /'([^'\\]|\\[\s\S])*'/,

    _percent_string: _ => token(percent('[qQwWx]?', '')),

    escape_sequence: _ => token.immediate(seq('\\', choice(
      /u\{[0-9a-fA-F ]+\}/,
      /u[0-9a-fA-F]{4}/,
      /x[0-9a-fA-F]{1,2}/,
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
    subshell: $ => seq(
      '`',
      repeat(choice(
        $._subshell_content,
        $._hash,
        $.escape_sequence,
        $.interpolation,
      )),
      '`',
    ),

    _subshell_content: _ => token.immediate(prec(1, /[^`\\#]+/)),

    // A symbol, as in :name, :name?, :Name, :@x, :+ or :"a b", or a percent
    // literal of symbols, as in %i[a b].
    symbol: _ => token(choice(
      /:[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*[?!=]?/,
      /:@@?[A-Za-z_][A-Za-z0-9_]*/,
      /:\$[A-Za-z_][A-Za-z0-9_]*/,
      /:"([^"\\]|\\[\s\S])*"/,
      /:'([^'\\]|\\[\s\S])*'/,
      /:(\[\]=?|<=>|===?|=~|!=|!~|!|\*\*|[+\-]@?|[*\/%<>~^&|]|<<|>>|<=|>=)/,
      percent('[iIs]', ''),
    )),

    // A key of a hash or a keyword argument, as in name: 1. A key that
    // starts with a capital letter is a constant and a colon, so that A::B
    // stays a constant.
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
      token(percent('r', '[imxounse]*')),
    ),

    regex_pattern: _ => token.immediate(prec(-1, seq(
      choice(/[^ \t/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/),
      repeat(choice(/[^/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/)),
    ))),

    regex_flags: _ => token.immediate(/[imxounse]+/),

    // A heredoc, as in <<~EOS, <<-EOS, <<EOS or <<~'EOS', with a delimiter
    // of DELIMITERS. The rest of the first line reads as items, and the
    // body starts at the end of that line.
    heredoc: $ => seq(
      $.heredoc_start,
      optional($._heredoc_rest),
      $.heredoc_body,
      $.heredoc_end,
    ),

    // A heredoc that holds the closing parenthesis of a group in the rest
    // of its first line, as in foo(<<~EOS) or foo(<<~EOS.strip, x).
    _heredoc_parenthesis: $ => seq(
      $.heredoc_start,
      optional($._heredoc_rest),
      ')',
      optional($._heredoc_rest),
      $.heredoc_body,
      $.heredoc_end,
    ),

    _heredoc_rest: $ => repeat1(choice($._simple, $.operator, '/', '|', ',', ':')),

    heredoc_start: _ => token(prec(1, new RegExp(
      `<<[~-]?(${DELIMITERS.map(d => `${d}|'${d}'|"${d}"|\`${d}\``).join('|')})`,
    ))),

    // The body starts with the line break at the end of the first line.
    heredoc_body: _ => token(prec(1, new RegExp(`\\n(${bodyLine()})*`))),

    heredoc_end: _ => token(prec(1, new RegExp(`(${DELIMITERS.join('|')})`))),

    instance_variable: _ => /@[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*/,

    class_variable: _ => /@@[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*/,

    // A global variable, as in $stdout, $0, $1, $! or $-w.
    global_variable: _ => token(choice(
      /\$[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*/,
      /\$[0-9]+/,
      /\$[!@&`'+~=\/\\,;.<>*$?:"_]/,
      /\$-[A-Za-z0-9_]/,
    )),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '%=', '**=', '<<=', '>>=', '&=', '|=', '^=',
      '&&=', '||=',
      '==', '===', '!=', '<=>', '=~', '!~', '<', '<=', '>', '>=', '<<', '>>',
      '+', '-', '*', '**', '%', '!', '~', '&', '^', '&&', '||',
      '=>', '->', '..', '...', '?',
    )),

    // The rules come after the rules that hold keywords, such as nil,
    // because the token that comes first wins when two tokens match the
    // same text.
    constant: _ => /[A-Z][A-Za-z0-9_]*/,

    identifier: _ => /[a-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*[?!]?/,

    // A comment is # to the end of the line, or the lines from =begin to
    // =end.
    comment: _ => token(choice(
      /#[^\n]*/,
      /=begin[^\n]*\n((([^=\n]|=[^e\n]|=e[^n\n]|=en[^d\n])[^\n]*|=|=e|=en)?\n)*=end[^\n]*/,
    )),
  },
});
