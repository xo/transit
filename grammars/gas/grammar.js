/**
 * @file A small grammar of the GNU assembler
 * @license MIT
 */

// xo writes this grammar from the manual of the GNU assembler, for the code
// blocks of Markdown (D145). It has the structure of the small grammar asm,
// which reads NASM and MASM too, and it copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It reads the syntax of GNU as for x86 (AT&T and Intel), ARM, ARM64 and
// RISC-V. It does not know the instructions or the registers of a processor.
// A text is a list of lines. A line holds labels, then one statement: an
// instruction, a directive, an assignment or a line of the C preprocessor.
// A ; starts the next statement of the line. An instruction is a mnemonic
// and its operands, separated by commas. The highlight query finds the
// registers that have no % by their names.
//
// The comment signs of the processors conflict with each other. The grammar
// does not know the processor, so it looks at the characters after the sign
// and at the place of the sign:
//
//   1. /* ... */ and // are always comments.
//   2. # starts a comment at the start of a line, but a directive of the C
//      preprocessor, such as #include, is a directive. In any other place, #
//      starts a comment when a space, a tab, another #, ! or the end of the
//      line comes after it, as on x86 and RISC-V. # and any other character
//      are an immediate of ARM, as in #1, #-4 and #sym.
//   3. @ starts a comment at the start of a line. In any other place, it
//      starts a comment when a space, a tab or the end of the line comes
//      after it, as on ARM. @ and a name are a type, as in @function, and @
//      in a name is part of the name, as in foo@PLT.
//   4. ; starts a comment at the start of a line. After a statement, it is a
//      separator, as on x86, ARM and RISC-V. But when no statement can come
//      after it, as in "; -- end", "; 4 bytes" or "; Load it", it starts a
//      comment, as in the assembly of macOS for ARM64.
//
// The grammar needs no external scanner. A newline ends a statement, so it
// is a token of the grammar and not white space.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'gas',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
    $.line_continuation,
  ],

  word: $ => $.identifier,

  rules: {
    // A list of lines. The last line needs no newline.
    source_file: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _newline: _ => /\n/,

    // The statements of a line, with ; between two of them.
    _line: $ => choice(
      alias($.line_comment, $.comment),
      seq(
        $._labeled_statement,
        repeat(seq(';', optional($._labeled_statement))),
      ),
    ),

    // A comment that has its sign at the start of a line.
    line_comment: _ => /[;#@][^\n]*/,

    // The labels and the statement after them.
    _labeled_statement: $ => choice(
      seq(repeat1($.label), optional($._statement)),
      $._statement,
    ),

    _statement: $ => choice(
      $.instruction,
      $.directive,
      $.assignment,
      $.preproc,
    ),

    // A label, as in loop:, .L1:, 1:, "a b": or \name\()_end:. It has a
    // precedence above the name of a directive, so that .L1: is a label.
    label: _ => token(prec(2, seq(
      choice(
        /([A-Za-z_.$]|\\[A-Za-z_@])([A-Za-z0-9_.$?@]|\\[A-Za-z_@]|\\\(\)|##)*/,
        /[0-9]+/,
        /"[^"\n]*"/,
      ),
      /[ \t]*:/,
    ))),

    instruction: $ => prec.right(seq(
      field('mnemonic', choice(
        alias($.identifier, $.mnemonic),
        $.macro_parameter,
      )),
      optional($._operands),
    )),

    // A directive, as in .text or .globl main.
    directive: $ => prec.right(seq(
      field('name', $.directive_name),
      optional($._operands),
    )),

    directive_name: _ => token(prec(1, /\.[A-Za-z_][A-Za-z0-9_.]*/)),

    // The value of a symbol, as in size = . - msg or . = 0x100.
    assignment: $ => prec.right(1, seq(
      field('name', choice(
        $.identifier,
        alias($.directive_name, $.identifier),
        $.macro_parameter,
      )),
      '=',
      optional($._operands),
    )),

    // A line of the C preprocessor, as in #include or #define.
    preproc: $ => prec.right(choice(
      seq(
        field('name', $.preproc_name),
        optional($._operands),
      ),
      seq(
        field('name', alias($.preproc_include, $.preproc_name)),
        optional(choice($.system_lib_string, $._operands)),
      ),
    )),

    preproc_include: _ => token(prec(1, /#[ \t]*include/)),

    system_lib_string: _ => /<[^>\n]*>/,

    preproc_name: _ => token(prec(1, seq(
      /#[ \t]*/,
      choice(
        'define', 'elif', 'else', 'endif', 'error', 'if', 'ifdef', 'ifndef',
        'line', 'pragma', 'undef', 'warning',
      ),
    ))),

    // The first operand can be missing in a half-written text.
    _operands: $ => prec.right(choice(
      seq($.operand, repeat(seq(',', optional($.operand)))),
      repeat1(seq(',', optional($.operand))),
    )),

    operand: $ => prec.right(repeat1($._operand_item)),

    _operand_item: $ => choice(
      $.identifier,
      $.register,
      $.immediate,
      $.number,
      $.label_reference,
      $.string,
      $.char,
      $.memory,
      $.list,
      $.macro_parameter,
      $.operator,
      ':',
    ),

    // A memory operand, as in 8(%rbp, %rcx, 4), [x0, #8] or
    // [rbp - 8], or an expression in parentheses.
    memory: $ => choice(
      seq('[', repeat(choice($._operand_item, ',')), ']'),
      seq('(', repeat(choice($._operand_item, ',')), ')'),
    ),

    // A list of registers, as in {r0, r1} for ARM, or a mask, as in {%k1}.
    list: $ => seq('{', repeat(choice($._operand_item, ',')), '}'),

    // A register of AT&T, as in %rax, a relocation of RISC-V, as in
    // %hi(sym), or a type of ARM, as in %function.
    register: _ => /%%?[A-Za-z_]([A-Za-z0-9_]|##)*/,

    // An immediate of AT&T, as in $1 or $msg, or of ARM, as in #1, #-4,
    // #'a' or #:lo12:sym.
    immediate: _ => token(choice(
      seq(/[$#][-+~]?/, choice(
        /0[xX][0-9A-Fa-f]+/,
        /0[bB][01]+/,
        /[0-9]+(\.[0-9]+)?([eE][-+]?[0-9]+)?/,
        /[0-9]+[bf]/,
        /'(\\.|[^'\\\n])'?/,
        /[A-Za-z_.]([A-Za-z0-9_.$@]|\\[A-Za-z_@]|\\\(\)|##)*/,
        /\\[A-Za-z_@][A-Za-z0-9_]*/,
      )),
      /#:[A-Za-z0-9_]+:[A-Za-z_.][A-Za-z0-9_.$]*/,
    )),

    // A parameter of a macro, as in \arg, the counter \@, the empty
    // parameter \() or an operand of inline assembly, as in %0 or %[len].
    macro_parameter: _ => token(choice(
      /\\[A-Za-z_][A-Za-z0-9_]*/,
      '\\@',
      '\\()',
      /%[0-9]+/,
      /%[a-z]?\[[A-Za-z_][A-Za-z0-9_]*\]/,
    )),

    // A local label before or after the statement, as in 1b or 2f.
    label_reference: _ => /[0-9]+[bf]/,

    // An integer, with a suffix of C, or a floating-point number. The
    // letter after 0 can give the size of a floating-point number, as in
    // 0f1.5.
    number: _ => token(choice(
      /[0-9]+[uUlL]*/,
      /0[xX][0-9A-Fa-f]+[uUlL]*/,
      /0[bB][01]+/,
      /[0-9]+\.[0-9]*([eE][-+]?[0-9]+)?/,
      /[0-9]+[eE][-+]?[0-9]+/,
      /0[dDfFrR][-+]?[0-9]*\.?[0-9]+([eE][-+]?[0-9]+)?/,
    )),

    // A string. The content has a precedence above the comment, so that #
    // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(3, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(3, choice(
      /\\[0-7]{1,3}/,
      /\\[xX][0-9A-Fa-f]*/,
      /\\[^0-7xX]/,
    ))),

    // A character. The closing quote is optional in GNU as, as in 'a.
    char: _ => /'(\\.|[^'\\\n])'?/,

    operator: _ => choice('=', token(choice(
      '+', '-', '*', '/', '%', '<<', '>>', '&', '|', '^', '~', '!', '==',
      '!=', '<>', '<', '>', '<=', '>=', '&&', '||', '?', '$', '#',
    ))),

    // A name. A name can hold dots, as in b.eq, @ after its first character,
    // as in foo@PLT, and parameters of a macro, as in .L\name\()_x. The
    // name . is the address of the current line. A name that starts with @,
    // as in @function, is a name.
    identifier: _ => /(@[A-Za-z_]|[A-Za-z_.])([A-Za-z0-9_.$?@]|\\[A-Za-z_@]|\\\(\)|##)*/,

    line_continuation: _ => /\\\r?\n/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      /#([ \t#!][^\n]*)?/,
      /@([ \t][^\n]*)?/,
      /;[ \t]*[-=;<>@#(*+!|~&^,:][^\n]*/,
      /;[ \t]*[0-9]+[^0-9:\n][^\n]*/,
      /;[ \t]*[A-Z][a-z][^\n]*/,
    )),
  },
});
