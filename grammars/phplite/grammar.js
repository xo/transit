/**
 * @file A small grammar of PHP
 * @license MIT
 */

// xo writes this grammar from the language reference of the PHP manual,
// for the code blocks of Markdown (D145). It lives next to the fixture
// grammar php, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// file of PHP is text, which is HTML, with blocks of PHP code in it. A
// block starts with <?php, <?= or <? and ends with ?>, or at the end of
// the file. The injection query gives the text to the grammar htmllite.
//
// A code block of Markdown often holds PHP code with no <?php at its
// start. So the grammar reads the start of a text as code when the text
// does not start with <. The code runs up to the first ?>, and the text
// after it is HTML. A text that starts with < is HTML up to the first
// block of PHP, as in a file of PHP.
//
// The grammar does not read the form of each statement. A block of PHP is
// a list of items: keywords, variables, names, casts, calls, the names of
// members after ->, ?-> and ::, literals, operators, attributes and groups
// in parentheses, brackets or braces. A group holds its items in nodes
// element, one for each part between two commas. The highlight query
// finds the parts of a statement from the order of the items, such as the
// name after function.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "function". The token name is the word of
// the grammar. A keyword is in lower case. true, false and null are nodes
// of their own, in lower case, in capitals or with a capital first letter.
//
// A call is a name with ( right after it, with no space.
//
// The grammar needs no external scanner. A string in double quotes holds a
// node variable for each $name, and a node interpolation for each {$...}
// and ${...}. A heredoc and a nowdoc need the delimiter of their first
// line to find their end. A grammar with no external scanner cannot keep
// the delimiter, so the grammar knows the delimiters in DELIMITERS. One
// token reads the lines of the body up to the first line that starts with
// one of these delimiters and no other letter or digit after it. If the
// delimiter is another word, <<< is an operator, and the lines of the body
// read as items.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'and', 'as', 'break', 'case', 'catch', 'class', 'clone',
  'const', 'continue', 'declare', 'default', 'do', 'echo', 'else', 'elseif',
  'empty', 'enddeclare', 'endfor', 'endforeach', 'endif', 'endswitch',
  'endwhile', 'enum', 'eval', 'exit', 'die', 'extends', 'final', 'finally',
  'fn', 'for', 'foreach', 'function', 'global', 'goto', 'if', 'implements',
  'include', 'include_once', 'instanceof', 'insteadof', 'interface', 'isset',
  'list', 'match', 'namespace', 'new', 'or', 'print', 'private',
  'protected', 'public', 'readonly', 'require', 'require_once', 'return',
  'static', 'switch', 'throw', 'trait', 'try', 'unset', 'use', 'var',
  'while', 'xor', 'yield',
];

// The delimiters of a heredoc and a nowdoc that the grammar knows.
const DELIMITERS = [
  'EOT', 'EOD', 'EOF', 'EOS', 'EOL', 'EOM', 'END', 'TEXT', 'TXT', 'MSG',
  'HTML', 'SQL', 'JSON', 'XML', 'CSS', 'JS', 'HEREDOC', 'NOWDOC',
];

// The characters that a name of PHP holds, in a class of a regular
// expression, with no brackets.
const NAME_CHARS = 'A-Za-z0-9_\\u0080-\\uFFFF';

// The types of a cast, as in (int).
const CASTS = [
  'int', 'integer', 'bool', 'boolean', 'float', 'double', 'real', 'string',
  'array', 'object', 'unset', 'binary',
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
 * Returns a regular expression that matches the rest of a line, with its
 * newline, after the characters of the node of a trie. The line does not
 * start with a word of the trie that has no letter or digit after it.
 *
 * @param {Map<string, any>} node
 * @param {boolean} word whether the characters of the node are a word
 * @param {string} skip the characters that the first character cannot be
 */
function notWords(node, word, skip) {
  const next = [...node.keys()].filter(c => c !== '');
  const alts = [];
  if (word) {
    // After a whole word, only a letter or a digit keeps the line in the
    // body. The letters of the trie go on in the branches below.
    let chars = '';
    for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_') {
      if (!next.includes(c)) {
        chars += c;
      }
    }
    alts.push(`[${chars}\\u0080-\\uFFFF][^\\n]*\\n`);
  } else {
    alts.push('\\n');
    alts.push(`[^\\n${skip}${next.join('')}][^\\n]*\\n`);
  }
  for (const c of next) {
    alts.push(c + notWords(node.get(c), node.get(c).has(''), ''));
  }
  return `(${alts.join('|')})`;
}

