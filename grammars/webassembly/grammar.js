/**
 * @file A small grammar of the text format of WebAssembly
 * @license MIT
 */

// xo writes this grammar from the WebAssembly specification, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// reads the tokens of the text format and the lists in parentheses. It does
// not read the form of each field of a module, so a list such as (func ...)
// and a folded instruction such as (i32.add ...) are the same node. One
// grammar reads the modules of a .wat file, the scripts of a .wast file and
// the text of the component model.
//
// Each word that starts a list or a block, such as module or loop, is a node
// keyword, which holds an anonymous node with the name of the word. A word
// with a dot, such as i32.add or local.get, is a node instruction. Each other
// word, such as i32, funcref or nop, is an identifier, and the highlight
// query finds it by its name. A name with a dollar sign, such as $add, is a
// node name.
//
// An argument of an instruction, such as offset=8, is a node attribute.
//
// The grammar needs no external scanner. A block comment nests, so it is a
// rule and not a token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  // The fields of a module.
  'data', 'declare', 'elem', 'export', 'field', 'func', 'global', 'import',
  'item', 'local', 'memory', 'module', 'mut', 'offset', 'param', 'rec',
  'ref', 'result', 'start', 'sub', 'final', 'table', 'tag', 'type',
  // The control instructions, whose name has no dot.
  'block', 'br', 'br_if', 'br_on_cast', 'br_on_cast_fail', 'br_on_non_null',
  'br_on_null', 'br_table', 'call', 'call_indirect', 'call_ref', 'catch',
  'catch_all', 'catch_all_ref', 'catch_ref', 'delegate', 'do', 'else', 'end',
  'if', 'loop', 'rethrow', 'return', 'return_call', 'return_call_indirect',
  'return_call_ref', 'then', 'throw', 'throw_ref', 'try', 'try_table',
  // The commands of a script.
  'assert_exception', 'assert_exhaustion', 'assert_invalid',
  'assert_malformed', 'assert_return', 'assert_trap', 'assert_unlinkable',
  'get', 'invoke', 'register',
  // The words of the component model.
  'alias', 'canon', 'component', 'core', 'instance', 'instantiate', 'with',
];

// The characters of a name after the dollar sign.
const NAME = /[0-9A-Za-z!#$%&'*+\-.\/:<=>?@\\^_`|~]+/;

module.exports = grammar({
  name: 'webassembly',

  extras: $ => [
    /\s/,
    $.comment,
    $.block_comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a module, so a closing
    // parenthesis with no opening one is not an error at the top of the
    // text.
    source_file: $ => repeat(choice($._item, ')')),

    _item: $ => choice(
      $.keyword,
      $.instruction,
      $.identifier,
      $.name,
      $.attribute,
      $.string,
      $.number,
      $.list,
      $.annotation,
    ),

    // A list, such as a field of a module or a folded instruction.
    list: $ => seq('(', repeat($._item), ')'),

    // An annotation, such as (@custom "name" "data"). There is no space
    // between the parenthesis and the @.
    annotation: $ => seq(
      '(',
      field('name', $.annotation_name),
      repeat($._item),
      ')',
    ),

    annotation_name: _ => token.immediate(
      /@([0-9A-Za-z!#$%&'*+\-.\/:<=>?@\\^_`|~]+|"[^"\n]*")/),

    keyword: _ => choice(...KEYWORDS),

    // An instruction with a dot in its name, such as i32.add, local.get or
    // i32.atomic.rmw8.add_u.
    instruction: _ => /[a-z][a-z0-9_]*(\.[a-z0-9_]+)+/,

    // The memory argument of an instruction, such as offset=8 or align=4.
    // The word offset is a keyword too, as in (offset i32.const 0).
    attribute: $ => seq(
      field('name', choice(
        $.identifier,
        alias('offset', $.identifier),
      )),
      token.immediate('='),
      field('value', choice($.number, $.identifier)),
    ),

    // The name of a function, a local, a label and so on, such as $add or
    // $"a name".
    name: _ => token(seq('$', choice(NAME, /"[^"\n]*"/))),

    // A string. The content has a precedence above the comment, so that ;;
    // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[0-9a-fA-F][0-9a-fA-F]/,
      /\\u\{[0-9a-fA-F_]+\}/,
      /\\[^0-9a-fA-F\n]/,
    ))),

    // An integer or a floating-point number, in base 10 or 16, with
    // underscores between its digits, or an infinity or a NaN.
    number: _ => choice(
      'inf',
      'nan',
      token(choice(
        /[+-]?[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
        /[+-]?0x[0-9a-fA-F][0-9a-fA-F_]*(\.[0-9a-fA-F_]*)?([pP][+-]?[0-9][0-9_]*)?/,
        /[+-](inf|nan)/,
        /[+-]?nan:(canonical|arithmetic|0x[0-9a-fA-F_]+)/,
      )),
    ),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[a-zA-Z_][0-9A-Za-z_\-]*/,

    comment: _ => /;;[^\n]*/,

    // A block comment can hold another block comment. Its tokens have a
    // precedence above the line comment, so ;; in a block comment is not a
    // line comment.
    block_comment: $ => seq(
      token(prec(1, '(;')),
      repeat(choice(
        token.immediate(prec(1, /[^(;]+/)),
        token.immediate(prec(1, '(')),
        token.immediate(prec(1, ';')),
        $.block_comment,
      )),
      token.immediate(prec(1, ';)')),
    ),
  },
});
