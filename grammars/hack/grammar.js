/**
 * @file A small grammar of Hack
 * @license MIT
 */

// xo writes this grammar from the documentation of Hack and HHVM, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, variables, names, calls, the names of members
// after ->, ?-> and ::, literals, operators, attributes, elements of XHP
// and groups in parentheses, brackets or braces. A group holds its items
// in nodes element, one for each part between two commas. The highlight
// query finds the parts of a declaration from the order of the items, such
// as the name after function.
//
// A text can start with <?hh, but it does not have to, because a file with
// the extension hack has no such line. Hack has no ?> and no HTML around
// the code.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "function". The token name is the word of
// the grammar. A word that is a keyword only in a few places, such as
// attribute, is a name, and the highlight query finds it. true, false and
// null are nodes of their own.
//
// A call is a name with ( right after it, with no space.
//
// The sign < has three readings. After an item with no space, as in
// vec<int>, it is an operator. Before a name with no space, as in <div>, it
// starts an element of XHP. In each other place it is an operator. In the
// same way, << before a name with no space starts an attribute, as in
// <<__Memoize>>. A # after an item or an opening bracket with no space
// starts the label of an enum class, as in Foo#Bar or f(#Bar). In each
// other place it starts a comment.
//
// The grammar needs no external scanner. A string in double quotes holds a
// node variable for each $name, and a node interpolation for each {$...}.
// A heredoc and a nowdoc need the delimiter of their first line to find
// their end. A grammar with no external scanner cannot keep the delimiter,
// so the grammar knows the delimiters in DELIMITERS. One token reads the
// lines of the body up to the first line that starts with one of these
// delimiters and no other letter or digit after it. If the delimiter is
// another word, <<< is an operator, and the lines of the body read as
// items.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'as', 'async', 'await', 'break', 'case', 'catch', 'class',
  'clone', 'concurrent', 'const', 'continue', 'ctx', 'default', 'do', 'echo',
  'else', 'elseif', 'enum', 'exit', 'extends', 'final', 'finally', 'for',
  'foreach', 'function', 'if', 'implements', 'include', 'include_once',
  'inout', 'instanceof', 'insteadof', 'interface', 'internal', 'is',
  'isset', 'list', 'namespace', 'new', 'newtype', 'print', 'private',
  'protected', 'public', 'readonly', 'require', 'require_once', 'return',
  'static', 'super', 'switch', 'throw', 'trait', 'try', 'type', 'unset',
  'use', 'using', 'var', 'where', 'while', 'xhp', 'yield',
];

// The delimiters of a heredoc and a nowdoc that the grammar knows.
const DELIMITERS = [
  'EOT', 'EOD', 'EOF', 'EOS', 'EOL', 'EOM', 'END', 'TEXT', 'TXT', 'MSG',
  'HTML', 'SQL', 'JSON', 'XML', 'CSS', 'JS', 'HEREDOC', 'NOWDOC',
];

// The characters that a name of Hack holds, in a class of a regular
// expression, with no brackets.
const NAME_CHARS = 'A-Za-z0-9_\\u0080-\\uFFFF';

