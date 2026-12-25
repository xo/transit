/**
 * @file A small grammar of a justfile
 * @license MIT
 */

// xo writes this grammar from the manual and the grammar of just, for the
// code blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// justfile is a list of lines and recipes. A line holds a setting, an
// assignment, an alias, an import, a module, a function or attributes. An
// expression is a flat list of items: names, calls, strings, operators and
// groups. A line break ends a line, but not inside a group.
//
// A recipe is the line of its name, its parameters and its dependencies, and
// the lines of its body after it. A line of the body starts with a space or
// a tab. The node recipe_body holds all the lines of the body. The prefix of
// a line, such as @, and each interpolation {{ ... }} are nodes in it, and
// the text of the commands has no node. So the injection query can give the
// body with no prefix and no interpolation to the grammar shell. If the
// first line of the body starts with #!, the node shebang holds that line,
// and the injection query finds the language of the script in it.
//
// The words of just, such as set and import, are usual names too, because a
// recipe can have such a name. Such a word is a keyword when the text after
// it fits the keyword.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The words that start a line and that can also be the name of a recipe, a
// variable or a parameter.
const WORDS = [
  'alias', 'eager', 'export', 'glob', 'import', 'lazy', 'mod', 'set',
  'unexport',
];

/**
 * Returns the content of a group. A line break is white space in it. The sign
 * * gives each part of a list as an argument.
 *
 * @param {GrammarSymbols<string>} $
 */
function group($) {
  return repeat(choice($._item, '*', ',', $._newline));
}

/**
 * Returns a string between quotes q. A backslash starts an escape sequence
 * only in double quotes. The prefix x expands the string as the shell does,
 * and the prefix f gives it interpolations.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} q
 * @param {boolean} format
 */
function quoted($, q, format) {
  const parts = [];
  let no = q[0];
  if (q[0] === '"') {
    no += '\\\\';
    parts.push($.escape_sequence, token.immediate(/\\/));
  }
  if (format) {
    no += '{';
    parts.push(
      $.interpolation,
      alias($._brace_escape, $.escape_sequence),
      token.immediate(prec(1, '{')),
    );
  }
  if (q.length === 3) {
    parts.push(token.immediate(new RegExp(q[0])));
  }
  return seq(
    format ? `f${q}` : token(seq(optional('x'), q)),
    repeat(choice(token.immediate(prec(1, new RegExp(`[^${no}]+`))), ...parts)),
    token.immediate(q),
  );
}

