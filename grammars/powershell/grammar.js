/**
 * @file A small grammar of PowerShell
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// language specification of PowerShell. It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter (D147).
// It does not read the form of each statement. A script is a list of
// commands, with a newline, ;, |, && or || between two of them. A command
// is a list of items: keywords, names, variables, parameters such as
// -Name, operators such as -eq, literals, types such as [int], members
// and groups. A group in parentheses, braces or brackets, such as a script
// block or a hash table, holds a list of commands too. The highlight query
// finds the name of a command from its place: the first item of a command,
// or a name with a hyphen, such as Get-ChildItem.
//
// The keywords match in any case, as PowerShell does. Each keyword is a
// node keyword, which holds an anonymous node with the name of the keyword
// in lower case, such as "function". A keyword and a name that match the
// same text are a keyword, because the rule keyword comes first. The same
// holds for an operator such as -eq and a parameter.
//
// A string in double quotes and a here-string in @" and "@ hold the
// variables, the subexpressions such as $(...) and the escapes such as `n
// that they expand. A here-string ends at "@, also when "@ is not at the
// start of a line. A string in single quotes and a here-string in @' and '@
// are one token.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'begin', 'break', 'catch', 'class', 'clean', 'configuration', 'continue',
  'data', 'define', 'do', 'dynamicparam', 'else', 'elseif', 'end', 'enum',
  'exit', 'filter', 'finally', 'for', 'foreach', 'from', 'function',
  'hidden', 'if', 'in', 'inlinescript', 'parallel', 'param', 'process',
  'return', 'sequence', 'static', 'switch', 'throw', 'trap', 'try', 'until',
  'using', 'var', 'while', 'workflow',
];

/**
 * Returns a regular expression that matches word in any case.
 *
 * @param {string} word
 */
function anyCase(word) {
  let pattern = '';
  for (const c of word) {
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    pattern += lower === upper ? c : `[${lower}${upper}]`;
  }
  return pattern;
}

// The operators with a name, such as -eq, -match and -join. The comparison
// operators can start with c or i.
const COMPARISON = [
  'eq', 'ne', 'gt', 'ge', 'lt', 'le', 'like', 'notlike', 'match', 'notmatch',
  'replace', 'contains', 'notcontains', 'in', 'notin', 'split',
];
const NAMED = [
  'is', 'isnot', 'as', 'and', 'or', 'xor', 'not', 'band', 'bor', 'bxor',
  'bnot', 'shl', 'shr', 'join', 'f',
];

// A variable: $name, $scope:name, ${any name}, $$, $? or $^.
const VARIABLE = /\$([A-Za-z_][A-Za-z0-9_]*:)?[A-Za-z0-9_]+|\$\{[^}\n]*\}|\$[$?^]/;

