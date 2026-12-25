/**
 * @file A small grammar of the linker scripts of GNU ld
 * @license MIT
 */

// xo writes this grammar from the manual of GNU ld, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each command. A script is a list of items:
// keywords, names, numbers, strings, operators, calls of functions and
// groups in parentheses or braces. The highlight query finds the parts of a
// section from the order of the items, such as the memory region after >.
//
// A linker script has two kinds of names, and the same characters mean
// different things in each one. Outside an expression, a name is the name of
// a section, a file or a symbol, and it can hold wildcards and signs, as in
// *crt1.o, .text.* and lib/foo-bar.a. In an expression, * and / and - are
// operators, as in _end-_start. So an expression has rules of its own. It
// starts after an assignment operator, such as =, and in the parentheses of
// a function, such as ALIGN(4). It goes on to a ;, a comma, a brace or
// the end of the group.
//
// Many scripts, such as those of the Linux kernel, go through the C
// preprocessor first. So the grammar reads a directive, such as #ifdef or
// #include, as one token, and // starts a comment too. The items after a
// directive are items of the script.
//
// The grammar also reads a version script, which names the symbols of a
// shared library. There, # and a space start a comment.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  // The commands of a script.
  'ASSERT', 'AS_NEEDED', 'ENTRY', 'EXTERN', 'FORCE_COMMON_ALLOCATION',
  'FORCE_GROUP_ALLOCATION', 'GROUP', 'HLL', 'INCLUDE',
  'INHIBIT_COMMON_ALLOCATION', 'INPUT', 'INSERT', 'AFTER', 'BEFORE',
  'LD_FEATURE', 'MEMORY', 'NOCROSSREFS', 'NOCROSSREFS_TO', 'OUTPUT',
  'OUTPUT_ARCH', 'OUTPUT_FORMAT', 'PHDRS', 'PROVIDE', 'PROVIDE_HIDDEN',
  'HIDDEN', 'REGION_ALIAS', 'SEARCH_DIR', 'SECTIONS', 'STARTUP', 'SYSLIB',
  'TARGET', 'VERSION',
  // The parts of a section.
  'ASCIZ', 'COMMON', 'CONSTRUCTORS', 'COPY', 'CREATE_OBJECT_SYMBOLS', 'DSECT',
  'EXCLUDE_FILE', 'INFO', 'INPUT_SECTION_FLAGS', 'KEEP', 'LINKER_VERSION',
  'NOLOAD', 'ONLY_IF_RO', 'ONLY_IF_RW', 'OVERLAY', 'READONLY', 'REVERSE',
  'SORT', 'SORT_BY_ALIGNMENT', 'SORT_BY_INIT_PRIORITY', 'SORT_BY_NAME',
  'SORT_NONE', 'SPECIAL', 'TYPE', 'FILEHDR',
  // The types of a program header.
  'PT_DYNAMIC', 'PT_GNU_EH_FRAME', 'PT_GNU_PROPERTY', 'PT_GNU_RELRO',
  'PT_GNU_STACK', 'PT_INTERP', 'PT_LOAD', 'PT_NOTE', 'PT_NULL', 'PT_PHDR',
  'PT_SHLIB', 'PT_TLS',
];

// The functions and the commands whose arguments are expressions. Some of
// them can also come with no arguments, as in AT > RAM and ORIGIN = 0.
const FUNCTIONS = [
  'ABSOLUTE', 'ADDR', 'ALIGN', 'ALIGNOF', 'ALIGN_WITH_INPUT', 'AT', 'BLOCK',
  'BYTE', 'CONSTANT', 'DATA_SEGMENT_ALIGN', 'DATA_SEGMENT_END',
  'DATA_SEGMENT_RELRO_END', 'DEFINED', 'FILL', 'FLAGS', 'LENGTH', 'LOADADDR',
  'LOG2CEIL', 'LONG', 'MAX', 'MIN', 'NEXT', 'ORIGIN', 'QUAD',
  'SEGMENT_START', 'SHORT', 'SIZEOF', 'SIZEOF_HEADERS', 'SQUAD', 'SUBALIGN',
  'len', 'org',
];

