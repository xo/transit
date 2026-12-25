/**
 * @file A small grammar of the configuration files of Apache httpd
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145), from the
// documentation of Apache httpd 2.4. It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. A file
// is a list of lines. A line is a directive, the start or the end of a
// section, as in <Directory "/var/www"> and </Directory>, or a comment. A
// backslash at the end of a line continues it on the next line. The grammar
// does not match the end of a section with its start, so a part of a file
// has no error. It does not know the names of the directives, but for the
// ones that take a regular expression.
//
// An argument is a string in quotes, a variable such as %{HTTP_HOST},
// ${NAME} or $1, a number such as 80 or 30s, an operator such as == or -f,
// or other text, such as a path or a URL. A variable inside other text, as
// in https://%{HTTP_HOST}/a, makes the text three arguments.
//
// The regular expression of RewriteRule, RewriteCond, RedirectMatch,
// SetEnvIf, <FilesMatch> and similar names is a node regex, and it holds
// its quotes. RewriteRule and RewriteCond can also have flags in brackets.
//
// Where two tokens match the same characters, the lexer takes the longest
// match, and then the token that comes first in the rules. So text comes
// last, and a number such as 80 is a number, but 127.0.0.1:80 is text. The
// names of the directives have no case.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns a pattern that matches one of the words in any case.
 *
 * @param {string[]} words
 */
function anyCase(...words) {
  const word = (/** @type {string} */ text) => text.replace(
    /[a-z]/gi,
    letter => `[${letter.toUpperCase()}${letter.toLowerCase()}]`,
  );
  return new RegExp(words.map(word).join('|'));
}

// The characters of a variable: %{HTTP_HOST}, %{HTTP:Host}, ${NAME}, $name,
// $1 or %1. A variable in braces can hold another one, as in
// ${map:%{HTTP_HOST}}.
const VARIABLE = '[%$]\\{([^{}\\s"]|[%$]\\{[^{}\\s"]*\\})*\\}'
  + '|[%$][0-9]|\\$[A-Za-z_][A-Za-z0-9_]*';

// One character of text. A backslash joins the character after it.
const ESCAPED = '\\\\[^\\r\\n]';

