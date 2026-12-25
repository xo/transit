/**
 * @file A small grammar of Nextflow
 * @license MIT
 */

// xo writes this grammar from the language reference of Nextflow, for the
// code blocks of Markdown (D145). It reads the scripts of DSL2 and the file
// nextflow.config. A script is Groovy with more forms, so the grammar has
// the structure of the grammar groovy, which xo writes too. It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each declaration and statement. A script is
// a list of items: keywords, names, member accesses, calls, literals,
// operators, annotations and groups in parentheses, brackets or braces. A
// group holds its items in nodes element, one for each part between two
// commas. A closure is a group in braces. The highlight query finds the
// parts of a declaration from the order of the items.
//
// A process is a node of its own, with a body process_body, so that the
// injection query finds the scripts in it. The name of a section, such as
// input: or script:, is one token, section, with its colon. The grammar
// does not know the place of a section, so a key of a map such as
// [output: x] is a section too.
//
// The script of a process is a string in three quotes with no operator before
// it. After an operator, as in x = """a""", such a string is a node
// assigned_string. In any other place it is a node multiline_string, and
// the injection query gives each one that a process holds to the grammar
// shell. A string on one line right after script:, shell: or stub: is a
// node section_string. The query does not have to look at the items around
// the string, because such a query takes seconds to compile.
//
// The grammar has a few rules for the text of a script. An
// interpolation, an escape sequence and the quotes are nodes, and the
// injection leaves them out. The backslash of \$ is a node with no $, so that
// the script holds $HOME for \$HOME. Two backslashes at the end of a line
// are one node with the line break, so that the command goes on.
//
// A slash starts a slashy string or it is a division, and the grammar
// tells them apart by the item before it, as the grammar groovy does. After
// an operand, a slash is a division. In any other place, such as after = or
// (, a slash starts a slashy string.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'as', 'assert', 'break', 'case', 'catch', 'class', 'continue',
  'def', 'default', 'do', 'else', 'enum', 'extends', 'final', 'finally',
  'for', 'from', 'if', 'implements', 'import', 'in', 'include',
  'instanceof', 'interface', 'new', 'package', 'private', 'protected',
  'public', 'return', 'static', 'switch', 'synchronized', 'throw', 'throws',
  'trait', 'transient', 'try', 'var', 'volatile', 'while', 'workflow',
];

// The sections of a process and of a workflow.
const SECTIONS = [
  'input', 'output', 'when', 'exec', 'take', 'main', 'emit', 'publish',
  'onComplete', 'onError',
];

// The sections of a process that hold a script.
const SCRIPT_SECTIONS = ['script', 'shell', 'stub'];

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
  name: 'nextflow',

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
      $.process,
      $.section,
      alias($._script_section, $.section),
      $._section_line,
      $._assigned,
      alias($._process_keyword, $.keyword),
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
      $.multiline_string,
      $.dollar_slashy_string,
      $.boolean,
      $.null,
      $.list,
      $.array,
      $.call,
      $.member,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A process, as in process NAME { ... }. In a configuration, it has no
    // name.
    process: $ => prec(1, seq(
      alias($._process_keyword, $.keyword),
      optional(field('name', $.identifier)),
      $.process_body,
    )),

    _process_keyword: _ => 'process',

    process_body: $ => seq('{', elements($), '}'),

    // The name of a section, with its colon.
    section: _ => token(prec(1, new RegExp(`(${SECTIONS.join('|')}):`))),

    _script_section: _ => token(prec(1, new RegExp(`(${SCRIPT_SECTIONS.join('|')}):`))),

    // A string on one line after the name of a section, as in
    // script: "echo $x".
    _section_line: $ => prec(1, seq(
      alias($._script_section, $.section),
      choice(
        alias($.string, $.section_string),
        alias($.gstring, $.section_string),
      ),
    )),

    // An operator and a string in three quotes, which is not a script.
    _assigned: $ => prec(1, seq(
      $.operator,
      alias($.multiline_string, $.assigned_string),
    )),

    _keyword_operand: _ => choice(...KEYWORD_OPERANDS),

    primitive_type: _ => choice(...PRIMITIVE_TYPES),

    // A group in parentheses, such as the arguments of a method.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as a list, a map or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as a closure, a block or the body of a
    // class.
    closure: $ => seq('{', elements($), '}'),

    // An element can start with a key, as in [a: 1] or f(name: 'x'), or with
    // the name of a branch, as in branch { small: it < 5 }.
    element: $ => choice(
      seq($._key, optional($._items)),
      $._items,
    ),

    _key: $ => prec(1, seq(field('key', $.identifier), ':')),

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

    // A string in single quotes. It holds no substitution.
    string: $ => seq(
      '\'',
      repeat(choice(
        token.immediate(prec(1, /[^'\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate('\''),
    ),

    // A string in double quotes. A $ that does not start a substitution is
    // text.
    gstring: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\$\n]+/)),
        $._dollar_text,
        $.escape_sequence,
        $._escaped_dollar,
        $.interpolation,
      )),
      token.immediate('"'),
    ),

    // A string in three single quotes or in three double quotes. In three
    // single quotes, !{ starts a substitution of a shell section.
    multiline_string: $ => choice(
      seq(
        '\'\'\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\!]+/)),
          token.immediate(prec(1, '\'')),
          token.immediate(prec(1, '!')),
          $.escape_sequence,
          $._escaped_dollar_text,
          alias($._shell_interpolation, $.interpolation),
        )),
        token.immediate(prec(1, '\'\'\'')),
      ),
      seq(
        '"""',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$]+/)),
          token.immediate(prec(1, '"')),
          token.immediate(prec(1, /\$\r?\n/)),
          $._dollar_text,
          $.escape_sequence,
          $._escaped_dollar,
          $.interpolation,
        )),
        token.immediate(prec(1, '"""')),
      ),
    ),

    _dollar_text: _ => token.immediate(prec(1, /\$[^A-Za-z_{"\\\n]/)),

    // The two characters \$, which stand for $.
    _escaped_dollar: $ => seq(
      alias(token.immediate(prec(1, '\\')), $.escape_sequence),
      token.immediate(prec(1, '$')),
    ),

    // In three single quotes, a $ is text, so only the backslash has a node.
    _escaped_dollar_text: $ => alias(token.immediate(prec(1, '\\')), $.escape_sequence),

    _shell_interpolation: $ => seq(
      token.immediate(prec(1, '!{')),
      optional($.element),
      '}',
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
      /\\[^$\n]/,
      /\\\r?\n/,
      /\\\\\r?\n/,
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
