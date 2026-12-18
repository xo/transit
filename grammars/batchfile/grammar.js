/**
 * @file A small grammar of a batch file of Windows
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// reference of the commands of Windows. It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// A batch file is a list of lines. A line holds a label, such as :end, a
// comment, or commands with &, &&, || or | between them. A ^ at the end of
// a line goes on to the next line, and a ^ before another character
// escapes it.
//
// A command is a name and its arguments. echo, set, if, for, goto and call
// have rules of their own. The text after echo is text, with the
// variables in it. A group in parentheses holds lines of commands, so
// that if and for can take a block. The keywords match in any case, as cmd
// does. A keyword is a node keyword, which holds an anonymous node with the
// name of the keyword in lower case, such as "if".
//
// A variable is %name%, %~dp0, %1, %*, %%i or !name!. The parts of an
// argument that touch, such as %ROOT% and \bin in %ROOT%\bin, are nodes of
// the command, one after the other. In the operands of if, the first part
// uses the usual tokens, and each next part uses a token that
// token.immediate makes, which cannot come after a space. So in
// if exist %ROOT%\bin del x, %ROOT%\bin is the operand, and del is the name
// of the command.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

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

// The characters that end a word.
const SPECIAL = '\\s&|<>()^"%!=,;';

// The variables: %name%, %name:~0,5%, %~dp0, %1, %*, %%i, %%~fi and !name!.
const VARIABLE = [
  '%[A-Za-z_#$@.\\[\\]{}?-][^%\\s:]*(:[^%\\n]*)?%',
  '%~[A-Za-z$:]*[0-9]',
  '%[0-9*]',
  '%%~?[A-Za-z$:]*[A-Za-z]',
  '%%[0-9#?@]',
  '![A-Za-z_#$@.\\[\\]{}?-][^!\\s:]*(:[^!\\n]*)?!',
].join('|');

module.exports = grammar({
  name: 'batchfile',

  extras: _ => [
    /[ \t\r\f]/,
    /\^\r?\n/,
  ],

  rules: {
    // A line ends at a newline or at the end of the input.
    source_file: $ => seq(
      repeat(choice('\n', seq($._line, '\n'))),
      optional($._line),
    ),

    _line: $ => choice($.label, $._commands),

    // Commands with &, &&, || or | between them.
    _commands: $ => prec.right(seq(
      $._command,
      repeat(seq(
        alias(choice('&', '&&', '||', '|'), $.operator),
        optional($._command),
      )),
    )),

    // A command, with @ before it, which hides the command when it runs.
    _command: $ => seq(
      optional(alias('@', $.operator)),
      choice(
        $.comment,
        $.command,
        $.echo_command,
        $.set_command,
        $.if_command,
        $.for_command,
        $.goto_command,
        $.call_command,
        $.block,
      ),
    ),

    // A group in parentheses, with lines of commands in it.
    block: $ => prec.right(seq(
      '(',
      repeat(choice('\n', seq($._commands, '\n'), seq($.label, '\n'))),
      optional($._commands),
      ')',
      repeat($.redirect),
    )),

    command: $ => prec.right(seq(
      field('name', $._part),
      repeat($._argument),
    )),

    _argument: $ => choice(
      field('argument', $._part),
      $.option,
      $.redirect,
      alias(choice('=', ',', ';'), $.operator),
    ),

    // echo and its text. The text of echo off is the word off.
    echo_command: $ => prec.right(seq(
      field('name', alias($._echo, $.keyword)),
      repeat(choice(
        $.echo_text,
        alias(token(prec(-1, /[%!]/)), $.echo_text),
        $.variable,
        $.escape,
        $.redirect,
      )),
    )),

    echo_text: _ => /[^\s&|<>)^%!]([^\n&|<>)^%!]*[^\s&|<>)^%!])?/,

    // set, set /a and set /p, with NAME=value or "NAME=value".
    set_command: $ => prec.right(seq(
      alias($._set, $.keyword),
      optional($.option),
      optional(choice(
        $._assignment,
        seq('"', $._quoted_assignment, '"'),
      )),
      repeat($.redirect),
    )),

    _assignment: $ => prec.right(seq(
      field('name', $.variable_name),
      optional(seq(
        alias('=', $.operator),
        repeat(choice($._value, $.string)),
      )),
    )),

    // The assignment of set "NAME=value", which ends at the ".
    _quoted_assignment: $ => prec.right(seq(
      field('name', $.variable_name),
      optional(seq(alias('=', $.operator), repeat($._value))),
    )),

    // A name cannot start with /, so that set /a is an option.
    variable_name: _ => /[^\s=&|<>()^"%!\/][^\s=&|<>()^"%!]*/,

    _value: $ => choice(
      alias(/[^\s&|<>()^"%!]+/, $.value),
      alias(token(prec(-1, /[%!]/)), $.value),
      $.variable,
      $.escape,
    ),

    // if [/i] [not] condition command [else command].
    if_command: $ => prec.right(seq(
      alias($._if, $.keyword),
      optional($.option),
      optional(alias($._not, $.keyword)),
      choice(
        seq(alias($._exist, $.keyword), $._operand),
        seq(alias($._defined, $.keyword), $._operand),
        seq(alias($._errorlevel, $.keyword), $._operand),
        seq(
          $._operand,
          choice(alias('==', $.operator), alias($._compare, $.keyword)),
          $._operand,
        ),
      ),
      $._command,
      optional(seq(alias($._else, $.keyword), $._command)),
    )),

    // for [/d /r /l /f] [options] %%i in (set) do command.
    for_command: $ => prec.right(seq(
      alias($._for, $.keyword),
      repeat(choice($.option, $._part)),
      alias($._in, $.keyword),
      '(',
      repeat(choice($._part, $.option, alias(/'[^'\n]*'/, $.string), ',', ';', '=', '\n')),
      ')',
      alias($._do, $.keyword),
      $._command,
    )),

    goto_command: $ => seq(
      alias($._goto, $.keyword),
      optional(alias($._label_name, $.label)),
    ),

    call_command: $ => prec.right(seq(
      alias($._call, $.keyword),
      optional(seq(
        choice(
          alias(/:[^\s:&|<>()^"%!]+/, $.label),
          field('name', $._part),
        ),
        repeat($._argument),
      )),
    )),

    _label_name: _ => /:?[^\s:&|<>()^"%!][^\s&|<>()^"%!]*/,

    // The keywords.
    _echo: _ => kw('echo'),
    _set: _ => kw('set'),
    _if: _ => kw('if'),
    _not: _ => kw('not'),
    _exist: _ => kw('exist'),
    _defined: _ => kw('defined'),
    _errorlevel: _ => kw('errorlevel'),
    _compare: _ => choice(...['equ', 'neq', 'lss', 'leq', 'gtr', 'geq'].map(kw)),
    _else: _ => kw('else'),
    _for: _ => kw('for'),
    _in: _ => kw('in'),
    _do: _ => kw('do'),
    _goto: _ => kw('goto'),
    _call: _ => kw('call'),

    // An operand of if: its parts touch.
    _operand: $ => prec.right(seq($._part, repeat($._next_part))),

    _part: $ => choice(
      $.word,
      $.string,
      $.variable,
      $.escape,
    ),

    _next_part: $ => choice(
      alias(token.immediate(prec(1, new RegExp(`[^${SPECIAL}]+`))), $.word),
      alias($._next_string, $.string),
      alias(token.immediate(prec(1, new RegExp(VARIABLE))), $.variable),
      alias(token.immediate(prec(1, /\^[^\r\n]/)), $.escape),
    ),

    // rem and the rest of the line, or :: and the rest of the line.
    comment: _ => token(choice(
      new RegExp(`${anyCase('rem')}([ \\t,;=.][^\\n]*)?`),
      /::[^\n]*/,
    )),

    // A word cannot start with :, so that :name at the start of a line is
    // a label, or with @, which hides a command. A % or a ! that does not start a variable is a word.
    word: _ => choice(
      new RegExp(`[^${SPECIAL}:/@][^${SPECIAL}]*`),
      token(prec(-1, /[%!]/)),
    ),

    // An option, such as /b or /a.
    option: _ => /\/[A-Za-z0-9?][A-Za-z0-9:-]*/,

    // A string in double quotes, which ends at the end of the line too.
    string: $ => seq('"', optional($._string_body), '"'),

    _next_string: $ => seq(
      alias(token.immediate(prec(1, '"')), '"'),
      optional($._string_body),
      '"',
    ),

    _string_body: $ => repeat1(choice(
      alias(/[^"%!\n]+/, $.string_content),
      alias(token(prec(-1, /[%!]/)), $.string_content),
      $.variable,
    )),

    variable: _ => token(new RegExp(VARIABLE)),

    escape: _ => /\^[^\r\n]/,

    // A redirection, such as > out.txt, 2>nul or 2>&1.
    redirect: $ => choice(
      seq(
        field('operator', alias(/[0-9]?(>>?|<)/, $.operator)),
        field('target', $._operand),
      ),
      field('operator', alias(/[0-9]?>&[0-9]/, $.operator)),
    ),

    // A label at the start of a line, such as :end.
    label: _ => /:[^\s:&|<>()^"%!][^\s&|<>()^"%!]*/,

  },
});