module.exports = grammar({
  name: 'linkerscript',

  extras: $ => [
    /\s/,
    $.comment,
    $.line_continuation,
  ],

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // sign with no opening one is not an error at the top of the text.
    script: $ => seq(
      repeat(choice(
        $._item,
        seq($._assignment, choice($._terminator, ')', '}')),
        ')',
        '}',
      )),
      optional($._assignment),
    ),

    // The items of a group.
    _items: $ => choice(
      seq(
        repeat1(choice($._item, seq($._assignment, $._terminator))),
        optional($._assignment),
      ),
      $._assignment,
    ),

    _terminator: $ => choice(';', ',', $.block),

    _item: $ => choice(
      $.keyword,
      $.call,
      $.name,
      $.number,
      $.string,
      $.list,
      $.block,
      $.preproc_directive,
      $.preproc_include,
      alias($._name_operator, $.operator),
      ';',
      ',',
      ':',
      '>',
    ),

    // An assignment operator and the expression after it. The expression
    // can hold another assignment, as in ORIGIN = 0 LENGTH = 4K.
    _assignment: $ => repeat1(prec.right(seq(
      alias($._assignment_operator, $.operator),
      repeat($._expression_item),
    ))),

    _expression_item: $ => choice(
      $.keyword,
      $.call,
      alias($.symbol, $.name),
      $.number,
      $.string,
      alias($.expression_list, $.list),
      $.preproc_directive,
      $.preproc_include,
      alias($._expression_operator, $.operator),
      ':',
    ),

    keyword: _ => choice(...KEYWORDS),

    function: _ => choice(...FUNCTIONS),

    // A function and its arguments, as in ALIGN(4).
    call: $ => prec.right(seq(
      field('name', $.function),
      optional(field('arguments', alias($.expression_list, $.list))),
    )),

    expression_list: $ => seq(
      '(',
      repeat(choice($._expression_item, ',')),
      ')',
    ),

    // A group in parentheses, as in KEEP(*(.init)).
    list: $ => seq('(', optional($._items), ')'),

    // A group in braces, such as the content of a section.
    block: $ => seq('{', optional($._items), '}'),

    // The name of a section, a file or a symbol outside an expression. It
    // can hold wildcards. A + in it needs another +, as in libstdc++.a, so
    // that += is an operator. A / needs a character after it that is not *,
    // so that a comment can follow a name.
    name: _ => token(choice(
      seq(
        /[A-Za-z_.$~*?\\]|\[[^\]\n]*\]|\/[A-Za-z0-9_.$~?\[]|-[A-Za-z]/,
        repeat(choice(
          /[A-Za-z0-9_.$~*?\\@]/,
          /\[[^\]\n]*\]/,
          /\/[A-Za-z0-9_.$~?\[]/,
          /-+[A-Za-z0-9_.$*?]/,
          '++',
        )),
      ),
      '/DISCARD/',
    )),

    // A name in an expression. The name . is the location counter.
    symbol: _ => /[A-Za-z_.$][A-Za-z0-9_.$]*/,

    // A number, with a suffix for 1024 or 1024 * 1024 or for its base, as in
    // 64K, 0x1000 or 1000h.
    number: _ => token(choice(
      /[0-9]+[KkMm]?/,
      /0[xX][0-9A-Fa-f]+[KkMm]?/,
      /[0-9][0-9A-Fa-f]*[hHxX]/,
      /[0-9]+[uUlL]+/,
    )),

    string: _ => /"[^"\n]*"/,

    _assignment_operator: _ => token(choice(
      '=', '+=', '-=', '*=', '/=', '<<=', '>>=', '&=', '|=', '^=',
    )),

    // The operators outside an expression, such as ! in the attributes of a
    // memory region, or the operators after #if.
    _name_operator: _ => token(choice(
      '!', '&', '|', '^', '+', '-', '/', '<', '?', '==', '!=', '<=', '>=',
      '&&', '||', '<<', '>>', '##',
    )),

    _expression_operator: _ => token(choice(
      '+', '-', '*', '/', '%', '<<', '>>', '==', '!=', '<=', '>=', '<', '>',
      '&', '|', '^', '&&', '||', '!', '~', '?',
    )),

    // An include of the C preprocessor, with its path.
    preproc_include: $ => prec.right(seq(
      alias(token(prec(1, /#[ \t]*include/)), $.preproc_directive),
      optional(choice($.string, $.system_lib_string)),
    )),

    system_lib_string: _ => /<[^>\n]*>/,

    // A directive of the C preprocessor, as in #define or #ifdef.
    preproc_directive: _ => token(prec(1, seq(
      /#[ \t]*/,
      choice(
        'define', 'elif', 'else', 'endif', 'error', 'if', 'ifdef', 'ifndef',
        'line', 'pragma', 'undef', 'warning',
      ),
    ))),

    line_continuation: _ => /\\\r?\n/,

    comment: _ => token(choice(
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      seq('//', /[^\n]*/),
      /#([^#\n][^\n]*)?/,
    )),
  },
});
