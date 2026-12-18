/**
 * @file A small grammar of the shell language of sh, bash and zsh
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It copies
// no grammar of another project. The fixture grammar bash stays in
// grammars/bash for the tests of phase 3.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the structure of if, while and for. A program is a list
// of items and of separators, such as a newline, ; or &&. An item is a
// command, a keyword, a group in parentheses, a test in brackets, a function
// definition, the head of a for loop or a case statement. So a missing fi or
// done does not stop the highlighting of the rest.
//
// A command is a list of words. The first word is the name of the command.
// Assignments and redirections can come before the name. A keyword is a
// keyword only where a command can start, so in echo if, the word if is an
// argument.
//
// The parts of an argument that touch, such as $HOME and /bin in $HOME/bin,
// are nodes of the command, one after the other. In the name of a command
// and in the value of an assignment, the parts must touch. The first part
// uses the usual tokens, and each next part uses a token that
// token.immediate makes, which cannot come after a space. So in x=$HOME/bin
// cmd, $HOME/bin is the value, and cmd is the name of the command.
//
// A heredoc needs the delimiter of its first line to find its end. A grammar
// with no external scanner cannot keep the delimiter, so the grammar knows
// the delimiters that people use most: EOF, EOT, END, EOL, EOM and HEREDOC,
// plain or in quotes. One token reads the lines of the body up to the first
// line that holds only one of these delimiters. The rest of the first line,
// such as > file or | sh, is part of the node heredoc_redirect. If the
// delimiter is another word, << is a redirection, and the lines of the body
// are read as commands.
//
// The text in backquotes is one token, because the grammar cannot read a
// backquote inside it as the end or as the start of a nested command.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords that can start an item. The words case, in, esac, for,
// select and function are in the rules of their items.
const KEYWORDS = [
  'if', 'then', 'else', 'elif', 'fi', 'while', 'until', 'do', 'done', '{',
  '}', '!', 'time', 'coproc',
];

// The delimiters of a heredoc that the grammar knows.
const DELIMITERS = ['EOF', 'EOT', 'END', 'EOL', 'EOM', 'HEREDOC'];

// The characters that end a word.
const SPECIAL = '\\s;&|<>()$`"\'\\\\';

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
  name: 'shell',

  extras: $ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.word,

  rules: {
    program: $ => optional($._statements),

    // A list of items and of separators. A separator must come after each
    // item but a keyword, so that in local x=1, x=1 is an argument and not a
    // new command, and in echo if, if is an argument. A keyword can come
    // after the head of a function, as in f() {.
    _statements: $ => prec.right(choice(
      repeat1($._statement),
      seq(repeat($._statement), $._item),
    )),

    _statement: $ => choice(
      $._separator,
      $.keyword,
      prec(1, seq($._item, $._separator)),
      seq($.function_definition, $.keyword),
    ),

    _separator: _ => choice('\n', ';', '&', '&&', '||', '|', '|&'),

    _item: $ => choice(
      $.command,
      $.subshell,
      $.arithmetic_command,
      $.test_command,
      $.function_definition,
      $.for_head,
      $.case_statement,
    ),

    keyword: _ => choice(...KEYWORDS),

    command: $ => prec.right(choice(
      seq(
        repeat(choice($.assignment, $.redirect, $.heredoc_redirect)),
        field('name', $.command_name),
        repeat(choice(
          field('argument', $._argument),
          $.redirect,
          $.heredoc_redirect,
        )),
      ),
      repeat1(choice($.assignment, $.redirect, $.heredoc_redirect)),
    )),

    command_name: $ => prec.right(seq($._first_part, repeat($._next_part))),

    // NAME=value, NAME+=value or NAME[i]=value. The value must touch the
    // =, so in NAME= cmd, cmd is the name of the command.
    assignment: $ => prec.right(seq(
      field('name', alias(
        token(prec(2, /[A-Za-z_][A-Za-z0-9_]*(\[[^\]\n]*\])?\+?=/)),
        $.variable_name,
      )),
      optional(field('value', choice(
        $.array,
        seq($._next_part, repeat($._next_part)),
      ))),
    )),

    array: $ => seq(
      alias(token.immediate('('), '('),
      repeat(choice($._argument, '\n')),
      ')',
    ),

    redirect: $ => seq(
      field('operator', alias(
        /[0-9]*(>>?|<|&>>?|>\||<>|>&|<&|<<-?|<<<)/,
        $.operator,
      )),
      field('target', $._argument),
    ),

    // A heredoc with a delimiter of DELIMITERS. The body ends at the first
    // line that holds only one of the delimiters, which is not always the
    // delimiter of the first line.
    heredoc_redirect: $ => seq(
      alias(
        token(prec(1, new RegExp(`<<-?[ \\t]*(${DELIMITERS.map(d => `${d}|'${d}'|"${d}"|\\\\${d}`).join('|')})`))),
        $.heredoc_start,
      ),
      optional($._heredoc_rest),
      '\n',
      optional(alias(token(new RegExp(`(${bodyLine()})+`)), $.heredoc_body)),
      optional(alias(token(new RegExp(`[ \\t]*(${DELIMITERS.join('|')})`)), $.heredoc_end)),
    ),

    // The rest of the first line of a heredoc.
    _heredoc_rest: $ => repeat1($._heredoc_item),

    _heredoc_item: $ => choice(
      $._argument,
      $.redirect,
      prec.right(seq(choice(';', '&', '&&', '||', '|', '|&'), optional($.command))),
    ),

    subshell: $ => prec.right(seq(
      '(',
      optional($._statements),
      ')',
      repeat(choice($.redirect, $.heredoc_redirect)),
    )),

    arithmetic_command: $ => seq('((', optional($._arithmetic_body), '))'),

    test_command: $ => choice(
      seq('[', repeat($._test_item), ']'),
      seq('[[', repeat($._test_item), ']]'),
    ),

    _test_item: $ => choice(
      $._argument,
      alias(choice('==', '!=', '=~', '<', '>', '&&', '||', '(', ')'), $.operator),
    ),

    function_definition: $ => choice(
      prec.right(seq(
        'function',
        field('name', $.word),
        optional(seq('(', ')')),
      )),
      prec(1, seq(field('name', $.word), '(', ')')),
    ),

    // The head of a for or a select loop, up to its do.
    for_head: $ => prec.right(seq(
      choice('for', 'select'),
      choice(
        seq(
          field('variable', alias($.word, $.variable_name)),
          optional(seq('in', repeat($._argument))),
        ),
        $.arithmetic_command,
      ),
    )),

    case_statement: $ => prec.right(seq(
      'case',
      field('value', $._argument),
      repeat('\n'),
      'in',
      repeat(choice($._separator, $.case_item)),
      optional('esac'),
    )),

    // A pattern, such as a|b), and the items after it, up to ;; or esac.
    case_item: $ => prec.right(seq(
      field('pattern', $._argument),
      repeat(seq('|', field('pattern', $._argument))),
      ')',
      optional($._statements),
      optional(choice(';;', ';&', ';;&')),
    )),

    // A part of a word of the shell. The parts of an argument that touch,
    // such as $HOME and /bin, are two nodes.
    _argument: $ => $._first_part,

    _first_part: $ => choice(
      $.word,
      $.string,
      $.raw_string,
      $.ansi_c_string,
      $.simple_expansion,
      $.expansion,
      $.command_substitution,
      $.arithmetic_expansion,
      $.backtick_substitution,
      $.process_substitution,
    ),

    _next_part: $ => choice(
      alias(token.immediate(prec(1, new RegExp(`([^${SPECIAL}]|\\\\.)+`))), $.word),
      alias($._next_string, $.string),
      alias(token.immediate(prec(1, /'[^']*'/)), $.raw_string),
      alias(token.immediate(prec(1, /\$'([^'\\]|\\.)*'/)), $.ansi_c_string),
      alias(token.immediate(prec(1, /\$([A-Za-z_][A-Za-z0-9_]*|[0-9@?#$!*-])?/)), $.simple_expansion),
      alias($._next_expansion, $.expansion),
      alias($._next_command_substitution, $.command_substitution),
      alias($._next_arithmetic_expansion, $.arithmetic_expansion),
      alias(token.immediate(prec(1, /`([^`\\]|\\.)*`/)), $.backtick_substitution),
    ),

    // A word cannot start with #, because # after a space starts a comment.
    word: _ => token(new RegExp(`([^${SPECIAL}#]|\\\\.)([^${SPECIAL}]|\\\\.)*`)),

    // The parts of a rule between its brackets are a hidden rule of their
    // own, such as _string_body. The parser reduces such a rule in the same
    // way in each place, so its parse states are not copied for each place.
    string: $ => seq('"', optional($._string_body), '"'),

    _next_string: $ => seq(
      alias(token.immediate(prec(1, '"')), '"'),
      optional($._string_body),
      '"',
    ),

    _string_body: $ => repeat1($._string_part),

    _string_part: $ => choice(
      $.string_content,
      $.simple_expansion,
      $.expansion,
      $.command_substitution,
      $.arithmetic_expansion,
      $.backtick_substitution,
    ),

    // The text of a string, with each escape. A $ that does not start an
    // expansion is text.
    string_content: _ => token(prec(-1, /([^"`$\\]|\\(.|\n)|\$[^A-Za-z0-9_{(@?#$!*"-])+/)),

    raw_string: _ => /'[^']*'/,

    ansi_c_string: _ => /\$'([^'\\]|\\.)*'/,

    // $name, $1, $@ and the other special parameters, or a $ alone.
    simple_expansion: _ => /\$([A-Za-z_][A-Za-z0-9_]*|[0-9@?#$!*-])?/,

    expansion: $ => seq('${', $._expansion_body, '}'),

    _next_expansion: $ => seq(
      alias(token.immediate(prec(1, '${')), '${'),
      $._expansion_body,
      '}',
    ),

    // The body of ${...}: a # or a ! before the name, the name, and the
    // rest, such as :-default or /old/new.
    _expansion_body: $ => seq(
      optional(alias(token(prec(1, /[#!]/)), $.operator)),
      alias(/[A-Za-z_][A-Za-z0-9_]*|[0-9]+|[@*?$-]/, $.variable_name),
      repeat(choice(
        alias(/[^}$"'`\sA-Za-z0-9_][^}$"'`\s]*|[A-Za-z0-9_][^}$"'`\s]*/, $.word),
        $.string,
        $.raw_string,
        $.simple_expansion,
        $.expansion,
        $.command_substitution,
        $.arithmetic_expansion,
      )),
    ),

    command_substitution: $ => seq('$(', $._substitution_body),

    _next_command_substitution: $ => seq(
      alias(token.immediate(prec(1, '$(')), '$('),
      $._substitution_body,
    ),

    _substitution_body: $ => seq(optional($._statements), ')'),

    process_substitution: $ => seq(
      choice('<(', '>('),
      optional($._statements),
      ')',
    ),

    backtick_substitution: _ => /`([^`\\]|\\.)*`/,

    arithmetic_expansion: $ => seq('$((', optional($._arithmetic_body), '))'),

    _next_arithmetic_expansion: $ => seq(
      alias(token.immediate(prec(1, '$((')), '$(('),
      optional($._arithmetic_body),
      '))',
    ),

    _arithmetic_body: $ => repeat1($._arithmetic),

    _arithmetic: $ => choice(
      alias(/[A-Za-z_][A-Za-z0-9_]*/, $.variable_name),
      $.number,
      alias(/[-+*\/%<>=!&|^~?:,;]+/, $.operator),
      $.simple_expansion,
      $.expansion,
      $.command_substitution,
      seq('(', optional($._arithmetic_body), ')'),
    ),

    number: _ => /[0-9]+(#[0-9A-Za-z@_]+)?|0[xX][0-9a-fA-F]+/,

    comment: _ => token(prec(-1, /#[^\n]*/)),
  },
});