const NAME = `[A-Za-z_\\u0080-\\uFFFF][${NAME_CHARS}]*`;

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
  name: 'hack',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.name,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => seq(
      optional($.hash_bang_line),
      optional($.hack_tag),
      optional(seq(
        $._item,
        repeat(choice($._item, $._tight_item, ',', ')', ']', '}')),
      )),
    ),

    hash_bang_line: _ => token(prec(1, /#![^\n]*/)),

    hack_tag: _ => /<\?([hH][hH]|[pP][hH][pP])/,

    _item: $ => choice(
      $.keyword,
      $.variable,
      $.name,
      $.call,
      $.member,
      $.string,
      $.regex,
      $.heredoc,
      $.number,
      $.true,
      $.false,
      $.null,
      $.attribute,
      $.xhp_element,
      $.operator,
      '\\',
      ':',
      ';',
      $.list,
      $.array,
      $.object,
    ),

    // The items that need another item right before them, with no space:
    // the < of a generic type, a shift and the label of an enum class.
    _tight_item: $ => choice(
      alias(token.immediate('<'), $.operator),
      alias(token.immediate('<<'), $.operator),
      $.enum_label,
    ),

    enum_label: _ => token.immediate(prec(1, new RegExp(`#${NAME}`))),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as a tuple or the head of an if.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index, the values of a vec or the
    // contexts of a function.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or the body of a class.
    object: $ => seq('{', elements($), '}'),

    // A label can be the first item, as in f(#Bar).
    element: $ => seq(
      choice($._item, $.enum_label),
      repeat(choice($._item, $._tight_item)),
    ),

    // An attribute, as in <<__Memoize>> or <<file: __Strict(1)>>.
    attribute: $ => seq(
      '<<',
      alias(token.immediate(prec(1, new RegExp(NAME))), $.name),
      repeat(choice($.name, $.list, ',', ':', '\\')),
      '>>',
    ),

    // A variable, as in $name. The variable $$ is the value of a pipe.
    variable: _ => new RegExp(`\\$(\\$|${NAME})`),

    // A member after ->, ?-> or ::, as in $a->b, $a?->b(), A::B, A::$b
    // or A::class. An attribute of XHP has a colon, as in $this->:title.
    member: $ => seq(
      choice('->', '?->', '::'),
      choice(
        $.name,
        $.call,
        $.variable,
        alias(token.immediate(/:[A-Za-z_][A-Za-z0-9_:\-]*/), $.xhp_attribute_name),
      ),
    ),

    call: $ => seq(
      field('name', $.name),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An element of XHP, as in <a href={$url}>text</a> or <br />.
    xhp_element: $ => seq(
      '<',
      alias($._xhp_tag, $.xhp_name),
      repeat(choice($.xhp_attribute, $.interpolation)),
      choice(
        '/>',
        seq(
          '>',
          repeat(choice(
            $.xhp_text,
            $.interpolation,
            $.xhp_element,
            alias($._xhp_comment, $.comment),
          )),
          '</',
          optional(alias($._xhp_tag, $.xhp_name)),
          '>',
        ),
      ),
    ),

    _xhp_tag: _ => token.immediate(prec(1, /:?[A-Za-z_][A-Za-z0-9_:\-]*/)),

    xhp_attribute: $ => seq(
      alias(/[A-Za-z_][A-Za-z0-9_:\-]*/, $.xhp_attribute_name),
      optional(seq(
        '=',
        choice(alias($._xhp_string, $.string), $.interpolation),
      )),
    ),

    _xhp_string: _ => /"[^"]*"/,

    // The text of an element. The precedence is above the comment, so that
    // the // of a URL is text.
    xhp_text: _ => token(prec(1, /[^<{\s][^<{]*/)),

    _xhp_comment: _ => token(prec(2, /<!--([^\-]|-[^\-]|--+[^\->])*--+>/)),

    // A string in single quotes or in double quotes.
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
          alias($._string_interpolation, $.interpolation),
        )),
        token.immediate('"'),
      ),
    ),

    // A regular expression, as in re"/a+/i".
    regex: _ => token(choice(
      /re"([^"\\]|\\[\s\S])*"/,
      /re'([^'\\]|\\[\s\S])*'/,
    )),

    // The text of a string in double quotes. A $ or a { that does not start
    // a variable or an interpolation is a token of its own.
    _double_content: _ => token.immediate(prec(1, /[^"\\${]+/)),

    _special_char: _ => token.immediate(prec(1, /[${]/)),

    _string_variable: _ => token.immediate(prec(1, new RegExp(`\\$${NAME}`))),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[nrtvef\\$"]/,
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{1,2}/,
      /\\u\{[0-9a-fA-F]+\}/,
    ))),

    // A backslash that starts no escape sequence is part of the string.
    _backslash: _ => token.immediate(prec(1, /\\[^\n]?/)),

    // A {$...} in a string. The token holds the $ too, so {$ starts an
    // interpolation and another { is text.
    _string_interpolation: $ => seq(
      token.immediate(prec(2, '{$')),
      optional($.element),
      '}',
    ),

    // An expression in braces in an element of XHP.
    interpolation: $ => seq('{', optional($.element), '}'),

    // A heredoc or a nowdoc, as in <<<EOT or <<<'EOT', with a delimiter of
    // DELIMITERS. The body starts at the end of the line of <<<.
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
      /0[bB][01](_?[01])*/,
    )),

    true: _ => choice('true', 'True', 'TRUE'),

    false: _ => choice('false', 'False', 'FALSE'),

    null: _ => choice('null', 'Null', 'NULL'),

    // The highlight query finds the first operators by their anonymous
    // nodes.
    operator: _ => choice(
      '==>', '=', '=>', '<', '<<', '>', '@', '%',
      token(choice(
        '+=', '-=', '*=', '/=', '.=', '%=', '**=', '??=', '&=', '|=', '^=',
        '<<=', '>>=', '|>',
        '==', '===', '!=', '!==', '<=', '>=', '<=>', '<<<',
        '+', '-', '*', '/', '**', '.', '!', '&&', '||', '??', '?', '?:',
        '++', '--', '&', '|', '^', '~', '>>', '...', '$',
      )),
    ),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the
    // same text.
    name: _ => new RegExp(NAME),

    // A comment is // or # to the end of the line, or /* ... */.
    comment: _ => token(choice(
      /\/\/[^\n]*/,
      /#[^\n]*/,
      /\/\*[^*]*\*+([^/*][^*]*\*+)*\//,
    )),
  },
});
