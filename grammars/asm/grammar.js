/**
 * @file A small grammar of assembly language
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It copies
// no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It reads the common syntaxes of x86 (Intel, as NASM and MASM write it, and
// AT&T, as GNU as writes it), of ARM and of RISC-V. It does not know the
// instructions or the registers of a processor. A text is a list of lines.
// A line holds labels, then one statement: an instruction, a directive or a
// line of the preprocessor. An instruction is a mnemonic and its operands,
// separated by commas. The highlight query finds the registers and the
// directives that do not start with a dot, such as section and db, by their
// names.
//
// The grammar tells the comments apart by their first characters:
//
//   1. ; starts a comment, as in NASM, MASM and armasm.
//   2. // starts a comment, as in GNU as for ARM64, and /* ... */ is a
//      comment.
//   3. # starts a comment when a space, a tab, another # or the end of the
//      line comes after it, as in GNU as for x86 and RISC-V. # and a word at
//      the start of a statement are a line of the preprocessor, as in
//      #include. # and a number, a sign, a name or a colon in an operand are
//      an immediate, as in #1 and #-4 for ARM.
//   4. @ starts a comment when a space, a tab or the end of the line comes
//      after it, as in GNU as for ARM. @ and a name are a name, as in
//      @function, and @ after a name is part of the name, as in foo@PLT.
//
// So # with no space, as in #comment, is a line of the preprocessor at the
// start of a statement. % and a name is a line of the preprocessor of NASM
// at the start of a statement, as in %macro, and a register of AT&T in an
// operand, as in %rax.
//
// The grammar needs no external scanner. A newline ends a statement, so it
// is a token of the grammar and not white space.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'asm',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A list of lines. The last line needs no newline.
    source_file: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _newline: _ => /\n/,

    // The labels and the statement of a line.
    _line: $ => choice(
      seq(repeat1($.label), optional($._statement)),
      $._statement,
    ),

    _statement: $ => choice(
      $.instruction,
      $.directive,
      $.preproc,
    ),

    // A label, as in loop:, .L1: or 1:. It has a precedence above the name
    // of a directive, so that .L1: is a label.
    label: _ => token(prec(2, /([A-Za-z_.$?@][A-Za-z0-9_.$?@]*|[0-9]+):/)),

    instruction: $ => prec.right(seq(
      field('mnemonic', alias($.identifier, $.mnemonic)),
      optional($._operands),
    )),

    // A directive that starts with a dot, as in .text or .globl main.
    directive: $ => prec.right(seq(
      field('name', $.directive_name),
      optional($._operands),
    )),

    directive_name: _ => token(prec(1, /\.[A-Za-z_][A-Za-z0-9_.]*/)),

    // A line of the preprocessor, as in #include, #define or %macro.
    preproc: $ => prec.right(seq(
      field('name', $.preproc_name),
      optional($._operands),
    )),

    preproc_name: _ => /[#%][A-Za-z_][A-Za-z0-9_]*/,

    _operands: $ => seq(
      $.operand,
      repeat(seq(',', optional($.operand))),
    ),

    operand: $ => prec.right(repeat1($._operand_item)),

    _operand_item: $ => choice(
      $.identifier,
      $.register,
      $.immediate,
      $.number,
      $.string,
      $.memory,
      $.list,
      $.macro_parameter,
      $.location_counter,
      $.operator,
      ':',
    ),

    // A memory operand, as in [rbp - 8], [x0, #8] or 8(%rbp, %rcx, 4), or
    // an expression in parentheses.
    memory: $ => choice(
      seq('[', repeat(choice($._operand_item, ',')), ']'),
      seq('(', repeat(choice($._operand_item, ',')), ')'),
    ),

    // A list of registers, as in {r0, r1} for ARM, or a mask, as in {k1}.
    list: $ => seq('{', repeat(choice($._operand_item, ',')), '}'),

    // A register of AT&T, as in %rax.
    register: _ => /%[A-Za-z][A-Za-z0-9_]*/,

    // An immediate of AT&T, as in $1 or $msg, or of ARM, as in #1, #-4,
    // #'a' or #:lo12:sym.
    immediate: _ => token(choice(
      /[$#][-+~]?(0[xX][0-9a-fA-F_]+|0[bB][01_]+|[0-9][0-9_]*(\.[0-9]+)?([eE][-+]?[0-9]+)?|'([^'\\\n]|\\.)*')/,
      /[$#][A-Za-z_.][A-Za-z0-9_.@$]*/,
      /#:[A-Za-z0-9_]+:[A-Za-z_.][A-Za-z0-9_.]*/,
    )),

    // A parameter of a macro, as in %1 for NASM or \arg for GNU as.
    macro_parameter: _ => /%[0-9]+|\\[A-Za-z_][A-Za-z0-9_]*/,

    // The address of the current line, $ or $$ in NASM.
    location_counter: _ => /\$\$?/,

    // A number in base 10, 16, 8 or 2, with a prefix, as in 0x1F, or with a
    // suffix of NASM, as in 1Fh, or a floating-point number.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9]+)?([eE][-+]?[0-9]+)?/,
      /0[xX][0-9a-fA-F_]+/,
      /0[bB][01_]+/,
      /0[oOqQ][0-7_]+/,
      /[0-9][0-9a-fA-F_]*[hH]/,
      /[0-9][0-7_]*[oOqQ]/,
      /[0-9]+[bBfF]/,
    )),

    string: _ => token(choice(
      /"([^"\\\n]|\\.)*"/,
      /'([^'\\\n]|\\.)*'/,
      /`([^`\\\n]|\\.)*`/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '<<', '>>', '&', '|', '^', '~', '!', '=',
      '==', '!=', '<', '>', '<=', '>=', '&&', '||', '?',
    )),

    // A name. A name can hold dots, as in b.eq, and @ after its first
    // character, as in foo@PLT. A name that starts with @, as in @function,
    // is a name.
    identifier: _ => /(@[A-Za-z_]|[A-Za-z_.?])[A-Za-z0-9_.$?@]*/,

    comment: _ => token(choice(
      /;[^\n]*/,
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      /#([ \t#!][^\n]*)?/,
      /@([ \t][^\n]*)?/,
    )),
  },
});
