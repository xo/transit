/**
 * @file A small grammar of Haxe
 * @license MIT
 */

// xo writes this grammar from the manual of Haxe 4, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A source file
// is a list of items: keywords, names, literals, operators, function calls
// and groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas. The highlight query
// finds the parts of a declaration from the order of the items, such as the
// name after class.
//
// Each reserved word is a node keyword, which holds an anonymous node with
// the name of the word, such as "class". The words that are keywords only
// in some places, such as from, to and is, are identifiers.
//
// A function call is a name with ( right after it, with no space. The type
// parameters in angle brackets are operators and names.
//
// A string in single quotes holds substitutions, as in 'a $b ${c + 1}'. A
// string in double quotes holds none. Each one can span lines.
//
// A directive of the conditional compilation, such as #if or #end, is a
// node directive, and its condition is a list of items. The grammar reads
// the text of each branch.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'break', 'case', 'cast', 'catch', 'class', 'continue',
  'default', 'do', 'dynamic', 'else', 'enum', 'extends', 'extern', 'final',
  'for', 'function', 'if', 'implements', 'import', 'in', 'inline',
  'interface', 'macro', 'new', 'operator', 'overload', 'override',
  'package', 'private', 'public', 'return', 'static', 'super', 'switch',
  'this', 'throw', 'try', 'typedef', 'untyped', 'using', 'var', 'while',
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
  name: 'haxe',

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
      $.boolean,
      $.null,
      $.identifier,
      $.metadata,
      $.directive,
      $.member,
      $.call,
      $.string,
      $.regex,
      $.number,
      $.operator,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // A group in parentheses, such as the condition of an if.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array, a map or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block, an object or a structure type.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // Metadata, such as @:native or @test. Its arguments are the next group.
    metadata: _ => /@:?[A-Za-z_][A-Za-z0-9_.]*/,

    // A directive of the conditional compilation, such as #if.
    directive: _ => /#[a-z]+/,

    // The name after a dot, as in a.b, a?.b, a.b(), Foo.new and the * of
    // import haxe.macro.*. A dot alone comes after a number, as in 1., and
    // in a text that is not complete.
    member: $ => prec.right(seq(
      choice('.', '?.'),
      optional(choice($.identifier, $.call, $.keyword, '*')),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // The content of a string has a precedence above the comment, so that //
    // in a string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\$]+/)),
          token.immediate(prec(1, '$')),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('\''),
      ),
    ),

    // An escape sequence, or two dollar signs, which stand for one.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\x[0-9a-fA-F]{2}/,
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[0-7]{3}/,
      /\\[^xu]/,
      '$$',
    ))),

    // A substitution, as in $name or ${a + b}.
    interpolation: $ => choice(
      alias(token.immediate(prec(1, /\$[A-Za-z_][A-Za-z0-9_]*/)), $.identifier),
      seq(token.immediate(prec(1, '${')), optional($.element), '}'),
    ),

    // A regular expression, as in ~/[a-z]+/gi.
    regex: _ => /~\/([^/\\\n]|\\[^\n])*\/[a-z]*/,

    // An integer or a floating-point number, with _ between digits and a
    // suffix, such as 0xFF, 1_000, 1.5e3 or 5i32. A dot is part of a number
    // only before a digit, so that 0...10 is a range, and 1. is a number and a
    // member.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?([iuf][0-9]+)?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?/,
      /0[xX][0-9a-fA-F_]+([iu][0-9]+)?/,
      /0[bB][01_]+([iu][0-9]+)?/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '++', '--', '==', '!=', '<', '>', '<=', '>=',
      '&&', '||', '!', '~', '&', '|', '^', '<<', '>>', '>>>', '=', '+=',
      '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '??',
      '??=', '?', '->', '=>', '...',
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text. A name that
    // starts with a dollar sign is a reification of a macro, as in $v{x}.
    identifier: _ => /\$[A-Za-z0-9_]*|[A-Za-z_][A-Za-z0-9_]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
