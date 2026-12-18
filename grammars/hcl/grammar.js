/**
 * @file A small grammar of HCL
 * @license MIT
 */

// xo writes this grammar from the native syntax specification of HCL 2, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. A file
// is a body: a list of attributes, such as x = 1, and blocks, such as
// resource "a" "b" { ... }. A line break is white space. An expression
// cannot follow another expression with no operator between them, so the
// grammar finds the end of an attribute without the line break.
//
// The grammar has one rule for each binary operator, with one precedence,
// because a highlighter does not need the order of the operators.
//
// A template string in double quotes has a node for each escape sequence,
// each interpolation ${ ... } and each directive %{ ... }. A directive holds
// its keyword, such as if, for, else, endif or endfor, and its expression.
//
// A heredoc needs the delimiter of its first line to find its end. A grammar
// with no external scanner cannot keep the delimiter, so the grammar knows
// the delimiters that people use most, in DELIMITERS. One token reads the
// lines of the body up to the first line that holds only one of these
// delimiters. So the body has no node for an interpolation. If the
// delimiter is another word, the heredoc is an error, and the parser
// recovers after it.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The delimiters of a heredoc that the grammar knows.
const DELIMITERS = [
  'EOF', 'EOT', 'EOH', 'END', 'EOL', 'EOM', 'EOP', 'JSON', 'YAML', 'POLICY',
  'HEREDOC',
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
    alts.push('\\r?\\n');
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
  return `[ \\t]*${notWords(root, false, ' \\t\\r')}`;
}

/**
 * Returns the items of a list, with a comma between two of them, and a
 * comma after the last one.
 *
 * @param {RuleOrLiteral} rule
 */
function commaList(rule) {
  return optional(seq(rule, repeat(seq(',', rule)), optional(',')));
}

module.exports = grammar({
  name: 'hcl',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,


  rules: {
    config_file: $ => repeat($._body_item),

    _body_item: $ => choice($.attribute, $.block),

    attribute: $ => seq(
      field('name', $.identifier),
      '=',
      field('value', $._expression),
    ),

    // A block: a type, labels, and a body in braces.
    block: $ => seq(
      field('type', $.identifier),
      repeat(field('label', choice($.string, $.identifier))),
      $.block_body,
    ),

    block_body: $ => seq('{', repeat($._body_item), '}'),

    _expression: $ => choice(
      $._term,
      $.unary_operation,
      $.binary_operation,
      $.conditional,
    ),

    _term: $ => choice(
      $.identifier,
      $.number,
      $.boolean,
      $.null,
      $.string,
      $.heredoc,
      $.function_call,
      $.tuple,
      $.object,
      $.for_tuple,
      $.for_object,
      $.parenthesized,
      $.attribute_access,
      $.index,
      $.splat,
    ),

    unary_operation: $ => prec(3, seq(
      field('operator', choice('!', '-')),
      $._expression,
    )),

    binary_operation: $ => prec.left(2, seq(
      $._expression,
      field('operator', choice(
        '*', '/', '%', '+', '-', '<', '<=', '>', '>=', '==', '!=', '&&', '||',
      )),
      $._expression,
    )),

    conditional: $ => prec.right(1, seq(
      $._expression,
      '?',
      $._expression,
      ':',
      $._expression,
    )),

    parenthesized: $ => seq('(', $._expression, ')'),

    // A name after a dot, as in var.name, or a number, as in list.0.
    attribute_access: $ => prec(4, seq(
      $._term,
      '.',
      field('name', choice($.identifier, $.number)),
    )),

    index: $ => prec(4, seq($._term, '[', $._expression, ']')),

    // An attribute splat, as in list.*.id, or a full splat, as in list[*].
    splat: $ => prec(4, seq($._term, choice('.*', '[*]'))),

    // A call is a name with ( right after it, with no space. The arguments
    // can end with ... to expand the last one.
    function_call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      optional(seq(
        $._expression,
        repeat(seq(',', $._expression)),
        optional(choice(',', '...')),
      )),
      ')',
    ),

    tuple: $ => seq('[', commaList($._expression), ']'),

    // An object. A comma or a line break comes between two elements, so the
    // grammar takes an optional comma.
    object: $ => seq(
      '{',
      repeat(seq($.object_element, optional(','))),
      '}',
    ),

    object_element: $ => seq(
      field('key', $._expression),
      choice('=', ':'),
      field('value', $._expression),
    ),

    for_tuple: $ => seq(
      '[',
      $._for_intro,
      $._expression,
      optional($.for_condition),
      ']',
    ),

    for_object: $ => seq(
      '{',
      $._for_intro,
      $._expression,
      '=>',
      $._expression,
      optional('...'),
      optional($.for_condition),
      '}',
    ),

    _for_intro: $ => seq(
      'for',
      $.identifier,
      optional(seq(',', $.identifier)),
      'in',
      $._expression,
      ':',
    ),

    for_condition: $ => seq('if', $._expression),

    // A template string. The content has a precedence above the comment, so
    // that # or // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\$%\n]+/)),
        token.immediate(prec(1, /[$%]/)),
        $.escape_sequence,
        $.template_interpolation,
        $.template_directive,
      )),
      token.immediate('"'),
    ),

    // An escape sequence, or $${ and %%{, which stand for ${ and %{.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[nrt"\\]/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      '$${',
      '%%{',
    ))),

    template_interpolation: $ => seq(
      token.immediate(prec(1, '${')),
      optional('~'),
      $._expression,
      optional('~'),
      '}',
    ),

    template_directive: $ => seq(
      token.immediate(prec(1, '%{')),
      optional('~'),
      choice(
        seq('if', $._expression),
        'else',
        'endif',
        seq(
          'for',
          $.identifier,
          optional(seq(',', $.identifier)),
          'in',
          $._expression,
        ),
        'endfor',
      ),
      optional('~'),
      '}',
    ),

    // A heredoc with a delimiter of DELIMITERS, as in <<EOF or <<-EOF. The
    // body ends at the first line that holds only one of the delimiters,
    // which is not always the delimiter of the first line.
    heredoc: $ => seq(
      alias(
        token(prec(1, new RegExp(`<<-?(${DELIMITERS.join('|')})[ \\t]*\\r?\\n`))),
        $.heredoc_start,
      ),
      optional(alias(
        token.immediate(new RegExp(`(${bodyLine()})+`)),
        $.heredoc_body,
      )),
      alias(
        token(new RegExp(`[ \\t]*(${DELIMITERS.join('|')})`)),
        $.heredoc_end,
      ),
    ),

    // A number. A minus sign is a unary operator.
    number: _ => /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    identifier: _ => /[A-Za-z_À-￿][A-Za-z0-9_\-À-￿]*/,

    comment: _ => token(choice(
      seq('#', /[^\n]*/),
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
