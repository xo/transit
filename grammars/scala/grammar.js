/**
 * @file A small grammar of Scala
 * @license MIT
 */

// xo writes this grammar from the Scala 2 and Scala 3 language
// specifications, for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each definition and expression. A source file is
// a list of items: keywords, names, selections, calls, literals, operators,
// annotations and groups in parentheses, brackets or braces. A line break
// is white space, so the syntax with braces and the syntax with indentation
// are the same list of items. The highlight query finds the parts of a
// definition from the order of the items, such as the name after def or
// class.
//
// The reserved words are one node keyword. The soft keywords, such as
// using, extension and opaque, are identifiers, because a program can use
// them as names. The highlight query finds them by their names. true, false
// and null are nodes of their own.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */, and a comment /* ... */ can hold other such comments,
// up to three levels deep. A string in double quotes has a node for each
// escape sequence. A string with a name right before it, such as s"..." or
// f"""...""", holds the substitutions $x and ${...}.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'case', 'catch', 'class', 'def', 'do', 'else', 'enum',
  'export', 'extends', 'final', 'finally', 'for', 'forSome', 'given', 'if',
  'implicit', 'import', 'lazy', 'macro', 'match', 'new', 'object',
  'override', 'package', 'private', 'protected', 'return', 'sealed', 'super',
  'then', 'this', 'throw', 'trait', 'try', 'type', 'val', 'var', 'while',
  'with', 'yield',
];

// The characters of an operator but / and *. A slash is an operator only
// when no * or / comes right after it, so that it does not start a comment.
const OPERATOR_CHARS = '!#%&+\\-:<=>?@\\\\^|~';

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

/**
 * Returns a regular expression for a comment /* ... *\/ that holds other
 * such comments, up to depth levels deep. At the last level, /* is text.
 *
 * @param {number} depth
 * @returns {RegExp}
 */
function nestedComment(depth) {
  let comment = String.raw`/\*[^*]*\*+([^/*][^*]*\*+)*/`;
  for (let i = 0; i < depth; i++) {
    comment = String.raw`/\*([^*/]|\*+[^*/]|/+[^*/]|${comment})*\*+/`;
  }
  return new RegExp(comment);
}

module.exports = grammar({
  name: 'scala',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    compilation_unit: $ => repeat(choice($._item, ',', ')', ']', '}')),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.selection,
      $.call,
      $.string,
      $.interpolated_string,
      $.character,
      $.symbol,
      $.number,
      $.boolean,
      $.null,
      $.operator,
      $.annotation,
      ';',
      ':',
      $.list,
      $.array,
      $.block,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A group in parentheses, such as the parameters of a method.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as the type parameters of a class.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a block or the body of a class.
    block: $ => seq('{', elements($), '}'),

    element: $ => repeat1($._item),

    // The name after a dot, as in a.b, a.b(c) and a.+, or the names of an
    // import in braces, as in import a.{b, c}.
    selection: $ => seq(
      '.',
      choice($.identifier, $.call, $.operator, $.block),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An annotation, such as @main or @deprecated.
    annotation: _ => /@[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/,

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // A string in double quotes, or a string in three quotes.
    // The content has a precedence above the comment, so that // in a
    // string is not a comment.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      seq(
        '"""',
        repeat(token.immediate(prec(1, /([^"]|"{1,2}[^"])+/))),
        token.immediate('"""'),
      ),
    ),

    // A string with the name of an interpolator right before it, such as
    // s"..." or raw"...". A $ that does not start a substitution is text.
    interpolated_string: $ => seq(
      field('interpolator', $.identifier),
      choice(
        seq(
          token.immediate('"'),
          repeat(choice(
            token.immediate(prec(1, /([^"\\$\n]|\$[^A-Za-z_{$"\\\n])+/)),
            $.escape_sequence,
            $.interpolation,
          )),
          token.immediate('"'),
        ),
        seq(
          token.immediate('"""'),
          repeat(choice(
            token.immediate(prec(1, /([^"$]|\$[^A-Za-z_{$"]|"{1,2}[^"])+/)),
            $.escape_sequence,
            $.interpolation,
          )),
          token.immediate('"""'),
        ),
      ),
    ),

    // A substitution: $ with a name, or ${ with an expression and }.
    interpolation: $ => choice(
      seq(
        token.immediate(prec(1, '$')),
        alias(token.immediate(/[A-Za-z_][A-Za-z0-9_]*/), $.identifier),
      ),
      seq(token.immediate(prec(1, '${')), optional($.element), '}'),
    ),

    // An escape sequence, or $$, an escaped $ in an interpolated string. A
    // backslash before any other character is an escape sequence too, so
    // that the text of raw"\d" is not an error.
    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u+[0-9a-fA-F]{4}/,
      /\\[0-7]{1,3}/,
      /\\[^\n]/,
      '$$',
    ))),

    character: _ => token(seq(
      '\'',
      choice(/[^'\\\n]/, /\\u+[0-9a-fA-F]{4}/, /\\[^\n]/),
      '\'',
    )),

    // A symbol of Scala 2, such as 'name.
    symbol: _ => /'[A-Za-z_][A-Za-z0-9_]*/,

    // An integer or a floating-point number, in base 10, 16 or 2, with _
    // between two digits and an optional suffix.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?[lLfFdD]?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?[fFdD]?/,
      /0[xX][0-9a-fA-F_]+[lL]?/,
      /0[bB][01_]+[lL]?/,
    )),

    // An operator is a run of operator characters, such as +, ::, => or
    // <-. A ' alone starts a quote of Scala 3, as in '{ x }.
    operator: _ => token(choice(
      new RegExp(`[${OPERATOR_CHARS}*]+`),
      new RegExp(`/([${OPERATOR_CHARS}][${OPERATOR_CHARS}*/]*)?`),
      '\'',
    )),

    // The rule comes after the rules that hold keywords, such as boolean
    // and null, because the token that comes first wins when two tokens
    // match the same text. A name in back quotes can hold any character.
    identifier: _ => token(choice(
      /[A-Za-z_$À-￿][A-Za-z0-9_$À-￿]*/,
      /`[^`\n]+`/,
    )),

    // A comment is // to the end of the line, or /* ... */. A comment
    // /* ... */ can hold other such comments, up to three levels deep.
    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      nestedComment(3),
    )),
  },
});
