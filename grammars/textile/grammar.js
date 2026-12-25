/**
 * @file A small grammar of Textile
 * @license MIT
 */

// xo writes this grammar from the Textile language documentation on
// textile-lang.com, for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a heading, the marker of another block with
// its text, an item of a list, a row of a table or a line of a paragraph.
// The grammar does not nest the lists, and it does not join the lines of a
// paragraph.
//
// Only a text that is not Textile spans more than one line: a code block bc,
// a block pre or notextile, a comment ###, and the HTML elements pre, code
// and notextile. A block with one period ends at the next blank line. A
// block with two periods ends at the marker of the next block.
//
// The marker of a block is one token with its attributes, as in
// p(note#id){color:red}. and its period. Only the first class of bc(ruby). is
// a node of its own, so that the injection query can give the content to the
// grammar of the language.
//
// The grammar has no extras. A space is a token of its own, so that a marker
// is the start of a line. The inline markup is tokens. They cannot nest or
// span lines. Any other text is hidden.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The attributes of a block: the alignment, a class with an id, a style and a
// language. The padding, as in p((., is not an attribute here, because it
// makes the lexer twice as large.
const ATTRIBUTES =
  '([<>=~^-]|\\([^()\\r\\n]*\\)|\\{[^{}\\r\\n]*\\}|\\[[^\\[\\]\\r\\n]*\\])*';

/**
 * Returns the token of the marker of a block. Its precedence is above the
 * precedence of a line of raw text, so that a marker ends a block with two
 * periods.
 *
 * @param {string} name a pattern of the name of the block
 * @param {string} periods a pattern of the periods
 */
function marker(name, periods = '\\.\\.?') {
  return token(prec(7, new RegExp(`${name}${ATTRIBUTES}${periods}[ \\t]+`)));
}

/**
 * Returns the patterns of a text between two marks c. The first pattern is
 * the markup. The second one is a text such as -a-b, where a letter follows
 * the second mark. Such a text is not markup.
 *
 * @param {string} c the mark, escaped for a class and for a pattern
 */
function marked(c) {
  return {
    markup: new RegExp(`${c}[^ \\t\\r\\n${c}]([^\\r\\n${c}]*[^ \\t\\r\\n${c}])?${c}`),
    text: new RegExp(`${c}[^ \\t\\r\\n${c}]+${c}[A-Za-z0-9][^ \\t\\r\\n|]*`),
  };
}

const STRONG = marked('\\*');
const EMPHASIS = marked('_');
const DELETED = marked('-');
const INSERTED = marked('\\+');

