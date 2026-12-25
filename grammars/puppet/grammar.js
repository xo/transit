/**
 * @file A small grammar of Puppet
 * @license MIT
 */

// xo writes this grammar from the language reference of Puppet 8, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each declaration and statement. A manifest
// is a list of items: keywords, names, types, variables, calls, literals,
// operators and groups in parentheses, brackets or braces. A group holds
// its items in nodes element, one for each part between two commas. A
// line break is white space. The highlight query finds the parts of a
// manifest from the order of the items, such as the name after class, the
// type of a resource before {, and an attribute before =>.
//
// A slash starts a regular expression or it is a division, and the grammar
// tells them apart by the item before it, as the grammar javascriptlite
// does. An operand is a name, a type, a variable, a literal or a group in
// parentheses or brackets. After an operand, a slash is a division. In any
// other place, such as after =~, { or a comma, a slash starts a regular
// expression. The keyword node is not an operand, so node /web/ holds a
// regular expression.
//
// A heredoc, as in @(EOT) or @("EOT":json/L), needs the text of its first
// line to find its end. A grammar with no external scanner cannot keep that
// text. So the body ends at the first line that holds only | and a word, as
// in | EOT or |- EOT, or only one of the words of DELIMITERS, with an
// optional - before it. The body is one token, with no node for an
// interpolation. The rest of the first line can hold one closing
// parenthesis, operands, operators, commas and semicolons, but no brace.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'and', 'application', 'attr', 'case', 'class', 'consumes', 'default',
  'define', 'else', 'elsif', 'environment', 'function', 'if', 'import', 'in',
  'inherits', 'node', 'or', 'plan', 'private', 'produces', 'site', 'type',
  'unless',
];

