/**
 * @file A small grammar of HTTP messages
 * @license MIT
 */

// xo writes this grammar from RFC 9112, for the code blocks of Markdown
// (D145). It also reads the .http files of the REST clients of editors. It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// reads one line at a time. A message is a request line or a status line,
// the lines of the header fields, and a body after a blank line. The body
// runs to the next separator ###, to the next request line, or to the next
// status line. So a code block can hold a request and its response.
//
// A .http file can hold variables, as in @host = example.com, references to
// them, as in {{host}}, and comments that start with # or //. A request line
// with no method, such as https://example.com/, is a GET request.
//
// The body is one node, and the injection query gives it to the grammar of
// its content type. A reference to a variable in the body is a node of its
// own, so the grammar of the content does not see it.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The methods of HTTP and of WebDAV. A request line in a body must start
// with one of them, followed by a space.
const METHODS = [
  'GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'CONNECT', 'OPTIONS', 'TRACE',
  'PATCH', 'PROPFIND', 'PROPPATCH', 'MKCOL', 'COPY', 'MOVE', 'LOCK',
  'UNLOCK', 'REPORT', 'SEARCH', 'QUERY',
];

module.exports = grammar({
  name: 'http',

  extras: _ => [],

  rules: {
    source_file: $ => seq(
      repeat(choice(
        $.message,
        seq(optional($._line), $._newline),
      )),
      optional($._line),
    ),

    // A line between two messages.
    _line: $ => choice(
      $.separator,
      $.comment,
      $.variable_declaration,
    ),

    // A message: a request or a response. The precedence keeps a blank
    // line and the lines after it in the message.
    message: $ => prec.right(seq(
      choice($.request_line, $.status_line),
      $._newline,
      repeat(seq(choice($.header, $.query, $.comment), $._newline)),
      optional(seq($._newline, optional($.body))),
    )),

    // A request line, such as GET /index.html HTTP/1.1. The method can be
    // left out in a .http file.
    request_line: $ => seq(
      optional(seq($.method, $._space)),
      $.target,
      optional(seq($._space, $.version)),
      optional($._space),
    ),

    // A method of the list is a token with a precedence, so that a request
    // line ends a body. Any other word in capitals is a method only at the
    // start of a message.
    method: _ => choice(
      token(prec(2, choice(...METHODS))),
      /[A-Z]+/,
    ),

    // The target of a request, such as /index.html?a=1 or
    // https://{{host}}/api. A lone { cannot start a target, so that a { at
    // the start of a line of a body stays in the body.
    target: $ => seq(
      choice($._target_text, $.variable),
      repeat(choice($._target_text, $.variable, '{')),
    ),

    _target_text: _ => token(prec(-2, /[^\s{]+/)),

    // A line of a .http file that adds to the query of the target, such
    // as   &page=2.
    query: _ => token(prec(1, /[ \t]+[?&][^\r\n]*/)),

    version: _ => token(prec(2, /HTTP\/[0-9.]+/)),

    // A status line, such as HTTP/1.1 404 Not Found. The code and the
    // reason can be left out.
    status_line: $ => seq(
      $.version,
      optional(seq(
        $._space,
        optional($.status_code),
        optional($._space),
        optional($.reason),
      )),
    ),

    status_code: _ => token(prec(1, /[0-9]{3}/)),

    reason: _ => /[^\s][^\r\n]*/,

    // A header field, such as Content-Type: application/json.
    header: $ => seq(
      $.header_name,
      ':',
      optional($._space),
      optional($.header_value),
    ),

    header_name: _ => /[A-Za-z0-9!$%&'*+.^_`|~-][A-Za-z0-9!#$%&'*+.^_`|~-]*/,

    header_value: $ => repeat1(choice(
      /[^\r\n{]+/,
      $.variable,
      '{',
    )),

    // The body of a message. Its text is hidden tokens, so that the body
    // has no child but the references to variables.
    body: $ => prec.right(repeat1(choice(
      $._body_text,
      $.variable,
      $._newline,
      $._brace,
    ))),

    _body_text: _ => /[^\r\n{]+/,

    // A lone { of a body. It is a pattern, not the string {, so that it is a
    // hidden token and the injection keeps it.
    _brace: _ => /\{/,

    // A reference to a variable of a .http file, such as {{host}} or
    // {{$guid}}.
    variable: $ => seq(
      '{{',
      alias(/[^{}\r\n]+/, $.variable_name),
      '}}',
    ),

    // A variable of a .http file, such as @host = example.com.
    variable_declaration: $ => seq(
      '@',
      alias(/[A-Za-z0-9_.-]+/, $.variable_name),
      optional($._space),
      '=',
      optional($._space),
      optional(alias($.header_value, $.value)),
    ),

    // The separator of two requests in a .http file, with an optional
    // name: ### Get the users.
    separator: _ => token(prec(3, /###[^\r\n]*/)),

    // A comment of a .http file. Its precedence is below the text of a body,
    // so that a line of a body that starts with # stays in the body.
    comment: _ => token(prec(-1, /(#|\/\/)[^\r\n]*/)),

    _space: _ => /[ \t]+/,

    _newline: _ => /\r?\n/,
  },
});
