/**
 * @file A small grammar of Groovy
 * @license MIT
 */

// xo writes this grammar from the Groovy language documentation, for the
// code blocks of Markdown (D145). It also reads the build scripts of Gradle
// and the Jenkinsfile of a pipeline, which are Groovy. It copies no grammar
// of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each declaration and statement. A script is a
// list of items: keywords, names, member accesses, calls, literals,
// operators, annotations and groups in parentheses, brackets or braces. A
// group holds its items in nodes element, one for each part between two
// commas. A closure is a group in braces. The highlight query finds the
// parts of a declaration from the order of the items, such as the name
// after class, and the command calls of a Gradle script, such as
// implementation 'a:b:1', from a name with an argument after it.
//
// A slash starts a slashy string or it is a division, and the grammar
// tells them apart by the item before it, as the grammar javascriptlite
// does. An operand is a name, a literal, this, super, a group in
// parentheses or brackets, a call or a member access. After an operand, a
// slash is a division. In any other place, such as after = or (, a slash
// starts a slashy string. The rules _run and _chunk below hold this order.
//
// The reserved words are one node keyword, and the names of the primitive
// types are one node primitive_type. true, false and null are nodes of
// their own. A call is a name with ( right after it, with no space.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */, or a #! line. A string in double quotes or in three
// double quotes holds the substitutions $x, $x.y and ${...}. A string in
// single quotes has no substitution. A slashy string ends at the end of its
// line, and it and a dollar slashy string $/ ... /$ are one token each.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'as', 'assert', 'break', 'case', 'catch', 'class', 'const',
  'continue', 'def', 'default', 'do', 'else', 'enum', 'extends', 'final',
  'finally', 'for', 'goto', 'if', 'implements', 'import', 'in',
  'instanceof', 'interface', 'native', 'new', 'package',
  'permits', 'private', 'protected', 'public', 'record', 'return',
  'sealed', 'static', 'strictfp', 'switch', 'synchronized', 'threadsafe',
  'throw', 'throws', 'trait', 'transient', 'try', 'var', 'volatile',
  'while', 'yields',
];

const KEYWORD_OPERANDS = ['this', 'super'];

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
  name: 'groovy',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    source_file: $ => seq(
      optional($.shebang),
      optional($._items),
      repeat(seq(choice(',', ')', ']', '}'), optional($._items))),
    ),

    // A list of items. A _chunk ends in a place where a slashy string can
    // come, and a _run ends after an operand.
    _items: $ => choice(
      seq(repeat1($._chunk), optional($._run)),
      $._run,
    ),

    _chunk: $ => choice(
      $._prefix,
      seq($._run, choice($._prefix, $._infix)),
    ),

    _run: $ => seq(
      choice($.slashy_string, $._operand),
      repeat($._operand),
    ),

    // The items that a slashy string can follow. The arrow -> of a closure
    // is a token of its own, so that the highlight query can find the
    // parameters before it.
    _prefix: $ => choice(
      $.keyword,
      $.primitive_type,
      $.operator,
      $.closure,
      $.annotation,
      ':',
      '->',
      ';',
    ),

    // The operators that only an operand can come before.
    _infix: $ => alias(choice('/', '/='), $.operator),

    _operand: $ => choice(
      $.identifier,
      alias($._keyword_operand, $.keyword),
      $.number,
      $.string,
      $.gstring,
      $.dollar_slashy_string,
      $.boolean,
      $.null,
      $.list,
      $.array,
      $.call,
      $.member,
    ),

    keyword: _ => choice(...KEYWORDS),

    _keyword_operand: _ => choice(...KEYWORD_OPERANDS),

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    // A group in parentheses, such as the arguments of a method.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as a list, a map or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a closure, a block or the body of a
    // class.
    closure: $ => seq('{', elements($), '}'),

    element: $ => $._items,

    // The name after a dot, as in a.b, a?.b, a*.b, a.&b and a.@b, or the *
    // of an import, as in import a.b.*.
    member: $ => seq(
      choice('.', '?.', '*.', '.&', '.@', '::'),
      choice($.identifier, $.call, $.string, $.gstring, $.operator),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // An annotation, such as @Override or @groovy.transform.CompileStatic.
    annotation: _ => /@[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/,

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    // A string in single quotes or in three single quotes. It holds no
    // substitution.
    string: $ => choice(
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('\''),
      ),
      seq(
        '\'\'\'',
        repeat(choice(
          token.immediate(prec(1, /([^'\\]|'{1,2}[^'])+/)),
          $.escape_sequence,
        )),
        token.immediate('\'\'\''),
      ),
    ),

    // A string in double quotes or in three double quotes. A $ that does
    // not start a substitution is text.
    gstring: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /([^"\\$\n]|\$[^A-Za-z_{"\\\n])+/)),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('"'),
      ),
      seq(
        '"""',
        repeat(choice(
          token.immediate(prec(1, /([^"\\$]|\$[^A-Za-z_{"\\]|"{1,2}[^"])+/)),
          $.escape_sequence,
          $.interpolation,
        )),
        token.immediate('"""'),
      ),
    ),

    // A substitution: $ with a name and the names of its properties, as in
    // $user.name, or ${ with an expression and }.
    interpolation: $ => choice(
      seq(
        token.immediate(prec(1, '$')),
        alias(
          token.immediate(/[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/),
          $.identifier,
        ),
      ),
      seq(token.immediate(prec(1, '${')), optional($.element), '}'),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\[0-7]{1,3}/,
      /\\[^\n]/,
      /\\\n/,
    ))),

    // A slashy string, as in ~/[a-z]+/. A slash in it can have a
    // backslash before it. It cannot start with * or /, which start a
    // comment.
    slashy_string: _ => token(seq(
      '/',
      /[^*/\\\n]|\\./,
      repeat(/[^/\\\n]|\\./),
      '/',
    )),

    // A dollar slashy string, as in $/a/b/$, can span several lines.
    dollar_slashy_string: _ => /\$\/([^/]|\/[^$])*\/\$/,

    // An integer or a floating-point number, in base 10, 16, 8 or 2, with _
    // between two digits and an optional suffix, such as L, G or d.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9][0-9_]*)?[gGlLiIdDfF]?/,
      /0[xX][0-9a-fA-F_]+[gGlLiI]?/,
      /0[bB][01_]+[gGlLiI]?/,
    )),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=',
      '^=', '?=', '==', '===', '!=', '!==', '<=>', '<', '<=', '>', '>=',
      '<<', '>>', '>>>', '+', '-', '*', '%', '**', '++', '--', '!', '~',
      '&', '|', '^', '&&', '||', '?', '?:', '=~', '==~', '..', '..<',
      '<..', '<..<',
    )),

    shebang: _ => /#![^\n]*/,

    // The rule comes after the rules that hold keywords, such as boolean
    // and null, because the token that comes first wins when two tokens
    // match the same text.
    identifier: _ => /[A-Za-z_$À-￿][A-Za-z0-9_$À-￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
