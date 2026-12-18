/**
 * @file A small grammar of a shell session, the commands and the output of a terminal
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It copies
// no grammar of another project.
//
// A session is a list of lines. A line that starts with a prompt holds a
// command, and the other lines are output. A prompt is $, # or %, with a
// space after it. A name such as user@host:~/src, [user@host src] or a
// virtual environment such as (venv) can come before it. After a command,
// a line that starts with > and a space goes on with the command, as the
// shell shows it for a heredoc or for a string that does not close. A
// command also goes on to the next line after a \ at the end of a line.
//
// The grammar reads each command and each line of output as one token. The
// injection query gives the commands to the grammar shell as one text, so
// that a command can go on in the next one, as a heredoc does. So each
// command holds the newline at its end.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'shellsession',

  // Each character of a line belongs to a token, so the grammar has no
  // extras.
  extras: _ => [],

  rules: {
    session: $ => repeat(choice($.input, $.output)),

    // A command after a prompt, and the lines that go on with it.
    input: $ => prec.right(seq(
      $.prompt,
      optional($.command),
      repeat(seq(alias($._continuation, $.prompt), optional($.command))),
    )),

    prompt: _ => token(prec(1, /(\([^()\n]*\)[ \t]*)?(\[[^\]\n]*\]|[A-Za-z0-9_.-]+@[A-Za-z0-9_.-]+(:[^\n$#%]*)?)?[$#%] /)),

    _continuation: _ => token(prec(1, '> ')),

    // The text of a command up to the end of its line, with the newline. A
    // \ at the end of a line goes on to the next line.
    command: _ => /([^\\\n]|\\[^\n]|\\\n)+\n?|\n/,

    output: _ => /[^\n]*\n|[^\n]+/,
  },
});