module.exports = grammar({
  name: 'apacheconf',

  extras: _ => [
    /[ \t\f\r]/,
    /\\\r?\n/,
  ],

  rules: {
    config: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _newline: _ => /\n/,

    _line: $ => choice(
      $.comment,
      $.directive,
      $.section_start,
      $.section_end,
    ),

    directive: $ => choice(
      seq(
        field('name', $.directive_name),
        repeat($._argument),
      ),
      seq(
        field('name', alias($._match_name, $.directive_name)),
        optional(seq($.regex, repeat($._argument))),
      ),
      seq(
        field('name', alias($._redirect_name, $.directive_name)),
        optional(alias($._status, $.text)),
        optional(seq($.regex, repeat($._argument))),
      ),
      seq(
        field('name', alias($._setenv_name, $.directive_name)),
        optional(seq(
          alias($._word, $.text),
          optional(seq($.regex, repeat($._argument))),
        )),
      ),
      seq(
        field('name', alias($._rule_name, $.directive_name)),
        optional(seq(
          $._pattern,
          repeat($._rewrite_argument),
          optional($.flags),
        )),
      ),
      seq(
        field('name', alias($._cond_name, $.directive_name)),
        optional(seq(
          $._test,
          optional($._condition),
          optional($.flags),
        )),
      ),
      // A line that does not start with a name, such as ... in a document.
      seq(
        choice($.string, $.variable, alias($._line_text, $.text)),
        repeat($._argument),
      ),
    ),

    // The directives whose first argument is a regular expression.
    _match_name: _ => anyCase(
      'AliasMatch', 'ScriptAliasMatch', 'WSGIScriptAliasMatch',
      'ProxyPassMatch', 'BrowserMatch', 'BrowserMatchNoCase',
    ),

    // A redirect can have a status before the regular expression.
    _redirect_name: _ => anyCase('RedirectMatch'),

    _status: _ => anyCase('permanent', 'temp', 'seeother', 'gone', '[1-5][0-9][0-9]'),

    // The name of a header or a variable comes before the regular
    // expression.
    _setenv_name: _ => anyCase('SetEnvIf', 'SetEnvIfNoCase'),

    _word: _ => /[^\s"']+/,

    _rule_name: _ => anyCase('RewriteRule'),

    _cond_name: _ => anyCase('RewriteCond'),

    // The sections whose argument is a regular expression. The
    // rule comes before directive_name, because section_name has the same
    // pattern, and the token that comes first wins.
    _match_section: _ => anyCase(
      'DirectoryMatch', 'FilesMatch', 'LocationMatch', 'ProxyMatch',
    ),

    // The name of any other directive.
    directive_name: _ => /[A-Za-z][A-Za-z0-9_]*/,

    // The start of a section. A > can also be the operator of a condition,
    // as in <IfVersion > 2.4>.
    section_start: $ => choice(
      seq(
        '<',
        field('name', $.section_name),
        repeat($._section_argument),
        '>',
      ),
      seq(
        '<',
        field('name', $.section_name),
        alias('>', $.operator),
        repeat1($._section_argument),
        '>',
      ),
      seq(
        '<',
        field('name', alias($._match_section, $.section_name)),
        optional(alias($._section_regex, $.regex)),
        '>',
      ),
    ),

    section_end: $ => seq(
      '</',
      field('name', $.section_name),
      '>',
    ),

    section_name: _ => /[A-Za-z][A-Za-z0-9_]*/,

    _argument: $ => choice(
      $.string,
      $.variable,
      $.number,
      $.operator,
      $.text,
    ),

    _section_argument: $ => choice(
      $.string,
      $.variable,
      $.number,
      $.operator,
      $._tilde,
      alias($._section_text, $.text),
    ),

    // A regular expression after ~, as in <Files ~ "\.gif$">.
    _tilde: $ => seq(
      alias('~', $.operator),
      optional(alias($._section_regex, $.regex)),
    ),

    // The pattern of RewriteRule, with a ! before it if it negates.
    _pattern: $ => seq(
      optional(alias('!', $.operator)),
      $.regex,
    ),

    _rewrite_argument: $ => choice(
      $.string,
      $.variable,
      alias($._rewrite_text, $.text),
    ),

    // The first argument of RewriteCond, up to a space, as in
    // %{HTTP_HOST}/$1.
    _test: $ => choice(
      $.string,
      seq(
        choice($.variable, alias($._test_first, $.text)),
        repeat(choice(
          alias($._test_variable, $.variable),
          alias($._test_text, $.text),
        )),
      ),
    ),

    _test_first: _ => new RegExp(`([^\\s%$"\\\\]|${ESCAPED})+|[%$]`),

    _test_variable: _ => token.immediate(prec(2, new RegExp(VARIABLE))),

    _test_text: _ => token.immediate(prec(1, choice(
      new RegExp(`([^\\s%$\\\\]|${ESCAPED})+`),
      /[%$]/,
    ))),

    // The second argument of RewriteCond: a regular expression, a test of a
    // file such as -f, or a comparison such as >100.
    _condition: $ => seq(
      optional(alias('!', $.operator)),
      choice(
        $.regex,
        $._file_test,
        seq(
          alias(choice('=', '<', '>', '<=', '>=', $._compare), $.operator),
          optional($.regex),
        ),
      ),
    ),

    _file_test: $ => alias(
      token(choice('-d', '-f', '-F', '-h', '-H', '-l', '-L', '-s', '-U', '-x')),
      $.operator,
    ),

    // The number comes right after the operator, as in -gt5, so the token
    // has a precedence over a regular expression.
    _compare: _ => token(prec(1, choice(
      '-eq', '-ge', '-gt', '-le', '-lt', '-ne',
    ))),

    // A list of flags, as in [L,R=301,E=NAME:%{HTTP:Host}].
    flags: $ => seq(
      '[',
      repeat(choice(
        $.flag,
        ',',
        $._flag_value,
      )),
      ']',
    ),

    flag: _ => /[A-Za-z]+/,

    _flag_value: $ => seq(
      alias(token.immediate('='), $.operator),
      repeat(choice(
        alias($._test_variable, $.variable),
        alias($._flag_number, $.number),
        alias($._flag_text, $.text),
      )),
    ),

    _flag_number: _ => token.immediate(prec(1, /[0-9]+/)),

    _flag_text: _ => token.immediate(prec(1, choice(
      /[^\s,\]%$]+/,
      /[%$]/,
    ))),

    // A regular expression, in quotes or up to a space.
    regex: _ => token(choice(
      /"([^"\\\n]|\\[^\n]|\\\r?\n)*"/,
      /'([^'\\\n]|\\[^\n])*'/,
      new RegExp(`([^\\s\\\\"'!=<>]|${ESCAPED})([^\\s\\\\]|${ESCAPED})*`),
    )),

    _section_regex: _ => token(choice(
      /"([^"\\\n]|\\[^\n]|\\\r?\n)*"/,
      /'([^'\\\n]|\\[^\n])*'/,
      new RegExp(`([^\\s\\\\"'>]|${ESCAPED})([^\\s\\\\>]|${ESCAPED})*`),
    )),

    // A string in double or single quotes, with escape sequences and
    // variables.
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\$%\n]+/)),
          $.escape_sequence,
          alias($._test_variable, $.variable),
          token.immediate(prec(1, /[$%]/)),
        )),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\$%\n]+/)),
          $.escape_sequence,
          alias($._test_variable, $.variable),
          token.immediate(prec(1, /[$%]/)),
        )),
        token.immediate('\''),
      ),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\[^\r\n]/,
      /\\\r?\n/,
    ))),

    variable: _ => new RegExp(VARIABLE),

    // A number, with the suffix of a time or a size if it has one, such as
    // 30s, 500ms or 10MB.
    number: _ => /-?[0-9]+(\.[0-9]+)?(ms|s|mi|min|h|d|[KkMmGg][Bb]?)?/,

    // An operator of an expression, as in <If %{HTTP_HOST} == 'a'>.
    operator: _ => token(choice(
      '=', '==', '!=', '<', '<=', '>=', '=~', '!~', '!', '&&', '||',
      '-eq', '-ne', '-lt', '-le', '-gt', '-ge', '-in', '-d', '-e', '-f',
      '-s', '-L', '-h', '-F', '-U', '-A', '-n', '-z', '-T', '-R',
    )),

    // Text at the start of a line cannot start with < or #, which start a
    // section and a comment.
    _line_text: _ => token(choice(
      new RegExp(`([^\\s%$"'\\\\<#]|${ESCAPED})([^\\s%$"\\\\]|${ESCAPED})*`),
      /[%$]/,
    )),

    // Text in a section cannot hold >, which ends the section.
    _section_text: _ => token(choice(
      new RegExp(`([^\\s%$"'\\\\>]|${ESCAPED})([^\\s%$"\\\\>]|${ESCAPED})*`),
      /[%$]/,
    )),

    // The text of a RewriteRule cannot start with [, which starts the
    // flags.
    _rewrite_text: _ => token(choice(
      new RegExp(`([^\\s%$"'\\\\\\[]|${ESCAPED})([^\\s%$"\\\\]|${ESCAPED})*`),
      /[%$]/,
    )),

    text: _ => token(choice(
      new RegExp(`([^\\s%$"'\\\\]|${ESCAPED})([^\\s%$"\\\\]|${ESCAPED})*`),
      /[%$]/,
    )),

    // A comment is a line that starts with #. A backslash at its end
    // continues it on the next line.
    comment: _ => /#([^\\\n]|\\\r?\n|\\[^\r\n]|\\\r)*/,
  },
});
