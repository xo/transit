/**
 * @file A small grammar of a Makefile
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// manual of GNU make. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// A Makefile is a list of lines. A line holds a rule, a variable
// assignment, a directive, a conditional, a call of a function or a
// comment. A \ at the end of a line goes on to the next line.
//
// A rule is the line of its targets and its prerequisites, and the lines
// of its recipe after it. A line of a recipe starts with a tab. Its text is
// one token, shell_text, up to the end of the line and of each line that
// goes on with it. The injection query gives it to the grammar shell. A tab
// starts a recipe only after a rule, as in make, so a line that starts
// with a tab in a conditional before the first rule is a usual line. The
// lines of a conditional can come between the lines of a recipe.
//
// A conditional is one line, such as ifeq (a,b), else or endif. The
// grammar does not match an if with its endif, so a missing endif does not
// stop the highlighting of the rest.
//
// A reference to a variable is $(name), ${name} or $x. A call of a
// function is $(name arguments), where name is a function of make, such as
// patsubst. The value of an assignment is text, references and calls, up
// to the end of the line. The body of define is one token, up to the line
// of endef.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The functions of GNU make.
const FUNCTIONS = [
  'abspath', 'addprefix', 'addsuffix', 'and', 'basename', 'call', 'dir',
  'error', 'eval', 'file', 'filter', 'filter-out', 'findstring', 'firstword',
  'flavor', 'foreach', 'guile', 'if', 'info', 'intcmp', 'join', 'lastword',
  'let', 'notdir', 'or', 'origin', 'patsubst', 'realpath', 'shell', 'sort',
  'strip', 'subst', 'suffix', 'value', 'warning', 'wildcard', 'word',
  'wordlist', 'words',
];

// The operators of an assignment.
const ASSIGN = ['=', ':=', '::=', ':::=', '?=', '+=', '!='];

// One line of the body of define, with its newline, that is not the line
// of endef. The line can start with spaces and tabs.
const DEFINE_LINE = '[ \\t]*(\\n|[^e \\t\\n][^\\n]*\\n|e(\\n|[^n\\n][^\\n]*\\n|' +
  'n(\\n|[^d\\n][^\\n]*\\n|d(\\n|[^e\\n][^\\n]*\\n|e(\\n|[^f\\n][^\\n]*\\n|' +
  'f[^\\s#][^\\n]*\\n)))))';

// The text of a line that goes on with a \ at its end.
const LINE_TEXT = '([^\\n\\\\]|\\\\[^\\r\\n]|\\\\\\r?\\n)';

module.exports = grammar({
  name: 'makefile',

  extras: $ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.word,

  rules: {
    // A line ends at a newline or at the end of the input.
    source_file: $ => seq(
      repeat(choice('\n', seq($._line, '\n'), $.rule)),
      optional(choice($._line, alias($._last_rule, $.rule))),
    ),

    _line: $ => choice(
      $.variable_assignment,
      $.define_directive,
      $.include_directive,
      $.export_directive,
      $.vpath_directive,
      $.conditional,
      $.function_call,
    ),

    // A rule: its targets, its prerequisites and its recipe. The lines of
    // the recipe and the lines of a conditional between them are part of
    // the rule. Only the last rule of the input can end with no newline.
    rule: $ => prec.right(seq(
      $._rule_head,
      '\n',
      repeat(choice('\n', seq($.recipe, '\n'), seq($.conditional, '\n'))),
      optional($.recipe),
    )),

    _last_rule: $ => $._rule_head,

    _rule_head: $ => seq(
      field('targets', $.targets),
      field('operator', choice(':', '::', '&:', '&::')),
      optional(choice(
        seq(
          optional(field('prerequisites', $.prerequisites)),
          optional(seq(':', field('prerequisites', $.prerequisites))),
          optional(seq('|', field('prerequisites', $.prerequisites))),
          optional(seq(';', optional(alias($._inline_recipe, $.shell_text)))),
        ),
        $.variable_assignment,
      )),
    ),

    targets: $ => repeat1($._item),

    prerequisites: $ => repeat1($._item),

    // A line of a recipe: a tab, the prefixes @, - and +, and the text of
    // the command.
    recipe: $ => seq(
      token(prec(2, '\t')),
      optional(alias(token.immediate(prec(1, /[ \t]*[@+-]+/)), $.recipe_prefix)),
      optional($.shell_text),
    ),

    shell_text: _ => token.immediate(new RegExp(`([^\\n\\\\]|\\\\[^\\r\\n]|\\\\\\r?\\n)${LINE_TEXT}*`)),

    _inline_recipe: _ => token(new RegExp(`([^\\s\\\\]|\\\\[^\\r\\n]|\\\\\\r?\\n)${LINE_TEXT}*`)),

    // NAME = value.
    variable_assignment: $ => seq(
      field('name', $._name),
      field('operator', alias(choice(...ASSIGN), $.operator)),
      optional(field('value', $.value)),
    ),

    _name: $ => choice(
      alias($.word, $.variable_name),
      $.variable_reference,
    ),

    value: $ => repeat1(choice(
      $.text,
      $.variable_reference,
      $.automatic_variable,
      $.function_call,
    )),

    // The text of a value. A # starts a comment, and a \ escapes the next
    // character.
    text: _ => /([^$#\n\\]|\\[^\r\n]|\$\$)+/,

    // define NAME, its body and endef.
    define_directive: $ => seq(
      alias($._define, $.keyword),
      field('name', $._name),
      optional(field('operator', alias(choice(...ASSIGN), $.operator))),
      '\n',
      optional(alias(token(prec(1, new RegExp(`(${DEFINE_LINE})+`))), $.define_body)),
      alias($._endef, $.keyword),
    ),

    include_directive: $ => seq(
      alias($._include, $.keyword),
      repeat($._item),
    ),

    // export, unexport, override, private and undefine, before names, an
    // assignment or define.
    export_directive: $ => seq(
      repeat1(alias($._export, $.keyword)),
      optional(choice(
        repeat1($._item),
        $.variable_assignment,
        $.define_directive,
      )),
    ),

    vpath_directive: $ => seq(
      alias($._vpath, $.keyword),
      repeat($._item),
    ),

    // A line of a conditional: ifeq, ifneq, ifdef, ifndef, else or endif.
    conditional: $ => choice(
      seq(
        alias($._if, $.keyword),
        repeat($._condition),
      ),
      seq(
        alias($._else, $.keyword),
        optional(seq(
          alias($._if, $.keyword),
          repeat($._condition),
        )),
      ),
      alias($._endif, $.keyword),
    ),

    _condition: $ => choice(
      $._item,
      $.string,
      $.arguments,
    ),

    // The arguments of a conditional, such as (a,b).
    arguments: $ => seq('(', optional($._arguments), ')'),

    // The keywords. Each one is a node keyword, which holds an anonymous
    // node with the name of the keyword, such as "ifeq".
    _define: _ => 'define',
    _endef: _ => 'endef',
    _include: _ => choice('include', '-include', 'sinclude'),
    _export: _ => choice('export', 'unexport', 'override', 'private', 'undefine'),
    _vpath: _ => 'vpath',
    _if: _ => choice('ifeq', 'ifneq', 'ifdef', 'ifndef'),
    _else: _ => 'else',
    _endif: _ => 'endif',

    // An item of a line: a word, a reference or a call.
    _item: $ => choice(
      $.word,
      $.variable_reference,
      $.automatic_variable,
      $.function_call,
    ),

    word: _ => /([^\s:;=#$(){}|,"'\\]|\\[^\r\n])+/,

    string: _ => choice(/"[^"\n]*"/, /'[^'\n]*'/),

    // $(name), ${name}, $(name:a=b) or $x.
    variable_reference: $ => choice(
      seq('$(', $._reference_body, ')'),
      seq('${', $._reference_body, '}'),
      /\$[A-Za-z0-9_]/,
    ),

    _reference_body: $ => seq(
      $._name,
      optional(seq(
        ':',
        optional(alias(/[^=)}\n]+/, $.text)),
        '=',
        optional(alias(/[^)}\n]+/, $.text)),
      )),
    ),

    // $@, $<, $^ and the other automatic variables, also in the form
    // $(@D) or $(<F).
    automatic_variable: _ => token(choice(
      /\$[@<^+?*%|]/,
      /\$\([@<^+?*%][DF]\)/,
      /\$\{[@<^+?*%][DF]\}/,
    )),

    // $(function arguments) or ${function arguments}.
    function_call: $ => choice(
      seq('$(', $._function_body, ')'),
      seq('${', $._function_body, '}'),
    ),

    _function_body: $ => seq(
      field('function', alias(choice(...FUNCTIONS), $.function_name)),
      optional($._arguments),
    ),

    // The arguments, with a comma between two of them. An argument can be
    // empty.
    _arguments: $ => choice(
      seq($.argument, repeat(seq(',', optional($.argument)))),
      repeat1(seq(',', optional($.argument))),
    ),

    argument: $ => repeat1(choice(
      alias(/([^$(),\s\\]|\\[^\r\n]|\$\$)([^$(),\n\\]|\\[^\r\n]|\$\$)*/, $.text),
      $.variable_reference,
      $.automatic_variable,
      $.function_call,
      $.arguments,
    )),

    // A comment goes on to the next line after a \ at its end.
    comment: _ => token(prec(-1, /#([^\n\\]|\\[^\r\n]|\\\r?\n)*/)),
  },
});