module.exports = grammar({
  name: 'just',

  extras: $ => [
    /[ \t\r\f]/,
    /\\\r?\n/,
    $.comment,
  ],

  word: $ => $.identifier,

  // A word such as set is a keyword or the name of a recipe. The parser
  // tries both, and the rest of the line decides.
  conflicts: $ => [
    [$._export, $._word],
    [$._set, $._word],
    [$._alias, $._word],
    [$._import, $._word],
    [$._mod, $._word],
    [$._unexport, $._word],
  ],

  rules: {
    // A line ends at a line break or at the end of the input.
    source_file: $ => seq(
      repeat(choice($._newline, seq($._line, $._newline), $.recipe)),
      optional(choice($._line, alias($._recipe_head, $.recipe))),
    ),

    _newline: _ => /\n/,

    _line: $ => choice(
      $.assignment,
      $.function_definition,
      $.setting,
      $.alias,
      $.import,
      $.module,
      $.unexport,
      $.attributes,
    ),

    // name := value, with a keyword such as export before it or not.
    assignment: $ => seq(
      repeat(alias($._export, $.keyword)),
      field('name', $._name),
      ':=',
      repeat($._item),
    ),

    // name(a, b) := value.
    function_definition: $ => seq(
      field('name', $._name),
      token.immediate('('),
      repeat(choice(alias($._name, $.parameter), ',', $._newline)),
      ')',
      ':=',
      repeat($._item),
    ),

    // set name, or set name := value.
    setting: $ => seq(
      alias($._set, $.keyword),
      field('name', $._name),
      optional(seq(':=', repeat($._item))),
    ),

    alias: $ => seq(
      alias($._alias, $.keyword),
      field('name', $._name),
      ':=',
      $.dependency,
    ),

    // import 'path', import? 'path' for a file that can be missing, or import
    // glob 'path'.
    import: $ => seq(
      alias($._import, $.keyword),
      optional('?'),
      optional(alias($._glob, $.keyword)),
      field('path', $.string),
    ),

    // mod name, mod? name, or mod name 'path'.
    module: $ => seq(
      alias($._mod, $.keyword),
      optional('?'),
      field('name', $._name),
      optional(choice('::', field('path', $.string))),
    ),

    unexport: $ => seq(
      alias($._unexport, $.keyword),
      field('name', $._name),
    ),

    // The attributes of a recipe, as in [private] or [group: 'x', unix].
    attributes: $ => seq(
      '[',
      repeat(choice($.attribute, ',', $._newline)),
      ']',
    ),

    attribute: $ => seq(
      field('name', $._name),
      optional(choice(
        seq(':', $._item),
        seq('(', repeat(choice($._item, '=', ',', $._newline)), ')'),
      )),
    ),

    // A recipe: the line of its name and the lines of its body.
    recipe: $ => prec.right(seq(
      $._recipe_head,
      $._newline,
      repeat($._newline),
      optional($.recipe_body),
    )),

    _recipe_head: $ => seq(
      optional('@'),
      field('name', $._name),
      repeat($.parameter),
      ':',
      repeat(choice($.dependency, $.dependency_call, '&&')),
    ),

    // A parameter, as in name, *name, $name or name='default'.
    parameter: $ => seq(
      optional(choice('*', '+')),
      optional('$'),
      field('name', $._name),
      optional(seq('=', field('default', choice(
        $.identifier,
        $.call,
        $.string,
        $.boolean,
        $.backtick,
        $.list,
        $.array,
      )))),
    ),

    // A name of a recipe, as in build or tools::build.
    dependency: $ => seq($._name, repeat(seq('::', $._name))),

    // A recipe with arguments, as in (build "release" target).
    dependency_call: $ => seq(
      optional('*'),
      '(',
      repeat($._newline),
      $.dependency,
      group($),
      ')',
    ),

    // The body of a recipe. Its text has no node, so that an injection can
    // take the body and leave out its nodes. In a script, each line is text.
    recipe_body: $ => prec.right(choice(
      seq(
        $._indent,
        field('shebang', $.shebang),
        repeat(choice($._newline, seq($._indent, repeat($._body_part)))),
      ),
      seq($._body_line, repeat(choice($._newline, $._body_line))),
    )),

    _body_line: $ => seq(
      $._indent,
      optional($.line_prefix),
      repeat($._body_part),
    ),

    _indent: _ => token(prec(2, /[ \t]+/)),

    shebang: _ => token.immediate(prec(3, /#![^\n]*/)),

    line_prefix: _ => token.immediate(prec(2, /[@?-]|@-|-@/)),

    // The text has a precedence above the comment, because the shell reads
    // the comments of a body. A \ at the end of a line goes on to the next
    // line, which has no prefix.
    _body_part: $ => choice(
      token.immediate(prec(1, /[^{\\\n]+/)),
      token.immediate(prec(1, /\\(\r?\n)?/)),
      token.immediate(prec(1, '{')),
      $.interpolation,
      alias($._brace_escape, $.escape_sequence),
    ),

    // {{{{ stands for {{.
    _brace_escape: _ => token.immediate(prec(1, '{{{{')),

    interpolation: $ => seq(
      token.immediate(prec(1, '{{')),
      group($),
      '}}',
    ),

    _item: $ => choice(
      alias($._condition, $.keyword),
      $._name,
      $.call,
      $.string,
      $.boolean,
      $.backtick,
      $.operator,
      $.list,
      $.array,
      $.object,
    ),

    call: $ => seq(
      field('name', $._name),
      token.immediate('('),
      group($),
      ')',
    ),

    list: $ => seq('(', group($), ')'),

    array: $ => seq('[', group($), ']'),

    // A branch of an if, as in { "a" }.
    object: $ => seq('{', group($), '}'),

    // A command between back quotes.
    backtick: $ => choice(
      seq(
        '`',
        optional(alias(token.immediate(prec(1, /[^`]+/)), $.command)),
        token.immediate('`'),
      ),
      seq(
        '```',
        optional(alias(
          token.immediate(prec(1, /([^`]|`[^`]|``[^`])+/)),
          $.command,
        )),
        token.immediate('```'),
      ),
    ),

    string: $ => choice(...['"', '\'', '"""', '\'\'\''].flatMap(q => [
      quoted($, q, false),
      quoted($, q, true),
    ])),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[nrt"\\]/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\\r?\n/,
    ))),

    boolean: _ => choice('true', 'false'),

    operator: _ => token(choice(
      '+', '++', '/', '==', '!=', '=~', '!~', '&&', '||', '!',
    )),

    // The keywords. Each one is a node keyword, which holds an anonymous
    // node with the name of the keyword, such as "set".
    _alias: _ => 'alias',
    _condition: _ => choice('if', 'else'),
    _export: _ => choice('eager', 'export', 'lazy'),
    _glob: _ => 'glob',
    _import: _ => 'import',
    _mod: _ => 'mod',
    _set: _ => 'set',
    _unexport: _ => 'unexport',

    _name: $ => choice($.identifier, alias($._word, $.identifier)),

    _word: _ => choice(...WORDS),

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the same
    // text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_-]*/,

    comment: _ => /#[^\n]*/,
  },
});
