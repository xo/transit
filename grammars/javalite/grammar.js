/**
 * @file A small grammar of Java, for the code blocks of Markdown
 * @license MIT
 */

// xo writes this grammar from the Java Language Specification, for the
// code blocks of Markdown (D145). It sits next to the fixture grammar java,
// which stays for the tests of phase 3, and it copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A text is a
// list of items: keywords, names, annotations, member accesses, method
// references, calls, literals, operators and groups in parentheses,
// brackets or braces. A group holds its items in nodes element, one for
// each part between two commas, so that an anchor of a query can find the
// first item of a part. The highlight query finds the parts of a
// declaration from the order of the items, such as the name after class.
//
// The reserved words and the contextual keywords var, record, sealed,
// non-sealed, permits and yield are one node keyword, and the names of the
// primitive types are one node primitive_type. The words of a module
// declaration, such as requires and exports, are names, because a program
// often uses words such as to and with as names.
//
// A call is a name with ( right after it, with no space. So f(x) is a call,
// and the condition in if (x) is a group.
//
// The grammar reads the angle brackets of a generic type as operators,
// because a flat grammar cannot tell the < of a type from the operator
// "less than". A lambda is a name or a group in parentheses, the operator
// -> and an expression or a block. A method reference is :: and a name, as
// in String::valueOf, or :: new.
//
// The grammar needs no external scanner. A string is in double quotes, and
// a text block is in three double quotes and can hold line breaks. Both
// have a node for each escape sequence.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'assert', 'break', 'case', 'catch', 'class', 'const',
  'continue', 'default', 'do', 'else', 'enum', 'extends', 'final',
  'finally', 'for', 'goto', 'if', 'implements', 'import', 'instanceof',
  'interface', 'native', 'new', 'package', 'private', 'protected', 'public',
  'return', 'static', 'strictfp', 'super', 'switch', 'synchronized', 'this',
  'throw', 'throws', 'transient', 'try', 'volatile', 'while',
  // The contextual keywords.
  'non-sealed', 'permits', 'record', 'sealed', 'var', 'yield',
];

const PRIMITIVE_TYPES = [
  'boolean', 'byte', 'char', 'double', 'float', 'int', 'long', 'short',
  'void',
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
  name: 'javalite',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    program: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.primitive_type,
      $.boolean,
      $.null,
      $.identifier,
      $.annotation,
      $.member,
      $.method_reference,
      $.call,
      $.string,
      $.text_block,
      $.char,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // A group in parentheses, such as the parameters of a method.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an index or the dimension of an array.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or an initializer.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // An annotation, such as @Override or @java.lang.Deprecated. Its
    // arguments are the next group. @interface is an annotation too, and
    // the highlight query finds it by its text.
    annotation: _ => /@[ \t]*[A-Za-z_$][A-Za-z0-9_$]*(\.[A-Za-z_$][A-Za-z0-9_$]*)*/,

    // The name after a dot, as in a.b, a.b(), Point.class and the * of
    // import java.util.*.
    member: $ => seq('.', choice($.identifier, $.call, $.keyword, '*')),

    // A method reference, as in String::valueOf or ArrayList::new.
    method_reference: $ => seq('::', choice($.identifier, $.keyword)),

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

    // A text block. A quote or two quotes in a row are content. The end
    // has a higher precedence than the content, so that three quotes end
    // the text block.
    text_block: $ => seq(
      '"""',
      repeat(choice(
        token.immediate(prec(1, choice(/[^"\\]+/, '"', '""'))),
        $.escape_sequence,
      )),
      token.immediate(prec(2, '"""')),
    ),

    escape_sequence: _ => token.immediate(prec(1, seq('\\', choice(
      /u+[0-9a-fA-F]{4}/,
      /[0-7]{1,3}/,
      /[^u0-7]/,
      'u',
    )))),

    char: _ => token(seq(
      '\'',
      repeat(choice(/[^'\\\n]/, /\\[^\n]/)),
      '\'',
    )),

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between digits and a suffix, such as 1_000L, 0xFF, 1.5e3 or 2.5f.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9][0-9_]*)?[lLfFdD]?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?[fFdD]?/,
      /0[xX][0-9a-fA-F_]*(\.[0-9a-fA-F_]*)?([pP][+-]?[0-9][0-9_]*)?[lLfFdD]?/,
      /0[bB][01_]+[lL]?/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '<', '>', '<=', '>=',
      '&&', '||', '!', '~', '&', '|', '^', '<<', '>>', '>>>', '=', '+=',
      '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '?',
      '->', '...',
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text.
    identifier: _ => /[A-Za-z_$À-￿][A-Za-z0-9_$À-￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
