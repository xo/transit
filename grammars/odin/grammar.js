/**
 * @file A small grammar of Odin
 * @license MIT
 */

// xo writes this grammar from the overview of the Odin language, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A source file
// is a list of items: keywords, names, literals, operators, procedure calls
// and groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas. The highlight query
// finds the parts of a declaration from the order of the items, such as the
// name before :: and proc.
//
// Each reserved word is a node keyword, which holds an anonymous node with
// the name of the word, such as "proc". An operator is a node operator. It
// holds an anonymous node for each operator that the highlight query needs,
// such as "::".
//
// A procedure call is a name with ( right after it, with no space. proc is
// a keyword, so its parameters are a group.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */. A block comment can hold other block comments, to a
// depth of three.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'asm', 'auto_cast', 'bit_field', 'bit_set', 'break', 'case', 'cast',
  'context', 'continue', 'defer', 'distinct', 'do', 'dynamic', 'else',
  'enum', 'fallthrough', 'for', 'foreign', 'if', 'import', 'in', 'map',
  'matrix', 'not_in', 'or_break', 'or_continue', 'or_else', 'or_return',
  'package', 'proc', 'return', 'struct', 'switch', 'transmute', 'typeid',
  'union', 'using', 'when', 'where',
];

/**
 * Returns the pattern of a block comment that holds other block comments to
 * a depth of n. The text of a comment holds no start and no end of a
 * comment, except in the comments that it holds.
 *
 * @param {number} n
 */
function blockComment(n) {
  const unit = '[^*/]|\\*+[^*/]|/+[^*/]';
  const nested = n === 0 ? '' : `|/*${blockComment(n - 1)}`;
  return `/\\*(${unit}${nested})*\\*+/`;
}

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
  name: 'odin',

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
      $.polymorphic_name,
      $.attribute,
      $.build_tag,
      $.directive,
      $.selector,
      $.call,
      $.string,
      $.raw_string,
      $.rune,
      $.number,
      $.operator,
      ';',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a procedure.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the size of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or a compound literal.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // An attribute, as in @private or @(require_results).
    attribute: $ => seq('@', choice($.identifier, $.list)),

    // A tag of a file, as in #+build linux. It ends at the end of the line.
    build_tag: _ => /#\+[^\n]*/,

    // A directive of the compiler, as in #partial or #load.
    directive: _ => /#[A-Za-z_][A-Za-z0-9_]*/,

    // A name of a parameter that the call gives, as in $T.
    polymorphic_name: _ => /\$[A-Za-z_][A-Za-z0-9_]*/,

    // The part after a dot: a name, a call, the type of a type assertion,
    // as in x.(T), or the ? of x.?. A selector with no name before it is a
    // value of an enum, as in .Red.
    selector: $ => seq('.', choice(
      $.identifier,
      $.call,
      $.list,
      alias('?', $.operator),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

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
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\U[0-9a-fA-F]{8}/,
      /\\[0-7]{3}/,
      /\\[^\n]/,
    ))),

    raw_string: _ => /`[^`]*`/,

    rune: _ => /'([^'\\\n]|\\[^\n][^'\n]*)'/,

    // An integer, a floating-point number or an imaginary number, in base
    // 10, 16, 12, 8 or 2, with _ between digits. A dot is part of a number
    // only before a digit, so that 0..<10 is a range.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?[ijk]?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?[ijk]?/,
      /0[xXhH][0-9a-fA-F_]+/,
      /0[zZ][0-9aAbB_]+/,
      /0[oO][0-7_]+/,
      /0[dD][0-9_]+/,
      /0[bB][01_]+/,
    )),

    // The highlight query finds the first operators by their anonymous
    // nodes. Three dashes are a value with no initialization.
    operator: _ => choice(
      ':', '::', ':=', '=', '->', '---',
      token(choice(
        '+', '-', '*', '/', '%', '%%', '&', '|', '~', '&~', '<<', '>>', '+=',
        '-=', '*=', '/=', '%=', '%%=', '&=', '|=', '~=', '&~=', '<<=', '>>=',
        '&&', '||', '&&=', '||=', '!', '^', '?', '==', '!=', '<', '>', '<=',
        '>=', '..', '..=', '..<', '$', '++', '--',
      )),
    ),

    // The rule comes after the rule keyword, because the token that comes
    // first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_\u00C0-\uFFFF][A-Za-z0-9_\u00C0-\uFFFF]*/,

    comment: _ => token(choice(
      /\/\/[^\n]*/,
      new RegExp(blockComment(3)),
    )),
  },
});
