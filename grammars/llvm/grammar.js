/**
 * @file A small grammar of the textual form of LLVM IR
 * @license MIT
 */

// xo writes this grammar from the LLVM Language Reference Manual, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each instruction. A module is a list of items:
// instructions, keywords, types, constants, names, labels, metadata,
// literals and groups in parentheses, brackets, braces or angle brackets. A
// line break is white space, so the grammar does not know where an
// instruction ends.
//
// Only the start of a function has a form of its own, the node function: the
// word define or declare, the items before the name, the name and the
// parameters. So the highlight query can find the name of the function and
// its parameters.
//
// The names of the instructions, the keywords, the types and the constants
// are the nodes instruction, keyword, type and constant. Every other word is
// a node identifier. Most of these words are attributes, such as nounwind and
// noundef. LLVM adds new ones in most versions, so the grammar does not list
// them.
//
// A word and a colon are one token. In a group in parentheses it is the name
// of a field, as in !DILocation(line: 1), and it is a label in every other
// place.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const INSTRUCTIONS = [
  'add', 'addrspacecast', 'alloca', 'and', 'ashr', 'atomicrmw', 'bitcast',
  'br', 'call', 'callbr', 'catchpad', 'catchret', 'catchswitch',
  'cleanuppad', 'cleanupret', 'cmpxchg', 'extractelement', 'extractvalue',
  'fadd', 'fcmp', 'fdiv', 'fence', 'fmul', 'fneg', 'fpext', 'fptosi',
  'fptoui', 'fptrunc', 'freeze', 'frem', 'fsub', 'getelementptr', 'icmp',
  'indirectbr', 'insertelement', 'insertvalue', 'inttoptr', 'invoke',
  'landingpad', 'load', 'lshr', 'mul', 'or', 'phi', 'ptrtoaddr', 'ptrtoint',
  'resume', 'ret', 'sdiv', 'select', 'sext', 'shl', 'shufflevector',
  'sitofp', 'srem', 'store', 'sub', 'switch', 'trunc', 'udiv', 'uitofp',
  'unreachable', 'urem', 'va_arg', 'xor', 'zext',
];

const KEYWORDS = [
  // The top of a module.
  'alias', 'asm', 'attributes', 'blockaddress', 'comdat', 'constant',
  'datalayout', 'dso_local_equivalent', 'gc', 'global', 'ifunc', 'module',
  'no_cfi', 'personality', 'prefix', 'prologue', 'section',
  'source_filename', 'target', 'triple', 'type', 'uselistorder',
  'uselistorder_bb', 'partition', 'code_model',
  // The linkage, the visibility and the storage of a name.
  'appending', 'available_externally', 'common', 'default', 'dllexport',
  'dllimport', 'dso_local', 'dso_preemptable', 'extern_weak', 'external',
  'externally_initialized', 'hidden', 'internal', 'linkonce', 'linkonce_odr',
  'local_unnamed_addr', 'private', 'protected', 'thread_local',
  'unnamed_addr', 'weak', 'weak_odr', 'initialexec', 'localdynamic',
  'localexec', 'any', 'exactmatch', 'largest', 'nodeduplicate', 'samesize',
  // The calling conventions.
  'amdgpu_kernel', 'anyregcc', 'cc', 'ccc', 'coldcc', 'cxx_fast_tlscc',
  'fastcc', 'ghccc', 'preserve_allcc', 'preserve_mostcc', 'ptx_device',
  'ptx_kernel', 'spir_func', 'spir_kernel', 'swiftcc', 'swifttailcc',
  'tailcc', 'win64cc', 'x86_fastcallcc', 'x86_stdcallcc', 'x86_thiscallcc',
  'x86_vectorcallcc', 'x86_64_sysvcc',
  // The parts of an instruction.
  'addrspace', 'align', 'atomic', 'caller', 'catch', 'cleanup', 'exact',
  'filter', 'from', 'inalloca', 'inbounds', 'inrange', 'musttail', 'nneg',
  'notail', 'nsw', 'nusw', 'nuw', 'disjoint', 'samesign', 'syncscope',
  'tail', 'to', 'unwind', 'volatile', 'within', 'x', 'sideeffect',
  'alignstack', 'inteldialect', 'distinct', 'vscale', 'splat',
  // The flags of fast mathematics.
  'afn', 'arcp', 'contract', 'fast', 'ninf', 'nnan', 'nsz', 'reassoc',
  // The orders of an atomic operation.
  'acq_rel', 'acquire', 'monotonic', 'release', 'seq_cst', 'unordered',
  // The conditions of icmp and fcmp.
  'eq', 'ne', 'oeq', 'oge', 'ogt', 'ole', 'olt', 'one', 'ord', 'sge', 'sgt',
  'sle', 'slt', 'ueq', 'uge', 'ugt', 'ule', 'ult', 'une', 'uno',
  // The operations of atomicrmw that are not instructions.
  'fmax', 'fmin', 'max', 'min', 'nand', 'umax', 'umin', 'xchg',
  'uinc_wrap', 'udec_wrap',
];

