/**
 * @file A small grammar of VHDL
 * @license MIT
 */

// xo writes this grammar from IEEE 1076, the standard of VHDL, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each design unit and statement. A text is a
// list of items: keywords, names, attributes, selected names, calls,
// literals, operators and groups in parentheses. begin and end are
// keywords, not a group. A group holds its items in nodes element, one for
// each part between two commas, so that an anchor of a query can find the
// first item of a part. A semicolon in a group, as in the ports of an
// entity, is an item of the group. The highlight query finds the parts of a
// declaration from the order of the items, such as the name after entity.
//
// VHDL does not tell upper case from lower case in a keyword or a name. A
// keyword is a token in any case. Each keyword is a node keyword, which
// holds an anonymous node with the name of the keyword in lower case, such
// as "entity". The token identifier is the word of the grammar. The names
// of the types of the standard packages, such as std_logic, and the words
// true and false are identifiers, and the highlight query finds them by
// their names in any case.
//
// A call is a name with ( right after it, with no space. So rising_edge(clk)
// and q(0) are calls, and the condition in if (x) is a group. A selected
// name, as in ieee.std_logic_1164.all, is a name and a member for each part
// after a dot.
//
// A ' starts a character, as in '0', or an attribute, as in clk'event. The
// character is the longer token, so it wins when both match. A ' before (
// is an operator, as in the qualified expression unsigned'("01").
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of IEEE 1076-2019.
const KEYWORDS = [
  'abs', 'access', 'after', 'alias', 'all', 'and', 'architecture', 'array',
  'assert', 'assume', 'attribute', 'begin', 'block', 'body', 'buffer',
  'bus', 'case', 'component', 'configuration', 'constant', 'context',
  'cover', 'default', 'disconnect', 'downto', 'else', 'elsif', 'end',
  'entity', 'exit', 'fairness', 'file', 'for', 'force', 'function',
  'generate', 'generic', 'group', 'guarded', 'if', 'impure', 'in',
  'inertial', 'inout', 'is', 'label', 'library', 'linkage', 'literal',
  'loop', 'map', 'mod', 'nand', 'new', 'next', 'nor', 'not', 'null', 'of',
  'on', 'open', 'or', 'others', 'out', 'package', 'parameter', 'port',
  'postponed', 'private', 'procedure', 'process', 'property', 'protected',
  'pure', 'range', 'record', 'register', 'reject', 'release', 'rem',
  'report', 'restrict', 'return', 'rol', 'ror', 'select', 'sequence',
  'severity', 'shared', 'signal', 'sla', 'sll', 'sra', 'srl', 'strong',
  'subtype', 'then', 'to', 'transport', 'type', 'unaffected', 'units',
  'until', 'use', 'variable', 'view', 'vmode', 'vpkg', 'vprop', 'vunit',
  'wait', 'when', 'while', 'with', 'xnor', 'xor',
];

/**
 * Returns a keyword: a token that matches word in any case, as an
 * anonymous node with the name word.
 *
 * @param {string} word
 */
function kw(word) {
  let pattern = '';
  for (const c of word) {
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    pattern += lower === upper ? c : `[${lower}${upper}]`;
  }
  return alias(new RegExp(pattern), word);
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
  name: 'vhdl',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis with no opening one is not an error at the top of the
    // text.
    design_file: $ => repeat(choice($._item, ',', ')')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.member,
      $.call,
      $.attribute,
      $.string,
      $.bit_string,
      $.character,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the ports of an entity, an index or
    // a range, as in (7 downto 0).
    list: $ => seq('(', elements($), ')'),

    element: $ => repeat1($._item),

    // The part after a dot in a selected name, as in work.counter or
    // ieee.std_logic_1164.all.
    member: $ => seq('.', choice($.identifier, $.call, $.keyword)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An attribute, as in clk'event or s'length.
    attribute: _ => /'[A-Za-z][A-Za-z0-9_]*/,

    // A string, with "" for a quote in it.
    string: _ => /"([^"\n]|"")*"/,

    // A bit string, as in x"FF", b"1010" or 8ux"0F".
    bit_string: _ => /[0-9]*[uUsS]?[bBoOxXdD]"[^"\n]*"/,

    // A character, as in '0' or 'Z'.
    character: _ => /'[^\n]'/,

    // A decimal number or a based number, as in 16#FF# or 2#1010#.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?/,
      /[0-9][0-9_]*#[0-9a-fA-F_]+(\.[0-9a-fA-F_]+)?#([eE][+-]?[0-9][0-9_]*)?/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '**', '&', '=', '/=', '<', '<=', '>', '>=', ':=',
      '=>', '<>', '??', '?=', '?/=', '?<', '?<=', '?>', '?>=', '<<', '>>',
      '|', '@', '^', '\'',
    )),

    // A name, or an extended name, as in \a name\. The rule comes after the
    // rules that hold keywords, because the token that comes first wins
    // when two tokens match the same text.
    identifier: _ => /[A-Za-z][A-Za-z0-9_]*|\\([^\\\n]|\\\\)+\\/,

    // A comment: -- to the end of the line, or /* */.
    comment: _ => token(choice(
      seq('--', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