module.exports = grammar({
  name: 'powershell',

  extras: $ => [
    /[ \t\r\f]/,
    /`\r?\n/,
    $.comment,
  ],

  rules: {
    // A code block of Markdown often holds a part of a script, so a
    // closing parenthesis, bracket or brace with no opening one is not an
    // error at the top of the script.
    program: $ => seq(
      optional($._commands),
      repeat(seq(choice(')', ']', '}'), optional($._commands))),
    ),

    // A list of commands and of separators.
    _commands: $ => choice(
      seq(repeat1($._separated), optional($.command)),
      $.command,
    ),

    _separated: $ => choice(
      $._separator,
      seq($.command, $._separator),
    ),

    _separator: _ => choice('\n', ';', '|', '&&', '||'),

    command: $ => prec.right(repeat1($._item)),

    _item: $ => choice(
      $.keyword,
      $.operator,
      $.parameter,
      $.identifier,
      $.variable,
      $.splat,
      $.number,
      $.string,
      $.verbatim_string,
      $.here_string,
      $.verbatim_here_string,
      $.type,
      $.member,
      $.call,
      $.path,
      $.escape_sequence,
      $.parenthesized,
      $.subexpression,
      $.array_expression,
      $.hash_table,
      $.script_block,
      $.index,
      ',',
    ),

    keyword: _ => choice(...KEYWORDS.map(w => alias(new RegExp(anyCase(w)), w))),

    // An operator with a name, such as -eq or -cmatch, or an operator of
    // symbols. A redirection, such as > or 2>&1, is an operator too.
    operator: _ => token(choice(
      new RegExp(`-([cCiI])?(${COMPARISON.map(anyCase).join('|')})`),
      new RegExp(`-(${NAMED.map(anyCase).join('|')})`),
      '=', '+=', '-=', '*=', '/=', '%=', '??=', '+', '-', '*', '/', '%', '!',
      '..', '??', '&', '++', '--',
      /[0-9*]?>>?(&[0-9])?/, '<',
    )),

    // A parameter of a command, such as -Name or -Path:.
    parameter: _ => /-[A-Za-z_?][A-Za-z0-9_]*:?/,

    // A name, such as a command Get-ChildItem, a property or an argument
    // with no quotes, such as out.log.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*([-.][A-Za-z0-9_]+)*/,

    variable: _ => VARIABLE,

    // A variable whose value is the arguments of a command, such as @args.
    splat: _ => /@[A-Za-z_][A-Za-z0-9_]*/,

    // A number in base 10 or 16, with a type suffix such as l or d and a
    // multiplier such as kb.
    number: _ => token(seq(
      choice(
        /0[xX][0-9a-fA-F]+/,
        /0[bB][01]+/,
        /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
        /\.[0-9]+([eE][+-]?[0-9]+)?/,
      ),
      optional(/[lLdDnN]|[uU][lLyYsS]?|[yYsS]/),
      optional(/[kKmMgGtTpP][bB]/),
    )),

    // A string in double quotes. "" and `" are a quote in it.
    string: $ => seq(
      '"',
      repeat(choice(
        alias(/([^"$`]|""|\$[^A-Za-z0-9_{($?^"`])+/, $.string_content),
        alias(token(prec(-1, '$')), $.string_content),
        $._expansion,
      )),
      '"',
    ),

    _expansion: $ => choice(
      $.escape_sequence,
      $.variable,
      $.subexpression,
    ),

    escape_sequence: _ => /`[^\r\n]/,

    verbatim_string: _ => /'([^']|'')*'/,

    // A here-string in @" and "@.
    here_string: $ => seq(
      '@"',
      repeat(choice(
        alias(/([^"$`]|"[^@"$`]|\$[^A-Za-z0-9_{($?^"`])+/, $.string_content),
        alias(token(prec(-1, /["$]/)), $.string_content),
        $._expansion,
      )),
      '"@',
    ),

    // A here-string in @' and '@. It ends at a line that starts with '@.
    verbatim_here_string: _ => /@'[^\n]*\n(([^'\n][^\n]*|'[^@\n][^\n]*|')?\n)*'@/,

    // A type, such as [int], [string[]] or [System.Collections.Generic.List[string]].
    type: _ => /\[[A-Za-z_][A-Za-z0-9_.`]*(\[[^\[\]\n]*\])?\]/,

    // A member after ., :: or ?., as in $x.Name, $x.Trim() and
    // [Math]::Max(1, 2).
    member: $ => prec.right(seq(
      choice('.', '::', '?.'),
      optional(choice($.identifier, $.call, $.variable, $.string, $.verbatim_string)),
    )),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      optional($._commands),
      ')',
    ),

    // A path with no quotes, such as .\build.ps1, ..\src, ~/bin or
    // C:\Windows.
    path: _ => /(\.\.?[\\/]|~[\\/]?|[A-Za-z]:[\\/]|[\\/][A-Za-z_.])[^\s(){}\[\];,|&"'`$]*/,

    parenthesized: $ => seq('(', optional($._commands), ')'),

    subexpression: $ => seq('$(', optional($._commands), ')'),

    array_expression: $ => seq('@(', optional($._commands), ')'),

    hash_table: $ => seq('@{', optional($._commands), '}'),

    script_block: $ => seq('{', optional($._commands), '}'),

    index: $ => seq('[', optional($._commands), ']'),

    // A comment to the end of the line, or a comment in <# and #>.
    comment: _ => token(choice(
      /#[^\n]*/,
      /<#([^#]|#+[^#>])*#+>/,
    )),
  },
});
