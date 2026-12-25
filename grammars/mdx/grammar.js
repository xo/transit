/**
 * @file A small grammar of MDX
 * @license MIT
 */

// xo writes this grammar from the documentation of MDX 3, for the code blocks
// of Markdown (D145). It copies no grammar of another project. It has the
// shape of the grammar markdown, but it does not depend on it.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a block: a heading, a thematic break, an item
// of a list, a line of a block quote, a link reference definition, the
// delimiter row of a table or a line of a paragraph. Only a fenced code block,
// a setext heading and the forms of MDX span more than one line. The grammar
// does not nest the blocks by their indentation.
//
// MDX adds these forms to Markdown:
//
//   - A node esm holds an import or an export. It starts at the start of a
//     line and ends at the first blank line that is not in braces.
//   - A node expression is JavaScript in braces, as in {props.name}.
//   - A node comment is a comment in braces, as in {/* a note */}.
//   - A node jsx_tag is a start tag, an end tag or a tag with no content, as
//     in <Chart year={2024} />. The grammar does not match a start tag with
//     its end tag.
//   - A node front_matter is YAML between two lines --- at the start.
//
// The injection query gives an import, an export and an expression to the
// grammar javascriptlite. A regular expression reads the braces in them, up
// to five levels, so a brace in a string counts too. A { that does not close
// is text.
//
// The inline parts of a line are tokens: code spans, emphasis, strong
// emphasis, strikethrough, links, images, autolinks, HTML comments, entities
// and backslash escapes. An emphasis cannot hold another
// emphasis or span lines. Any other text is hidden.
//
// A fenced code block of backticks has a form for a fence of three, of four,
// and of five or more backticks, and a fenced code block of tildes has a form
// for a fence of three, and of four or more tildes. Each form ends at a fence
// of the same character that is at least as long. So a fence of four
// backticks can hold a fence of three backticks. A fence that is longer than
// five backticks or four tildes ends at a fence of five backticks or four
// tildes.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The forms of a fenced code block: the name of the form, the character of
// the fence, the length of the opening fence, and whether the opening fence
// can be longer.
const FENCES = [
  ['backtick3', '`', 3, false],
  ['backtick4', '`', 4, false],
  ['backtick5', '`', 5, true],
  ['tilde3', '~', 3, false],
  ['tilde4', '~', 4, true],
];

// The pattern of a link label, which can hold one level of brackets, as in
// the image of a badge: [![build](badge.svg)].
const LABEL = String.raw`\[([^\[\]\\\r\n]|\\.|\[([^\[\]\\\r\n]|\\.)*\])*\]`;

// A cell of the delimiter row of a table, such as :---:.
const CELL = String.raw`[ \t]*:?-+:?[ \t]*`;

// A group in braces that holds up to four levels of braces.
const BRACES = [0, 1, 2, 3].reduce(
  inner => `\\{([^{}]|${inner})*\\}`,
  '\\{[^{}]*\\}',
);

// The first character of a name of JSX, and any other character of it.
const JSX_NAME = /[A-Za-z_$][A-Za-z0-9_$-]*/.source;

// A line of front matter that is not ---.
const YAML_LINE = '([^-\\r\\n][^\\r\\n]*|-|-[^-\\r\\n][^\\r\\n]*|--|--[^-\\r\\n][^\\r\\n]*)?';

/**
 * Returns a token of an emphasis between the delimiter d, which holds no
 * character of d and has no space next to a delimiter.
 *
 * @param {string} d the delimiter
 * @param {string} c the character of the delimiter, escaped for a class
 */
function delimited(d, c) {
  return new RegExp(`${d}[^\\s${c}]([^\\r\\n${c}]*[^\\s${c}])?${d}`);
}

/**
 * Returns the rules of the fenced code block of a form of FENCES.
 *
 * @param {string} name
 * @param {string} c the character of the fence
 * @param {number} n the length of the fence
 * @param {boolean} longer whether the opening fence can be longer than n
 */
function fence(name, c, n, longer) {
  // The upstream tool reads {3,} as exactly three, so a pattern is n
  // characters and then any number of them.
  const open = new RegExp(`${c}{${n}}${longer ? `${c}*` : ''}`);
  const close = new RegExp(`${c}{${n}}${c}*[ \\t]*`);
  return {
    [`_${name}_block`]: $ => prec.right(seq(
      alias(token(prec(1, open)), $.fence_delimiter),
      optional($.info_string),
      $._newline,
      optional(alias($[`_${name}_content`], $.code_fence_content)),
      optional(alias(token(prec(5, close)), $.fence_delimiter)),
    )),
    [`_${name}_content`]: $ => prec.right(repeat1(
      choice($._code_line, $._newline),
    )),
  };
}