const TYPES = [
  'bfloat', 'double', 'float', 'fp128', 'half', 'label', 'metadata',
  'opaque', 'ppc_fp128', 'ptr', 'token', 'void', 'x86_amx', 'x86_fp80',
  'x86_mmx',
];

const CONSTANTS = [
  'false', 'none', 'null', 'poison', 'true', 'undef', 'zeroinitializer',
];

/**
 * Returns the part of a name after its first sign.
 */
function name() {
  return choice(
    /[-A-Za-z$._][-A-Za-z$._0-9]*/,
    /[0-9]+/,
    /"[^"\n]*"/,
  );
}

module.exports = grammar({
  name: 'llvm',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // sign with no opening one is not an error at the top of the text.
    module: $ => repeat(choice(
      $._item,
      $.function,
      ',',
      ')',
      ']',
      '}',
      '>',
      '}>',
    )),

    _item: $ => choice(
      $._simple_item,
      $.global_name,
      $.label,
      $.list,
    ),

    // The items that can also come before the name of a function.
    _simple_item: $ => choice(
      $.instruction,
      $.keyword,
      $.type,
      $.constant,
      $.identifier,
      $.local_name,
      $.metadata_name,
      $.debug_record,
      $.attribute_group,
      $.summary_entry,
      $.comdat_name,
      $.number,
      $.string,
      $.operator,
      '!',
      ':',
      $.array,
      $.block,
      $.vector,
      $.packed_struct,
    ),

    // The start of a function, as in define i32 @main(i32 %argc). The name
    // and the parameters can be missing in a half-written text.
    function: $ => prec.right(seq(
      field('keyword', alias($._function_keyword, $.keyword)),
      repeat(choice($._simple_item, $.list)),
      optional(seq(
        field('name', $.global_name),
        optional(field('parameters', $.list)),
      )),
    )),

    _function_keyword: _ => choice('define', 'declare'),

    instruction: _ => choice(...INSTRUCTIONS),

    keyword: _ => choice(...KEYWORDS),

    // A basic type. An integer type has its width in its name, as in i32.
    type: _ => choice(...TYPES, /i[0-9]+/),

    constant: _ => choice(...CONSTANTS),

    // A group in parentheses, such as the arguments of a call or the fields
    // of a metadata node.
    list: $ => seq(
      '(',
      repeat(choice(
        $._simple_item,
        $.global_name,
        alias($.label, $.field_name),
        $.list,
        ',',
      )),
      ')',
    ),

    // The type of an array, a constant array, the pairs of phi or the
    // cases of switch.
    array: $ => seq('[', repeat(choice($._item, ',')), ']'),

    // The body of a function, a structure, the operands of a metadata node
    // or the attributes of a group.
    block: $ => seq('{', repeat(choice($._item, $.function, ',')), '}'),

    // The type of a vector, as in <4 x float>, or a constant vector.
    vector: $ => seq('<', repeat(choice($._item, ',')), '>'),

    packed_struct: $ => seq('<{', repeat(choice($._item, ',')), '}>'),

    // The name of a function or of a global variable, as in @main or
    // @"a name".
    global_name: _ => token(seq('@', name())),

    // The name of a register, a parameter or a type, as in %0 or %struct.S.
    local_name: _ => token(seq('%', name())),

    // The name of a metadata node, as in !0 or !dbg, or of a node with
    // fields, as in !DILocation.
    metadata_name: _ => /!([-A-Za-z$._\\][-A-Za-z$._0-9\\]*|[0-9]+)/,

    // A debug record, as in #dbg_value(i32 %x, !1, !DIExpression(), !2).
    debug_record: _ => /#dbg_[a-z_]+/,

    // A group of attributes, as in #0.
    attribute_group: _ => /#[0-9]+/,

    // An entry of the summary of ThinLTO, as in ^0.
    summary_entry: _ => /\^[0-9]+/,

    comdat_name: _ => token(seq('$', name())),

    // A label of a basic block, as in entry: or 5:.
    label: _ => token(choice(
      /[-A-Za-z$._0-9]+:/,
      /"[^"\n]*":/,
    )),

    // An integer or a floating-point number. A number in base 16 can have a
    // letter for its type after 0x, as in 0xK3FFF8000000000000000.
    number: _ => token(choice(
      /[-+]?[0-9]+(\.[0-9]*([eE][-+]?[0-9]+)?)?/,
      /[usf]?0x[KLMHR]?[0-9A-Fa-f]+/,
    )),

    // A string. A constant array of bytes starts with c", as in c"a\00". The
    // content has a precedence above the comment, so that ; in a string is
    // not a comment.
    string: $ => seq(
      choice('"', 'c"'),
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      token.immediate('"'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[0-9A-Fa-f]{2}/,
      /\\[^0-9A-Fa-f"]/,
      /\\/,
    ))),

    operator: _ => choice('=', '...', '|', '*'),

    // The rule comes after the rules that hold words, because the token that
    // comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_.]*/,

    comment: _ => /;[^\n]*/,
  },
});
