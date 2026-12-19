/**
 * @file A small grammar of Perl
 * @license MIT
 */

// xo writes this grammar from the documentation of Perl 5, for the code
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
// A slash starts a regular expression or it is a division, and the grammar
// tells them apart by the item before it, as javascriptlite does. An
// operand is a variable, a literal, a call, a method call or a group in
// parentheses or brackets, with the subscripts after it. After an operand,
// / is a division, % is the operator modulo, & is the operator "bitwise
// and", * is a multiplication and < is the operator "less than". In any
// other place, such as at the start of the text or after a name, a keyword,
// an operator or a block, / starts a regular expression, % starts a hash, &
// starts the name of a sub, * starts a typeglob and < starts a read of a
// file handle, as in <STDIN>. A name is not an operand, because a name is
// often a function that takes a regular expression, as in split /,/. The
// rules _run and _chunk below hold this order.
//
// The quotes q, qq, qw and qx, the regular expressions m and qr, and the
// substitutions s, tr and y are tokens. A grammar with no external scanner
// cannot keep the delimiter, so each token knows the delimiters that people
// use: / | ! # : ~ @ % ^ + ' ", and the pairs (), [], {} and <>, with one
// level of nesting. The quotes q, qq, qw and qx can have white space before
// a pair, as in qw (a b). A string in double quotes holds a node for each
// variable that Perl interpolates, and for each escape sequence. The other
// quotes do not.
//
// A heredoc needs the delimiter of its first line to find its end, so the
// grammar knows the delimiters that people use most: EOF, EOT, END, EOL,
// EOM, EOS, HERE, HEREDOC, HTML, SQL and TEXT, plain or in quotes. The rest
// of the line after the start of a heredoc, such as ; or ), is a token of
// the heredoc, because the body starts on the next line. One token reads
// the lines of the body up to the first line that holds only one of these
// delimiters. If the delimiter is another word, << is an operator, and the
// lines of the body are read as code.
//
// A POD block, from a line such as =pod or =head1 to a line =cut, is one
// token, and so is the text after __END__ or __DATA__.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'my', 'our', 'local', 'state', 'sub', 'return', 'if', 'elsif', 'else',
  'unless', 'while', 'until', 'for', 'foreach', 'do', 'last', 'next', 'redo',
  'goto', 'use', 'no', 'require', 'package', 'and', 'or', 'not', 'xor', 'eq',
  'ne', 'lt', 'gt', 'le', 'ge', 'cmp', 'x', 'BEGIN', 'END', 'INIT', 'CHECK',
  'UNITCHECK', 'continue', '__PACKAGE__', '__FILE__', '__LINE__', '__SUB__',
];

// The delimiters of a heredoc that the grammar knows.
const DELIMITERS = [
  'EOF', 'EOT', 'END', 'EOL', 'EOM', 'EOS', 'HERE', 'HEREDOC', 'HTML', 'SQL',
  'TEXT',
];

// The delimiters of a quote that the grammar knows, each one the same at
// the start and at the end.
const SINGLE = ['/', '|', '!', '#', ':', '~', '@', '%', '^', '+', '\'', '"'];

// The pairs of delimiters of a quote that the grammar knows.
const PAIRS = [['(', ')'], ['[', ']'], ['{', '}'], ['<', '>']];

// A name, with :: between its parts, as in Foo::Bar.
const NAME = '(::)?[A-Za-z_][A-Za-z0-9_]*(::[A-Za-z_][A-Za-z0-9_]*)*(::)?';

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
 * part, as in q(a) or m/a/.
 *
 * @param {boolean} space whether white space can come before a pair
 */
function onePart(space) {
  const ws = space ? '\\s*' : '';
  return `(${SINGLE.map(single).join('|')}|${ws}(${PAIRS.map(([o, c]) => pair(o, c)).join('|')}))`;
}

/**
 * Returns a regular expression that matches the text of a substitution, as
 * in s/a/b/ or s{a}{b}.
 */