/**
 * Returns a regular expression that matches one line of the body of a
 * heredoc, with its newline, that does not close a heredoc of a delimiter
 * of DELIMITERS. The line can start with spaces and tabs.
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
  name: 'phplite',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.name,

  rules: {
    // A text that does not start with < starts with code, as a code block
    // of Markdown often does.
    // The token text cannot come first, so the lexer does not read code at
    // the start as text.
    program: $ => optional(choice(
      alias($._code, $.php_block),
      alias($._last_block, $.php_block),
      seq(
        choice(
          alias($._start_text, $.text),
          alias($._start_block, $.php_block),
          $.php_block,
        ),
        repeat(choice($.text, $.php_block)),
        optional(alias($._last_block, $.php_block)),
      ),
    )),

    // Code at the start of the text, with no <?php, up to the first ?>.
    _start_block: $ => seq($._code, $.php_end_tag),

    php_block: $ => seq($.php_tag, optional($._code), $.php_end_tag),

    // The last block of PHP can end at the end of the text, with no ?>.
    _last_block: $ => seq($.php_tag, optional($._code)),

    _code: $ => repeat1(choice($._item, ',')),

    php_tag: _ => token(choice(/<\?[pP][hH][pP]/, '<?=', '<?')),

    php_end_tag: _ => '?>',

    // The text between two blocks of PHP. A < that does not start <? is
    // text.
    text: _ => token(prec(1, /([^<]|<+[^<?])+/)),

    // The text at the start of a text that starts with <.
    _start_text: _ => token(prec(1, /<+[^<?]([^<]|<+[^<?])*/)),

    _item: $ => choice(
      $.keyword,
      $.variable,
      $.name,
      $.call,
      $.member,
      $.cast,
      $.string,
      $.heredoc,
      $.number,
      $.true,
      $.false,
      $.null,
      $.attribute,
      $.operator,
      '\\',
      ':',
      ';',
      $.list,
      $.array,
      $.object,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the arguments of a call.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or the body of a class.
    object: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // An attribute, as in #[Route("/")].
    attribute: $ => seq('#[', elements($), ']'),

    // A variable, as in $name or $$name.
    variable: _ => new RegExp(`\\$+[A-Za-z_\\u0080-\\uFFFF][${NAME_CHARS}]*`),

    // A member after ->, ?-> or ::, as in $a->b, $a?->b(), A::B, A::$b
    // or A::class.
    member: $ => seq(
      choice('->', '?->', '::'),
      choice($.name, $.call, $.variable),
    ),

    call: $ => seq(
      field('name', $.name),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A cast, as in (int) or ( string ).
    cast: _ => token(prec(1, new RegExp(`\\([ \\t]*(${CASTS.join('|')})[ \\t]*\\)`))),

    // A string in single quotes, a string in double quotes, or a command
    // in back quotes.
    string: $ => choice(
      /'([^'\\]|\\[\s\S])*'/,
      seq(
        '"',
        repeat(choice(
          $._double_content,
          $._special_char,
          $.escape_sequence,
          $._backslash,
          alias($._string_variable, $.variable),
          $.interpolation,
        )),
        '"',
      ),
      /`([^`\\]|\\[\s\S])*`/,
    ),

    // The text of a string in double quotes. A $ or a { that does not start
    // a variable or an interpolation is a token of its own.
    _double_content: _ => token.immediate(prec(1, /[^"\\${]+/)),

    _special_char: _ => token.immediate(prec(1, /[${]/)),

    _string_variable: _ => token.immediate(prec(1, new RegExp(`\\$[A-Za-z_\\u0080-\\uFFFF][${NAME_CHARS}]*`))),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[nrtvef\\$"]/,
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{1,2}/,
      /\\u\{[0-9a-fA-F]+\}/,
    ))),

    // A backslash that starts no escape sequence is part of the string.
    _backslash: _ => token.immediate(prec(1, /\\[^\n]?/)),

    // A {$...} or a ${...} in a string.
    interpolation: $ => seq(
      choice(token.immediate(prec(2, '{$')), token.immediate(prec(2, '${'))),
      optional($._code),
      '}',
    ),

    // A heredoc or a nowdoc, as in <<<EOT, <<<"EOT" or <<<'EOT', with a
    // delimiter of DELIMITERS. The body starts at the end of the line of
    // <<<.
    heredoc: $ => seq(
      $.heredoc_start,
      $.heredoc_body,
      $.heredoc_end,
    ),

    heredoc_start: _ => token(prec(1, new RegExp(
      `<<<[ \\t]*(${DELIMITERS.map(d => `${d}|'${d}'|"${d}"`).join('|')})`,
    ))),

    // The body starts with the line break at the end of the first line.
    heredoc_body: _ => token(prec(1, new RegExp(`\\n(${bodyLine()})*`))),

    heredoc_end: _ => token(prec(1, new RegExp(`(${DELIMITERS.join('|')})`))),

    // An integer or a float, in base 10, 16, 8 or 2, with _ between two
    // digits.
    number: _ => token(choice(
      /[0-9](_?[0-9])*(\.([0-9](_?[0-9])*)?)?([eE][+-]?[0-9](_?[0-9])*)?/,
      /\.[0-9](_?[0-9])*([eE][+-]?[0-9](_?[0-9])*)?/,
      /0[xX][0-9a-fA-F](_?[0-9a-fA-F])*/,
      /0[oO][0-7](_?[0-7])*/,
      /0[bB][01](_?[01])*/,
    )),

    true: _ => choice('true', 'True', 'TRUE'),

    false: _ => choice('false', 'False', 'FALSE'),

    null: _ => choice('null', 'Null', 'NULL'),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '/=', '.=', '%=', '**=', '??=', '&=', '|=',
      '^=', '<<=', '>>=',
      '==', '===', '!=', '!==', '<>', '<', '>', '<=', '>=', '<=>',
      '+', '-', '*', '/', '%', '**', '.', '!', '&&', '||', '??', '?',
      '=>', '++', '--', '&', '|', '^', '~', '<<', '>>', '@', '...', '$',
    )),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the
    // same text.
    name: _ => new RegExp(`[A-Za-z_\\u0080-\\uFFFF][${NAME_CHARS}]*`),

    // A comment is // or # to the end of the line or to ?>, or /* ... */.
    // A # with [ after it starts an attribute.
    comment: _ => token(choice(
      /\/\/([^\n?]|\?[^\n>])*/,
      /#(([^\[\n?]|\?[^\n>])([^\n?]|\?[^\n>])*)?/,
      /\/\*[^*]*\*+([^/*][^*]*\*+)*\//,
    )),
  },
});
