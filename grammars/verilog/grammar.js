/**
 * @file A small grammar of Verilog and SystemVerilog
 * @license MIT
 */

// xo writes this grammar from IEEE 1364, the standard of Verilog, and IEEE
// 1800, the standard of SystemVerilog, for the code blocks of Markdown
// (D145). One grammar reads both languages, because SystemVerilog holds
// Verilog. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, system tasks, compiler directives, member
// accesses, calls, literals, operators and groups in parentheses, brackets
// or braces. begin and end are keywords, not a group. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part. The highlight query
// finds the parts of a declaration from the order of the items, such as the
// name after module.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "module". The token identifier is the word
// of the grammar. The keywords are the reserved words of IEEE 1800, so a
// reserved word of SystemVerilog, such as logic, is a keyword in Verilog
// too.
//
// A call is a name with ( right after it, with no space. So f(x) and the
// instance u0(.clk(clk)) are calls, and the condition in if (x) is a group.
// A port by name, as in .clk(clk), is a member.
//
// A compiler directive, such as `timescale, and a macro, such as `WIDTH,
// are one token, a node directive. `define is a node define, so that the
// highlight query can find the name of the macro after it. The grammar does
// not read a directive to the end of its line.
//
// A number is one token, with its size, its base and its digits, as in
// 8'hFF, or a time, as in 10ns. A ' alone is an operator, as in the cast
// int'(x) and the pattern '{a, b}.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of IEEE 1800-2023.
const KEYWORDS = [
  'accept_on', 'alias', 'always', 'always_comb', 'always_ff',
  'always_latch', 'and', 'assert', 'assign', 'assume', 'automatic',
  'before', 'begin', 'bind', 'bins', 'binsof', 'bit', 'break', 'buf',
  'bufif0', 'bufif1', 'byte', 'case', 'casex', 'casez', 'cell', 'chandle',
  'checker', 'class', 'clocking', 'cmos', 'config', 'const', 'constraint',
  'context', 'continue', 'cover', 'covergroup', 'coverpoint', 'cross',
  'deassign', 'default', 'defparam', 'design', 'disable', 'dist', 'do',
  'edge', 'else', 'end', 'endcase', 'endchecker', 'endclass',
  'endclocking', 'endconfig', 'endfunction', 'endgenerate', 'endgroup',
  'endinterface', 'endmodule', 'endpackage', 'endprimitive', 'endprogram',
  'endproperty', 'endsequence', 'endspecify', 'endtable', 'endtask', 'enum',
  'event', 'eventually', 'expect', 'export', 'extends', 'extern', 'final',
  'first_match', 'for', 'force', 'foreach', 'forever', 'fork', 'forkjoin',
  'function', 'generate', 'genvar', 'global', 'highz0', 'highz1', 'if',
  'iff', 'ifnone', 'ignore_bins', 'illegal_bins', 'implements', 'implies',
  'import', 'incdir', 'include', 'initial', 'inout', 'input', 'inside',
  'instance', 'int', 'integer', 'interconnect', 'interface', 'intersect',
  'join', 'join_any', 'join_none', 'large', 'let', 'liblist', 'library',
  'local', 'localparam', 'logic', 'longint', 'macromodule', 'matches',
  'medium', 'modport', 'module', 'nand', 'negedge', 'nettype', 'new',
  'nexttime', 'nmos', 'nor', 'noshowcancelled', 'not', 'notif0', 'notif1',
  'null', 'or', 'output', 'package', 'packed', 'parameter', 'pmos',
  'posedge', 'primitive', 'priority', 'program', 'property', 'protected',
  'pull0', 'pull1', 'pulldown', 'pullup', 'pulsestyle_ondetect',
  'pulsestyle_onevent', 'pure', 'rand', 'randc', 'randcase',
  'randsequence', 'rcmos', 'real', 'realtime', 'ref', 'reg', 'reject_on',
  'release', 'repeat', 'restrict', 'return', 'rnmos', 'rpmos', 'rtran',
  'rtranif0', 'rtranif1', 's_always', 's_eventually', 's_nexttime',
  's_until', 's_until_with', 'scalared', 'sequence', 'shortint',
  'shortreal', 'showcancelled', 'signed', 'small', 'soft', 'solve',
  'specify', 'specparam', 'static', 'string', 'strong', 'strong0',
  'strong1', 'struct', 'super', 'supply0', 'supply1', 'sync_accept_on',
  'sync_reject_on', 'table', 'tagged', 'task', 'this', 'throughout',
  'time', 'timeprecision', 'timeunit', 'tran', 'tranif0', 'tranif1', 'tri',
  'tri0', 'tri1', 'triand', 'trior', 'trireg', 'type', 'typedef', 'union',
  'unique', 'unique0', 'unsigned', 'until', 'until_with', 'untyped', 'use',
  'uwire', 'var', 'vectored', 'virtual', 'void', 'wait', 'wait_order',
  'wand', 'weak', 'weak0', 'weak1', 'while', 'wildcard', 'wire', 'with',
  'within', 'wor', 'xnor', 'xor',
];

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

module.exports = grammar({
  name: 'verilog',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.system_name,
      $.directive,
      $.define,
      $.member,
      $.call,
      $.string,
      $.number,
      $.operator,
      '#',
      '@',
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the ports of a module, the
    // parameters after # or the events after @.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as a range, as in [7:0], or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a concatenation, as in {a, b}, or the
    // body of a struct or a constraint.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot: a member, as in s.field, or a port or a
    // parameter by name, as in .clk(clk).
    member: $ => seq('.', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', choice($.identifier, $.system_name)),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A system task or a system function, as in $display.
    system_name: _ => /\$[A-Za-z_][A-Za-z0-9_$]*/,

    // A compiler directive, such as `timescale or `ifdef, or a macro, such
    // as `WIDTH.
    directive: _ => /`[A-Za-z_][A-Za-z0-9_$]*/,

    // The directive `define.
    define: _ => token(prec(1, '`define')),

    // A string in double quotes. The content has a precedence above the
    // comment, so that // in a string is not a comment.
    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[0-7]{1,3}/,
      /\\x[0-9a-fA-F]{1,2}/,
      /\\[^0-7x]/,
    ))),

    // A number: a decimal number or a real number, with a unit of time, as
    // in 10ns, a number with a base, as in 8'hFF or 'b1010, or an unsized
    // literal, as in '0 or 'x.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?(s|ms|us|ns|ps|fs|step)?/,
      /([0-9][0-9_]*[ \t]*)?'[sS]?[bBoOdDhH][ \t]*[0-9a-fA-FxXzZ?][0-9a-fA-FxXzZ?_]*/,
      /'[01xXzZ]/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '**', '++', '--', '==', '!=', '===', '!==',
      '==?', '!=?', '<', '>', '<=', '>=', '&&', '||', '!', '~', '&', '|',
      '^', '~&', '~|', '~^', '^~', '<<', '>>', '<<<', '>>>', '=', '+=', '-=',
      '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '<<<=', '>>>=', '?',
      '->', '->>', '<->', '|->', '|=>', '::', '.*', '\'', '##', '#-#', '#=#',
      '=>', '*>', '+:', '-:', '@@',
    )),

    // A name, or an escaped name, as in \bus+index, to the next white
    // space. The rule comes after the rules that hold keywords, because the
    // token that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_$]*|\\[^\s]+/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
