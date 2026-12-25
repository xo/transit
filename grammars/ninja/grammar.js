/**
 * @file A small grammar of Ninja build files
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// manual of Ninja. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// A file is a flat list of lines. A line holds a declaration, such as rule,
// pool, build or default, a variable, an include or a comment. The grammar
// does not read the indentation, so the variables of a rule or of a build
// are lines after its first line. A $ at the end of a line goes on to the
// next line.
//
// The value of the variable command is a node command, and the injection
// query gives it to the grammar shell. A reference such as $in has no node
// of its own there, because the grammar shell reads it as a variable too.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const REFERENCE = /\$([A-Za-z0-9_-]+|\{[A-Za-z0-9_.-]+\})/;

// $$, $:, $^ and a $ before a space.
const ESCAPE = /\$[$: ^]/;

const PATH_TEXT = /[^\s$:|]+/;

module.exports = grammar({
  name: 'ninja',

  extras: $ => [
    /[ \t\r]/,
    $.line_continuation,
  ],

  word: $ => $.identifier,

  rules: {
    // A line ends at a newline or at the end of the input.
    source_file: $ => seq(
      repeat(choice($._newline, seq($._line, $._newline))),
      optional($._line),
    ),

    _line: $ => choice(
      $.rule,
      $.pool,
      $.build,
      $.default,
      $.include,
      $.variable,
      $.comment,
    ),

    // The first line of a rule.
    rule: $ => seq('rule', field('name', $.identifier)),

    // The first line of a pool.
    pool: $ => seq('pool', field('name', $.identifier)),

    // The first line of a build statement: the outputs, the name of the
    // rule and the inputs. The implicit outputs and inputs come after |, the
    // inputs that set only the order after ||, and the validations after |@.
    build: $ => seq(
      'build',
      optional(field('outputs', $.paths)),
      repeat(seq('|', optional(field('outputs', $.paths)))),
      ':',
      optional(seq(
        field('rule', $.identifier),
        optional(field('inputs', $.paths)),
      )),
      repeat(seq(
        choice('|', '||', '|@'),
        optional(field('inputs', $.paths)),
      )),
    ),

    default: $ => seq('default', optional($.paths)),

    include: $ => seq(choice('include', 'subninja'), optional($.path)),

    variable: $ => choice(
      seq(
        field('name', $._name),
        '=',
        optional(field('value', $.value)),
      ),
      seq(
        field('name', alias('command', $.identifier)),
        '=',
        optional(field('value', $.command)),
      ),
    ),

    // The word pool is also the name of a variable, as in pool = console.
    _name: $ => choice($.identifier, alias('pool', $.identifier)),

    paths: $ => repeat1($.path),

    // The parts of a path have no space between them.
    path: $ => seq(
      choice($._path_text, $.reference, $.escape_sequence),
      repeat(choice(
        $._path_text_part,
        alias($._reference_part, $.reference),
        alias($._escape_part, $.escape_sequence),
      )),
    ),

    _path_text: _ => PATH_TEXT,
    _path_text_part: _ => token.immediate(PATH_TEXT),
    _reference_part: _ => token.immediate(REFERENCE),
    _escape_part: _ => token.immediate(ESCAPE),

    // The value of a variable, up to the end of the line.
    value: $ => repeat1(choice(
      $._text,
      $.reference,
      $.escape_sequence,
    )),

    _text: _ => /[^\s$][^\r\n$]*/,

    // The value of the variable command. A $ at the end of a line is a node,
    // so that the injection leaves it out.
    command: $ => repeat1($._command_text),

    _command_text: _ => token(choice(
      /[^\s$][^\r\n$]*/,
      REFERENCE,
      ESCAPE,
    )),

    // A reference to a variable, as in $name or ${name}.
    reference: _ => token(REFERENCE),

    // $$, $: or a $ before a space.
    escape_sequence: _ => token(ESCAPE),

    line_continuation: _ => /\$\r?\n/,

    identifier: _ => /[A-Za-z0-9_.-]+/,

    comment: _ => /#[^\r\n]*/,

    _newline: _ => /\r?\n/,
  },
});