module.exports = grammar({
  name: 'mdx',

  extras: _ => [
    /[ \t﻿]/,
  ],

  rules: {
    // A block of one line ends at a newline or at the end of the input. A
    // setext heading holds the newline after it, and a fenced code block
    // that does not close runs to the end of the input.
    source_file: $ => seq(
      optional($.front_matter),
      repeat(choice(
        seq($.esm, $._newline),
        seq($._quoted_block, $._newline),
        $.setext_heading,
        $.fenced_code_block,
        $._newline,
      )),
      optional(choice($._quoted_block, $.esm)),
    ),

    // YAML between two lines --- at the start of the text. Blank lines can
    // come before it.
    front_matter: _ => token(prec(4, new RegExp(
      `(\\r?\\n)*---[ \\t]*\\r?\\n(${YAML_LINE}\\r?\\n)*---[ \\t]*\\r?\\n`,
    ))),

    // An import or an export. It goes on up to a blank line, and a blank
    // line in braces does not end it.
    esm: _ => token(prec(3, new RegExp(
      `(import|export)[ \\t{*"']([^\\r\\n]|\\r?\\n[^\\r\\n]|${BRACES})*`,
    ))),

    // A block that can follow > in a block quote.
    _quoted_block: $ => choice(
      $.atx_heading,
      $.thematic_break,
      $.list_item,
      $.block_quote,
      $.link_reference_definition,
      $.table_delimiter_row,
      $.paragraph,
    ),

    atx_heading: $ => seq(
      choice(
        $.atx_h1_marker,
        $.atx_h2_marker,
        $.atx_h3_marker,
        $.atx_h4_marker,
        $.atx_h5_marker,
        $.atx_h6_marker,
      ),
      repeat($._inline),
    ),

    atx_h1_marker: _ => token(prec(1, /#[ \t]/)),
    atx_h2_marker: _ => token(prec(1, /##[ \t]/)),
    atx_h3_marker: _ => token(prec(1, /###[ \t]/)),
    atx_h4_marker: _ => token(prec(1, /####[ \t]/)),
    atx_h5_marker: _ => token(prec(1, /#####[ \t]/)),
    atx_h6_marker: _ => token(prec(1, /######[ \t]/)),

    // A line of text with a line of = or - under it. The underline token
    // holds the newline before it and the newline after it.
    setext_heading: $ => seq(
      alias($._line, $.heading_content),
      choice($.setext_h1_underline, $.setext_h2_underline),
    ),

    setext_h1_underline: _ => token(prec(1, /\r?\n[ \t]*=+[ \t]*\r?\n/)),
    setext_h2_underline: _ => token(prec(1, /\r?\n[ \t]*-+[ \t]*\r?\n/)),

    // The upstream tool reads {3,} as exactly three, so each pattern is
    // three items and then any number of them.
    thematic_break: _ => token(prec(1, choice(
      /(\*[ \t]*){3}(\*[ \t]*)*/,
      /(-[ \t]*){3}(-[ \t]*)*/,
      /(_[ \t]*){3}(_[ \t]*)*/,
    ))),

    list_item: $ => prec.right(seq(
      choice($.list_marker, $.ordered_list_marker),
      optional($.task_list_marker),
      repeat($._inline),
    )),

    list_marker: _ => token(prec(1, /[-+*][ \t]/)),

    ordered_list_marker: _ => token(prec(1, /[0-9]{1,9}[.)][ \t]/)),

    task_list_marker: _ => token(prec(2, /\[[ xX]\]/)),

    block_quote: $ => seq(
      token(prec(2, '>')),
      optional($._quoted_block),
    ),

    link_reference_definition: $ => seq(
      alias(token(prec(1, new RegExp(LABEL))), $.link_label),
      token.immediate(prec(2, ':')),
      $.link_destination,
      optional($.link_title),
    ),

    table_delimiter_row: _ => token(prec(2, choice(
      new RegExp(`\\|${CELL}(\\|${CELL})*\\|?`),
      new RegExp(`${CELL}(\\|${CELL})+\\|?`),
      new RegExp(`${CELL}\\|`),
    ))),

    paragraph: $ => $._line,

    _line: $ => prec.right(repeat1($._inline)),

    fenced_code_block: $ => choice(
      ...FENCES.map(([name]) => $[`_${name}_block`]),
    ),

    ...Object.assign({}, ...FENCES.map(([name, c, n, longer]) =>
      fence(String(name), String(c), Number(n), Boolean(longer)))),

    // The info string after an opening fence. Its first word, up to a
    // space, a comma or a brace, names the language, as in rust,ignore.
    info_string: $ => choice(
      seq($.language, optional(/[^\r\n]+/)),
      /[,{}][^\r\n]*/,
    ),

    language: _ => /[^\s`,{}]+/,

    // A line of a code block. Its precedence is the highest, so that the
    // text of the line is never a token of Markdown. A closing fence comes
    // first in the grammar, so it wins over a line with the same text.
    _code_line: _ => token(prec(5, /[^\r\n]+/)),

    _inline: $ => choice(
      $.code_span,
      $.emphasis,
      $.strong_emphasis,
      $.strikethrough,
      $.link,
      $.image,
      $.autolink,
      $.comment,
      $.expression,
      $.jsx_tag,
      $.entity_reference,
      $.backslash_escape,
      '|',
      // A < that does not start a tag.
      prec(-1, '<'),
      $._text,
      $._punctuation,
    ),

    code_span: _ => token(prec(1, choice(
      /`[^`\r\n]+`/,
      /``([^`\r\n]|`[^`\r\n])+``/,
    ))),

    // The tokens of emphasis come before _text, because the token that
    // comes first wins when two tokens match the same text, as in _a_.
    strong_emphasis: _ => token(prec(1, choice(
      delimited(String.raw`\*\*\*`, String.raw`*`),
      delimited(String.raw`\*\*`, String.raw`*`),
      delimited('___', '_'),
      delimited('__', '_'),
    ))),

    emphasis: _ => token(prec(1, choice(
      delimited(String.raw`\*`, String.raw`*`),
      delimited('_', '_'),
    ))),

    strikethrough: _ => token(prec(1, delimited('~~', '~'))),

    // A link: the text, then a destination in parentheses or a label.
    link: $ => seq(
      alias(token(prec(1, new RegExp(LABEL))), $.link_text),
      optional($._link_target),
    ),

    image: $ => seq(
      alias(token(prec(1, new RegExp('!' + LABEL))), $.image_description),
      optional($._link_target),
    ),

    _link_target: $ => choice(
      seq(
        token.immediate(prec(2, '(')),
        optional($.link_destination),
        optional($.link_title),
        ')',
      ),
      alias(token.immediate(prec(2, new RegExp(LABEL))), $.link_label),
    ),

    link_destination: _ => token(choice(
      /<[^<>\r\n]*>/,
      /[^\s()<]([^\s()]|\([^\s()]*\))*/,
    )),

    link_title: _ => token(choice(
      /"([^"\\]|\\.)*"/,
      /'([^'\\]|\\.)*'/,
      /\(([^()\\]|\\.)*\)/,
    )),

    // An autolink in angle brackets, or a URL of the extension of GitHub.
    autolink: _ => token(prec(1, choice(
      /<[A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*>/,
      /<[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+>/,
      /https?:\/\/[^\s<>()]+/,
    ))),

    // A comment of JavaScript in braces. An HTML comment is a comment too,
    // because MDX 1 reads it.
    comment: _ => token(prec(2, choice(
      /\{\s*\/\*([^*]|\*+[^*\/])*\*+\/\s*\}/,
      /<!--([^-]|-[^-]|--[^>])*-->/,
    ))),

    // A comment between the attributes of a tag.
    _line_comment: _ => token(prec(1, /\/\/[^\r\n]*/)),

    // JavaScript in braces, which can span lines.
    expression: _ => token(prec(1, new RegExp(BRACES))),

    // A tag of JSX, such as <Chart year={2024} />, </Chart>, <> or </>. A
    // tag can span lines.
    jsx_tag: $ => choice(
      seq(
        '<',
        $.tag_name,
        repeat(choice(
          $.attribute_name,
          seq('=', choice($.string, $.expression)),
          // The attributes of an object, as in {...props}.
          $.expression,
          $.comment,
          alias($._line_comment, $.comment),
          $._newline,
        )),
        choice('>', '/>'),
      ),
      seq('</', optional($.tag_name), '>'),
      // The start of a fragment.
      seq('<', alias(token.immediate(prec(2, '>')), '>')),
    ),

    // A name can have dots or a colon, as in Tabs.Item or svg:rect.
    tag_name: _ => token.immediate(prec(2,
      new RegExp(`${JSX_NAME}([.:]${JSX_NAME})*`),
    )),

    attribute_name: _ => new RegExp(`${JSX_NAME}(:${JSX_NAME})?`),

    string: _ => token(choice(/"[^"]*"/, /'[^']*'/)),

    entity_reference: _ => token(prec(1,
      /&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[A-Za-z][A-Za-z0-9]{1,31});/,
    )),

    backslash_escape: _ => token(prec(1, /\\[!-\/:-@\[-`{-~]/)),

    // A word of text, and a character that starts no token of its own.
    // A _ in a word, as in snake_case, is text, and a _ at the start or the
    // end of a word starts or ends an emphasis.
    _text: _ => token(prec(1, /[^\s`*_\[\]()!<\\&{}~|]+(_+[^\s`*_\[\]()!<\\&{}~|]+)*/)),

    _punctuation: _ => token(prec(1, /[`*_\[\]()!\\&{}~]/)),

    _newline: _ => /\r?\n/,
  },
});
