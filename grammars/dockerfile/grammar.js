/**
 * @file A small grammar of a Dockerfile
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// Dockerfile reference of Docker. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// A Dockerfile is a list of lines. A line holds an instruction, a comment or
// a parser directive. A \ at the end of a line goes on to the next line.
//
// An instruction is a keyword in any case, such as FROM or RUN, and its
// arguments. The grammar does not read the form of each instruction. The
// arguments are options such as --from=build, pairs such as KEY=value,
// strings, variables such as $HOME or ${HOME:-/root}, the JSON form of a
// list, such as ["a", "b"], and words.
//
// RUN, CMD and ENTRYPOINT take a command in the JSON form or in the shell
// form. The shell form is one token, shell_command, up to the end of the
// line and of each line that goes on with it. The injection query gives it
// to the grammar shell. RUN can also take a heredoc, such as RUN <<EOF. A
// grammar with no external scanner cannot keep the delimiter of a heredoc,
// so the grammar knows the delimiters that people use most: EOF, EOT, END,
// EOL, EOM and HEREDOC. The injection query gives the body of a heredoc of
// RUN to the grammar shell.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The instructions that take the usual arguments.
const INSTRUCTIONS = [
  'ADD', 'ARG', 'COPY', 'ENV', 'EXPOSE', 'FROM', 'LABEL', 'MAINTAINER',
  'SHELL', 'STOPSIGNAL', 'USER', 'VOLUME', 'WORKDIR',
];

// The instructions that take a command.
const COMMANDS = ['CMD', 'ENTRYPOINT', 'RUN'];

// The delimiters of a heredoc that the grammar knows.
const DELIMITERS = ['EOF', 'EOT', 'END', 'EOL', 'EOM', 'HEREDOC'];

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
  name: 'dockerfile',

  extras: _ => [
    /[ \t\r\f]/,
    /\\[ \t]*\r?\n/,
  ],

  rules: {
    // A line ends at a newline or at the end of the input.
    source_file: $ => seq(
      repeat(choice('\n', seq($._line, '\n'))),
      optional($._line),
    ),

    _line: $ => choice($.comment, $.parser_directive, $.instruction),

    instruction: $ => choice(
      seq(
        field('name', alias($._instruction_keyword, $.keyword)),
        repeat($._argument),
      ),
      seq(
        field('name', alias($._command_keyword, $.keyword)),
        repeat($.option),
        optional(choice($.json_array, $.shell_command, $.heredoc)),
      ),
      seq(field('name', alias(kw('ONBUILD'), $.keyword)), $.instruction),
      seq(
        field('name', alias(kw('HEALTHCHECK'), $.keyword)),
        repeat($.option),
        optional(choice(alias(kw('NONE'), $.keyword), $.instruction)),
      ),
    ),

    // A keyword is a node keyword, which holds an anonymous node with the
    // name of the keyword in upper case, such as "FROM".
    _instruction_keyword: _ => choice(...INSTRUCTIONS.map(kw)),

    _command_keyword: _ => choice(...COMMANDS.map(kw)),

    _argument: $ => choice(
      $.option,
      $.pair,
      $.json_array,
      $.string,
      $.raw_string,
      $.expansion,
      $.word,
    ),

    // An option, such as --from=build or --chmod=644.
    option: _ => token(prec(2, /--[A-Za-z0-9-]+(=([^\s\\]|\\[^\n])*)?/)),

    // The key of a pair, such as KEY= in KEY=value. The value comes after
    // it.
    pair: _ => token(prec(1, /[A-Za-z_][A-Za-z0-9_.-]*=/)),

    // The JSON form of a list, such as ["npm", "start"].
    json_array: $ => seq(
      token(prec(1, '[')),
      repeat(choice($.string, ',')),
      ']',
    ),

    // The shell form of a command, up to the end of the line and of each
    // line that goes on with it.
    shell_command: _ => /([^\s\[\\]|\\[^\n])([^\n\\]|\\[^\n]|\\[ \t]*\r?\n)*/,

    // A heredoc with a delimiter of DELIMITERS. The body ends at the first
    // line that holds only one of the delimiters.
    heredoc: $ => seq(
      alias(
        token(prec(2, new RegExp(`<<-?[ \\t]*(${DELIMITERS.map(d => `${d}|'${d}'|"${d}"`).join('|')})`))),
        $.heredoc_start,
      ),
      optional(alias(/[^\n]+/, $.word)),
      '\n',
      optional(alias(token(new RegExp(`(${bodyLine()})+`)), $.heredoc_body)),
      optional(alias(token(new RegExp(`[ \\t]*(${DELIMITERS.join('|')})`)), $.heredoc_end)),
    ),

    string: $ => seq('"', repeat(choice($.string_content, $.expansion)), '"'),

    // The text of a string, with each escape. A $ that does not start a
    // variable is text.
    string_content: _ => token(prec(-1, /([^"\\$\n]|\\(.|\r?\n)|\$[^A-Za-z_{"\n])+/)),

    raw_string: _ => /'[^'\n]*'/,

    // A variable, such as $HOME, ${HOME} or ${HOME:-/root}, or a $ alone.
    expansion: _ => /\$([A-Za-z_][A-Za-z0-9_]*|\{[^}\n]*\})?/,

    word: _ => /([^\s"'$\\]|\\[^\n])+/,

    // A comment starts at the start of a line.
    comment: _ => /#[^\n]*/,

    // A directive at the top of the file, such as # syntax=docker/dockerfile:1
    // or # escape=`.
    // It is one token, because a comment and a directive start in the same
    // way.
    parser_directive: _ => token(prec(1, /#[ \t]*[A-Za-z]+[ \t]*=[^\n]*/)),
  },
});