module.exports = grammar({
  name: 'textile',

  extras: _ => [],

  rules: {
    // A line ends at a newline or at the end of the input. A block whose text
    // is not Textile holds the newlines in it.
    document: $ => seq(
      repeat(choice(
        seq($._line, $._newline),
        $.code_block,
        $.preformatted_block,
        $.html_block,
        $.comment,
        $._newline,
      )),
      optional($._line),
    ),

    _line: $ => choice(
      $.heading,
      seq($.block_marker, optional($._inlines)),
      $.list_item,
      $.table_row,
      // Text such as (a). that looks like the attributes of a row.
      seq($._row_attributes, optional($._inlines)),
      $._inlines,
    ),

    // A heading, as in h2(#install). Install.
    heading: $ => seq(
      choice(
        $.h1_marker,
        $.h2_marker,
        $.h3_marker,
        $.h4_marker,
        $.h5_marker,
        $.h6_marker,
      ),
      optional($._inlines),
    ),

    h1_marker: _ => marker('h1'),
    h2_marker: _ => marker('h2'),
    h3_marker: _ => marker('h3'),
    h4_marker: _ => marker('h4'),
    h5_marker: _ => marker('h5'),
    h6_marker: _ => marker('h6'),

    // The marker of a paragraph, a quote, a footnote or a table, or a
    // horizontal rule. A quote can name its source, as in
    // bq.:https://example.com.
    block_marker: _ => choice(
      marker('(p|bq|fn[0-9]+\\^?|dl)'),
      token(prec(7, new RegExp(`bq${ATTRIBUTES}\\.\\.?:[^ \\t\\r\\n]+[ \\t]+`))),
      token(prec(7, new RegExp(`table${ATTRIBUTES}\\.[ \\t]*`))),
    ),

    // A code block, as in bc. or bc(ruby).. with its content.
    code_block: $ => prec.right(choice(
      seq(
        choice(
          alias($._code_marker, $.block_marker),
          $._code_class,
        ),
        optional(alias($._raw_paragraph, $.content)),
      ),
      seq(
        choice(
          alias($._long_code_marker, $.block_marker),
          $._long_code_class,
        ),
        optional(alias($._raw_lines, $.content)),
      ),
    )),

    _code_marker: _ => marker('bc', '\\.'),
    _long_code_marker: _ => marker('bc', '\\.\\.'),

    // The class of a code block names its language, as in bc(ruby). or
    // bc(language-ruby).
    _code_class: $ => seq(
      alias($._class_open, $.block_marker),
      optional($.language),
      choice(
        alias($._class_close, $.block_marker),
        $._class_text,
      ),
    ),
    _long_code_class: $ => seq(
      alias($._class_open, $.block_marker),
      optional($.language),
      alias($._long_class_close, $.block_marker),
    ),

    _class_open: _ => token(prec(8, /bc\((language-|lang-|brush:[ \t]*)?/)),
    _class_close: _ => marker('[^)\\r\\n]*\\)', '\\.'),
    _long_class_close: _ => marker('[^)\\r\\n]*\\)', '\\.\\.'),

    // The rest of a line whose class does not close.
    _class_text: _ => token(prec(6, /[^\r\n]+/)),

    language: _ => token(prec(8, /[A-Za-z0-9_+-]+/)),

    // Preformatted text.
    preformatted_block: $ => prec.right(choice(
      seq(
        alias(marker('pre', '\\.'), $.block_marker),
        optional(alias($._raw_paragraph, $.content)),
      ),
      seq(
        alias(marker('pre', '\\.\\.'), $.block_marker),
        optional(alias($._raw_lines, $.content)),
      ),
    )),

    // A block of HTML, which Textile does not change.
    html_block: $ => prec.right(choice(
      seq(
        alias(marker('notextile', '\\.'), $.block_marker),
        optional(alias($._raw_paragraph, $.content)),
      ),
      seq(
        alias(marker('notextile', '\\.\\.'), $.block_marker),
        optional(alias($._raw_lines, $.content)),
      ),
    )),

    // A comment, as in ###. The text.
    comment: $ => prec.right(choice(
      seq(token(prec(7, /###\.[ \t]+/)), optional($._raw_paragraph)),
      seq(token(prec(7, /###\.\.[ \t]+/)), optional($._raw_lines)),
    )),

    // The lines up to the next blank line. Each token holds the newline after
    // its line.
    _raw_paragraph: $ => prec.right(repeat1($._raw_line)),

    // The lines up to the marker of the next block.
    _raw_lines: $ => prec.right(repeat1(choice($._raw_line, $._blank_line))),

    _raw_line: _ => token(prec(6, /[ \t]*[^ \t\r\n][^\r\n]*(\r?\n)?/)),

    _blank_line: _ => token(prec(6, /[ \t]*\r?\n/)),

    list_item: $ => seq(
      $.list_marker,
      optional($._inlines),
    ),

    // The marker of a list: * and # with an optional start, class or style,
    // and -, ; and : of a definition list.
    list_marker: _ => token(prec(1, choice(
      new RegExp(`[*#]+(_|[0-9]+)?${ATTRIBUTES}[ \\t]+`),
      /[-;:][ \t]+/,
    ))),

    // A row of a table. Attributes can come before the first cell.
    table_row: $ => prec(1, seq(
      optional(alias($._row_attributes, $.block_marker)),
      $.cell_marker,
      optional($._inlines),
    )),

    _row_attributes: _ => token(prec(1,
      /([<>=~^-]|\([^()\r\n]*\)|\{[^{}\r\n]*\}|\[[^\[\]\r\n]*\])+\.[ \t]+/,
    )),

    // The start of a cell, with the marks of a header, a span, an alignment, a
    // class or a style, as in |_. or |\2. or |(note). text.
    cell_marker: _ => choice(
      '|',
      /\|([_<>=~^-]|\\[0-9]+|\/[0-9]+|\([^()|\r\n]*\)|\{[^{}|\r\n]*\}|\[[^\[\]|\r\n]*\])+\.[ \t]/,
    ),

    _inlines: $ => prec.right(repeat1($._inline)),

    _inline: $ => choice(
      $.strong,
      $.emphasis,
      $.citation,
      $.deleted,
      $.inserted,
      $.script,
      $.span,
      $.code,
      $.escaped,
      $.link,
      $.wiki_link,
      $.macro,
      $.image,
      $.footnote_reference,
      $.acronym,
      $.symbol,
      $.definition_mark,
      $.cell_marker,
      $.html_tag,
      alias($._inline_comment, $.comment),
      $.html_element,
      $._text,
      $._space,
    ),

    // Strong and bold text.
    strong: _ => token(choice(
      STRONG.markup,
      /\*\*[^ \t\r\n*]([^*\r\n]|\*[^*\r\n])*\*\*/,
    )),

    // Emphasized and italic text.
    emphasis: _ => token(choice(
      EMPHASIS.markup,
      /__[^ \t\r\n_]([^_\r\n]|_[^_\r\n])*__/,
    )),

    citation: _ => /\?\?[^ \t\r\n?]([^?\r\n]|\?[^?\r\n])*\?\?/,

    deleted: _ => DELETED.markup,

    inserted: _ => INSERTED.markup,

    // Superscript and subscript text.
    script: _ => token(choice(
      /\^[^ \t\r\n^]+\^/,
      /~[^ \t\r\n~]+~/,
    )),

    // A span with attributes, as in %{color:red}text%.
    span: _ => /%[^ \t\r\n%]([^%\r\n]*[^ \t\r\n%])?%/,

    code: _ => /@[^ \t\r\n@]([^@\r\n]*[^ \t\r\n@])?@/,

    // Text between == and ==, which Textile does not change.
    escaped: _ => /==([^=\r\n]|=[^=\r\n])+==/,

    // A link, as in "Textile":https://textile-lang.com, "$":url and the
    // definition of a link, [textile]https://textile-lang.com.
    link: $ => choice(
      seq(alias($._quoted, $.link_text), $.url),
      seq(alias($._bracketed, $.link_text), alias($._alias_url, $.url)),
    ),

    _quoted: _ => /"[^"\r\n]+":/,

    _bracketed: _ => /\[[A-Za-z][^\[\]\r\n]*\]/,

    // A period or a comma at the end of a URL is text.
    url: _ => token.immediate(
      /[A-Za-z0-9\/#.?]([^ \t\r\n"|<>\[\]]*[^ \t\r\n"|<>\[\].,;:!?)*_])?/,
    ),

    _alias_url: _ => token.immediate(
      /(https?:\/\/|mailto:|\/)[^ \t\r\n]+/,
    ),

    // A link to a page of the wiki and a macro, as Redmine has them.
    wiki_link: _ => /!?\[\[[^\[\]\r\n]+\]\]/,

    macro: _ => /!?\{\{[^{}\r\n]+\}\}/,

    // An image, as in !logo.png(Logo)! or !>logo.png!:https://example.com.
    image: $ => prec.right(seq(
      $.image_source,
      optional(alias($._image_link, $.url)),
    )),

    image_source: _ =>
      /![<>=]?(\([^()\r\n]*\)|\{[^{}\r\n]*\})?[^ \t\r\n!()\[{]+(\([^()\r\n]*\))?!/,

    _image_link: _ => token.immediate(
      /:([^ \t\r\n"|<>\[\]]*[^ \t\r\n"|<>\[\].,;:!?)])/,
    ),

    footnote_reference: _ => /\[[0-9]+!?\]/,

    // An acronym with its meaning, as in CSS(Cascading Style Sheets).
    acronym: _ => /[A-Z][A-Z0-9][A-Z0-9]*\([^()\r\n]+\)/,

    // A symbol, as in (c), (tm) or &amp;.
    symbol: _ => token(choice(
      /\(([cC]|[rR]|[tT][mM])\)/,
      /&(#[0-9]+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/,
    )),

    // The mark between a term and its definition, as in - term := text.
    definition_mark: _ => /:=|=:/,

    html_tag: _ => /<\/?[A-Za-z][^<>\r\n]*>/,

    _inline_comment: _ => /<!--([^-]|-[^-]|--+[^->])*--+>/,

    // The HTML elements whose content is not Textile. A code element can name
    // its language, as in <pre><code class="ruby">.
    html_element: $ => prec.right(choice(
      seq(
        alias($._pre_open, $.element_tag),
        optional(alias($._pre_text, $.content)),
        optional(alias($._pre_close, $.element_tag)),
      ),
      seq(
        alias($._pre_open, $.element_tag),
        choice(
          alias($._pre_code_open, $.element_tag),
          seq(
            alias($._pre_code_class, $.element_tag),
            $._class_value,
          ),
        ),
        $._code_body,
        optional(alias($._pre_close, $.element_tag)),
      ),
      seq(
        choice(
          alias($._code_open, $.element_tag),
          seq(
            alias($._code_class_open, $.element_tag),
            $._class_value,
          ),
        ),
        $._code_body,
      ),
      seq(
        alias($._notextile_open, $.element_tag),
        optional(alias($._notextile_text, $.content)),
        optional(alias($._notextile_close, $.element_tag)),
      ),
    )),

    _class_value: $ => seq(
      optional($.language),
      alias($._tag_rest, $.element_tag),
    ),

    _code_body: $ => prec.right(choice(
      alias($._code_close, $.element_tag),
      seq(
        alias($._code_text, $.content),
        optional(alias($._code_close, $.element_tag)),
      ),
    )),

    _pre_open: _ => token(prec(2, /<pre([ \t][^<>\r\n]*)?>/)),
    _pre_close: _ => token(prec(7, /[ \t\r\n]*<\/pre>/)),

    _code_open: _ => token(prec(2, /<code([ \t][^<>\r\n]*)?>/)),
    _code_class_open: _ => token(prec(3,
      /<code[ \t]+class=["'](language-|lang-)?/,
    )),
    _code_close: _ => token(prec(7, '</code>')),

    // White space can come between the two tags.
    _pre_code_open: _ => token(prec(7,
      /[ \t\r\n]*<code([ \t][^<>\r\n]*)?>/,
    )),
    _pre_code_class: _ => token(prec(8,
      /[ \t\r\n]*<code[ \t]+class=["'](language-|lang-)?/,
    )),

    _tag_rest: _ => /[^<>\r\n]*>/,

    _notextile_open: _ => token(prec(2, '<notextile>')),
    _notextile_close: _ => token(prec(7, '</notextile>')),

    // The contents are three rules, so that each element has its own states,
    // and only its own tag closes it. The < in them is a pattern and not a
    // string, because a string is a node, and an injection leaves out the
    // nodes in the content.
    _pre_text: $ => $._raw_text,
    _code_text: $ => $._raw_text,
    _notextile_text: $ => $._raw_text,

    _raw_text: $ => prec.right(repeat1(choice(
      token(prec(6, /[^<\r\n]+/)),
      token(prec(6, /</)),
      token(prec(6, /\r?\n/)),
    ))),

    // Text: a word, a character that starts no token of its own, or a mark
    // that a letter follows. A mark in a word, as in snake_case, is text. A
    // text in quotes with a colon and no URL after it is text too.
    _text: $ => choice(
      $._word,
      $._quoted,
      $._bracketed,
    ),

    _word: _ => token(choice(
      /[^ \t\r\n*_+\-^~%@="\[!|<&(?:{#;]+([*_+\-^~%@=!?:#]+[^ \t\r\n*_+\-^~%@="\[!|<&(?:{#;]+)*/,
      /[*_+\-^~%@="\[!<&(?:{#;]/,
      STRONG.text,
      EMPHASIS.text,
      DELETED.text,
      INSERTED.text,
    )),

    _space: _ => /[ \t]+/,

    _newline: _ => /\r?\n/,
  },
});