function twoParts() {
  const singles = SINGLE.map(d => {
    const body = `([^${esc(d)}\\\\]|\\\\(.|\\n))*`;
    return `${esc(d)}${body}${esc(d)}${body}${esc(d)}`;
  });
  const pairs = PAIRS.map(([o, c]) => pair(o, c)).join('|');
  return `(${singles.join('|')}|(${pairs})\\s*(${pairs}))`;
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
  name: 'perl',

  extras: $ => [
    /\s/,
    $.comment,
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
      optional($.data_section),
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
        $.heredoc,
        $.readline,
        alias($._hash, $.variable),
        alias($._code, $.variable),
        alias($._glob, $.variable),
        $._operand,
      ),
      repeat(choice($._operand, $.subscript)),
    ),

    // The items that a regular expression can follow.
    _prefix: $ => choice(
      $.keyword,
      $.identifier,
      $.operator,
      $.block,
      ';',
      ':',
    ),

    _operand: $ => choice(
      $.variable,
      $.deref,
      $.number,
      $.version,
      $.string,
      $.command,
      $.quote,
      $.match,
      $.substitution,
      $.list,
      $.array,
      $.call,
      $.method,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a function or a
    // list.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as a reference to an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or a reference to a hash.
    block: $ => seq('{', elements($), '}'),

    // A subscript right after an operand, with no space, as in $a[0] or
    // $h{key}. It is not an operand, so it cannot start a run of items, and
    // the braces in foo({ a => 1 }) are a block.
    subscript: $ => choice(
      seq(alias(token.immediate(prec(1, '[')), '['), elements($), ']'),
      seq(alias(token.immediate(prec(1, '{')), '{'), elements($), '}'),
    ),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the key of a
    // hash before =>.
    element: $ => $._items,

    // A method call or a dereference after ->, as in $obj->name(1),
    // Foo->new, $ref->[0], $ref->{key} or $code->(1).
    method: $ => seq(
      '->',
      choice(
        $.identifier,
        $.call,
        $.list,
        $.array,
        alias($.block, $.subscript),
        $.variable,
      ),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A scalar, as in $x, $Foo::x, $#a, $$ref, $_, $1, $! or ${^MATCH},
    // or an array, as in @a, @$ref or @_.
    variable: _ => token(choice(
      new RegExp(`\\$#?\\$*(${NAME}|\\^[A-Z]|\\{\\^[A-Za-z_]+\\}|[0-9]+)`),
      /\$[&+!@\/\\,.|?*:$-]/,
      new RegExp(`@\\$*${NAME}`),
      /@[+-]/,
    )),

    // A hash, as in %h, %$ref or %ENV.
    _hash: _ => token(choice(new RegExp(`%\\$*${NAME}`), /%[+-]/)),

    // The name of a sub, as in &foo or &$code.
    _code: _ => new RegExp(`&\\$*${NAME}`),

    // A typeglob, as in *STDOUT.
    _glob: _ => new RegExp(`\\*${NAME}`),

    // A dereference of a block, as in ${ $ref }, @{ $x->{list} } or
    // %{ $h }.
    deref: $ => seq(
      choice('${', '@{', '%{', '$#{', '&{', '*{'),
      elements($),
      '}',
    ),

    // A number is a decimal number with an optional exponent, or a
    // hexadecimal, octal or binary integer, with _ between digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[bB][01_]+/,
      /0[oO][0-7_]+/,
    )),

    // A version string, as in v5.36.0.
    version: _ => /v[0-9]+(\.[0-9]+)+/,

    // A string in single quotes, or in double quotes with the variables
    // that Perl interpolates. A string can hold a newline.
    string: $ => choice(
      /'([^'\\]|\\(.|\n))*'/,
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

    // The text of a string in double quotes. A $ or an @ that does not
    // start a variable is text.
    string_content: _ => choice(
      token.immediate(prec(1, /[^"\\$@]+/)),
      token.immediate(prec(1, /[$@]/)),
    ),

    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /x\{[0-9a-fA-F]+\}/,
      /x[0-9a-fA-F]{1,2}/,
      /N\{[^}\n]*\}/,
      /c./,
      /[0-7]{1,3}/,
      /./,
      /\n/,
    )))),

    // A variable in a string in double quotes, with its subscripts, as in
    // $x, ${x}, @list, $h{key}, $a[0] or $r->{key}.
    interpolation: _ => token.immediate(prec(2, seq(
      choice(
        new RegExp(`\\$#?\\$*(${NAME}|\\{\\^?[A-Za-z_][A-Za-z0-9_]*\\}|[0-9]+)`),
        /\$[&!@\/\\,.;$]/,
        new RegExp(`@\\$*(${NAME}|\\{[A-Za-z_][A-Za-z0-9_]*\\})`),
      ),
      repeat(choice(
        /\[[^\]"\n]*\]/,
        /\{[^}"\n]*\}/,
        /->[\[{][^\]}"\n]*[\]}]/,
      )),
    ))),

    // A command in backquotes.
    command: _ => /`([^`\\]|\\(.|\n))*`/,

    // A quote q, qq, qw or qx, as in qw(a b c).
    quote: _ => token(new RegExp(`q[qwx]?${onePart(true)}`)),

    // A regular expression m or qr, as in m/a/i or qr{a}x.
    match: _ => token(new RegExp(`(m|qr)${onePart(false)}[a-zA-Z]*`)),

    // A substitution s, tr or y, as in s/a/b/g or tr/a-z/A-Z/.
    substitution: _ => token(new RegExp(`(s|tr|y)${twoParts()}[a-zA-Z]*`)),

    // A regular expression in slashes, as in /a+/i. The token has a
    // precedence above the operator //, so that split //, $s holds a
    // regular expression.
    regex: _ => token(prec(1, /\/([^\/\\\n]|\\.)*\/[a-zA-Z]*/)),

    // A read of a file handle, as in <STDIN>, <$fh> or <>.
    readline: _ => /<\$?[A-Za-z_:]*>/,

    // A heredoc with a delimiter of DELIMITERS. The body ends at the first
    // line that holds only one of the delimiters, which is not always the
    // delimiter of the first line.
    heredoc: $ => seq(
      alias(
        token(prec(1, new RegExp(`<<~?(${DELIMITERS.map(d => `${d}|'${d}'|"${d}"`).join('|')})`))),
        $.heredoc_start,
      ),
      alias(token.immediate(/[^\n]*\n/), $.heredoc_rest),
      optional(alias(token.immediate(new RegExp(`(${bodyLine()})+`)), $.heredoc_body)),
      optional(alias(token.immediate(new RegExp(`[ \\t]*(${DELIMITERS.join('|')})`)), $.heredoc_end)),
    ),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '/=', '.=', '%=', 'x=', '**=', '&=', '|=', '^=',
      '<<=', '>>=', '&&=', '||=', '//=',
      '==', '!=', '<=>', '<', '>', '<=', '>=', '=~', '!~',
      '+', '-', '*', '/', '%', '**', '.', '..', '...', '++', '--',
      '!', '~', '\\', '&', '|', '^', '<<', '>>', '&&', '||', '//', '?',
      '=>',
    )),

    // A POD block, from a line such as =pod or =head1 to a line that starts
    // with =cut, or to the end of the text.
    pod: _ => token(seq(
      /=(pod|head[1-6]|over|item|back|begin|end|for|encoding)([ \t][^\n]*)?/,
      repeat(seq('\n', /([^=\n][^\n]*|=([^c\n][^\n]*|c([^u\n][^\n]*|u([^t\n][^\n]*)?)?)?)?/)),
      optional(seq('\n', /=cut[^\n]*/)),
    )),

    // The text after __END__ or __DATA__, which is not code.
    data_section: _ => token(prec(1, /__(END|DATA)__(.|\n)*/)),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => new RegExp(NAME),

    comment: _ => token(prec(-1, /#[^\n]*/)),
  },
});