// The delimiters of a heredoc that the grammar knows with no | before them.
const DELIMITERS = [
  'EOT', 'EOF', 'EOS', 'EOL', 'EOM', 'END', 'HEREDOC', 'TEXT', 'JSON', 'YAML',
];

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
 * heredoc, with its newline, that is not the last line of a heredoc.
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
  // The rest of a line after | and an optional -, that is not one word.
  const notWord = '([^A-Za-z_ \\t\\n][^\\n]*|' +
    '[A-Za-z_][A-Za-z0-9_]*[ \\t]*[^A-Za-z0-9_ \\t\\n][^\\n]*|' +
    '[A-Za-z_][A-Za-z0-9_]*[ \\t]+[^ \\t\\n][^\\n]*)?\\n';
  return '[ \\t]*(' + [
    notWords(root, false, ' \\t|\\-'),
    `-[ \\t]*${notWords(root, false, ' \\t')}`,
    `\\|[ \\t]*(${notWord.replace('[^A-Za-z_ \\t\\n]', '[^A-Za-z_ \\t\\n\\-]')}|-[ \\t]*${notWord})`,
  ].join('|') + ')';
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
  name: 'puppet',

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
      $.block,
      '=>',
      '+>',
      '|',
      ':',
      ';',
    ),

    // The operator that only an operand can come before.
    _infix: $ => alias('/', $.operator),

    _operand: $ => choice($._simple, $.heredoc),

    // The operands that the rest of the line of a heredoc can hold.
    _simple: $ => choice(
      $.identifier,
      $.type,
      $.variable,
      $.number,
      $.string,
      $.boolean,
      $.undef,
      $.list,
      $.array,
      $.call,
      $.member,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a class. A heredoc
    // can hold the closing parenthesis, as in foo(@(EOT)).
    list: $ => seq('(', elements($), $._close_parenthesis),

    _close_parenthesis: $ => choice(')', alias($._heredoc_parenthesis, $.heredoc)),

    // A group in brackets, such as an array, an index or the parameters of
    // a type.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a hash, a resource or the body of a class.
    block: $ => seq('{', elements($), '}'),

    element: $ => $._items,

    // A call is a name with ( right after it, with no space.
    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      $._close_parenthesis,
    ),

    // A function after a dot, as in $list.each |$x| { ... }.
    member: $ => seq('.', choice($.identifier, $.call)),

    // A variable, as in $name, $::osfamily or $apache::params::user.
    variable: _ => /\$(::)?[A-Za-z0-9_]+(::[A-Za-z0-9_]+)*/,

    // The name of a type, as in String, File or Stdlib::Absolutepath.
    type: _ => /(::)?[A-Z][A-Za-z0-9_]*(::[A-Z][A-Za-z0-9_]*)*/,

    boolean: _ => choice('true', 'false'),

    undef: _ => 'undef',

    number: _ => token(choice(
      /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /0[xX][0-9a-fA-F]+/,
    )),

    // A string in single quotes has no interpolation. In a string in double
    // quotes, a $ that starts no interpolation is text.
    string: $ => choice(
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\]+/)),
          alias(token.immediate(prec(1, /\\['\\]/)), $.escape_sequence),
          token.immediate(prec(1, '\\')),
        )),
        token.immediate('\''),
      ),
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$]+/)),
          token.immediate(prec(1, '$')),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('"'),
      ),
    ),

    // An interpolation is a variable, as in $name, or ${ with an expression
    // and }.
    interpolation: $ => choice(
      alias(
        token.immediate(prec(1, /\$(::)?[A-Za-z0-9_]+(::[A-Za-z0-9_]+)*/)),
        $.variable,
      ),
      seq(token.immediate(prec(1, '${')), optional($.element), '}'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[\s\S]/,
    ))),

    // A regular expression on one line. It cannot start with a space or *,
    // so that a part of a text with a division is not one.
    regex: _ => token(seq(
      '/',
      choice(/[^\s*\/\\]/, /\\[^\n]/),
      repeat(choice(/[^\/\\\n]/, /\\[^\n]/)),
      '/',
    )),

    // A heredoc. The rest of the first line reads as items, and the body
    // starts at the end of that line.
    heredoc: $ => seq(
      $.heredoc_start,
      repeat($._heredoc_rest),
      $.heredoc_body,
      $.heredoc_end,
    ),

    // A heredoc that holds the closing parenthesis of a group in the rest
    // of its first line, as in foo(@(EOT)) or foo(@(EOT), $x).
    _heredoc_parenthesis: $ => seq(
      $.heredoc_start,
      repeat($._heredoc_rest),
      ')',
      repeat($._heredoc_rest),
      $.heredoc_body,
      $.heredoc_end,
    ),

    _heredoc_rest: $ => choice(
      ',',
      ';',
      '=>',
      $.operator,
      $._simple,
    ),

    // The start of a heredoc: the delimiter, the syntax of the text, as in
    // @(EOT:json), and the escape sequences that it reads, as in @(EOT/nt).
    heredoc_start: $ => seq(
      '@(',
      alias(
        token.immediate(/[ \t]*("[^"\n]+"|[^"\s:\/)][^":\/)\n]*)[ \t]*/),
        $.heredoc_delimiter,
      ),
      optional(seq(
        token.immediate(':'),
        alias(token.immediate(/[ \t]*[A-Za-z0-9_+.-]+[ \t]*/), $.heredoc_syntax),
      )),
      optional(alias(token.immediate(/\/[A-Za-z$ \t]*/), $.heredoc_escapes)),
      token.immediate(')'),
    ),

    // The body starts with the line break at the end of the first line.
    heredoc_body: _ => token(prec(2, new RegExp(`\\n(${bodyLine()})*`))),

    heredoc_end: _ => token(prec(2, new RegExp(
      `\\|[ \\t]*-?[ \\t]*[A-Za-z_][A-Za-z0-9_]*|(-[ \\t]*)?(${DELIMITERS.join('|')})`,
    ))),

    operator: _ => token(choice(
      '=', '+=', '-=', '==', '!=', '<', '>', '<=', '>=', '=~', '!~', '!', '?',
      '+', '-', '*', '%', '<<', '>>', '->', '~>', '<-', '<~', '@', '@@',
      '<|', '|>', '<<|', '|>>',
    )),

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text.
    identifier: _ => /(::)?[a-z_]([A-Za-z0-9_-]*[A-Za-z0-9_])?(::[a-z_]([A-Za-z0-9_-]*[A-Za-z0-9_])?)*/,

    comment: _ => token(choice(
      /#[^\n]*/,
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
