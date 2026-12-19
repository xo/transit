/**
 * @file A small grammar of reStructuredText
 * @license MIT
 */

// xo writes this grammar from the specification of reStructuredText in the
// documentation of Docutils, for the code blocks of Markdown (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a block: a transition, the border of a table,
// an item of a list, a field, a line of a line block, an explicit markup
// block such as a directive or a comment, or a line of a paragraph. A section
// title, a code block and a literal block span more than one line. The
// grammar does not nest the blocks by their indentation, so a line in a
// list item or in a directive is a block of its own.
//
// A section title is a line of text with an underline under it. The
// underline token holds the newline before it and the newline after it. An
// overline reads as a transition.
//
// A code block is the directive code-block, code or sourcecode, its options
// and its content. The content is each line after the options that starts
// with a space or a tab, and each blank line between them. It ends at the
// first line that does not start with a space or a tab. The argument of the
// directive, as in python, names the language of the content. A literal block
// is a paragraph that ends with ::, and the content after it.
//
// The grammar has no extras. A space between two parts of a line is a token
// of its own, so that a block can tell an indented line from the start of a
// line. The inline markup is tokens: strong emphasis, emphasis, inline
// literals, interpreted text and roles, references, inline targets,
// substitution references, footnote references, URLs and escapes. Any other
// text is hidden.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The characters of an underline and of a transition.
const ADORNMENTS = '=-`:.\'"~^_*+#<>';

/**
 * Returns a pattern that matches n or more of one character of ADORNMENTS.
 *
 * @param {number} n
 */
function adornment(n) {
  return [...ADORNMENTS]
    .map(c => c.replace(/[\^.*+\-]/, m => `\\${m}`))
    .map(e => `${e.repeat(n)}${e}*`)
    .join('|');
}

// An enumerator of a list, such as 1, a, iv or #.
const ENUMERATOR = '([0-9]+|#|[A-Za-z]|[ivxlcdm]+|[IVXLCDM]+)';

module.exports = grammar({
  name: 'rst',

  extras: _ => [],

  rules: {
    // A block of one line ends at a newline or at the end of the input. A
    // section title, a code block and a literal block hold the newlines in
    // them.
    document: $ => seq(
      repeat(choice(
        seq($._block, $._newline),
        $.section,
        $.code_block,
        $.literal_block,
        $._newline,
      )),
      optional($._block),
    ),

    _block: $ => choice(
      seq($._space, optional($._body)),
      $._body,
      $.transition,
    ),

    _body: $ => choice(
      $.table_border,
      $.list_item,
      $.field,
      $.line_block,
      $.directive,
      $.substitution_definition,
      $.target,
      $.footnote,
      $.comment,
      $.paragraph,
    ),

    // A line of text with an underline under it.
    section: $ => seq(
      alias($._line, $.title),
      $.underline,
    ),

    underline: _ => token(new RegExp(
      `\\r?\\n(${adornment(2)})[ \\t]*\\r?\\n`,
    )),

    transition: _ => new RegExp(`(${adornment(4)})[ \\t]*`),

    // The border of a grid table or of a simple table.
    table_border: _ => token(choice(
      /\+(-+\+)+[ \t]*/,
      /\+(=+\+)+[ \t]*/,
      /=+([ \t]+=+)+[ \t]*/,
    )),

    list_item: $ => seq(
      choice($.list_marker, $.enumerator),
      optional($._line),
    ),

    list_marker: _ => /[-*+•‣⁃][ \t]+/,

    enumerator: _ => token(choice(
      new RegExp(`${ENUMERATOR}[.)][ \\t]+`),
      new RegExp(`\\(${ENUMERATOR}\\)[ \\t]+`),
    )),

    // A field of a field list or an option of a directive, as in :param x:
    // or :linenos:.
    field: $ => seq(
      $.field_name,
      optional($._space),
      optional($._line),
    ),

    field_name: _ => /:[^:`\s]([^:`\r\n]*[^:`\s])?:/,

    // A line of a line block, which starts with |.
    line_block: $ => seq(
      alias(/\|[ \t]+/, '|'),
      optional($._line),
    ),

    // An explicit markup block starts with .. and a space. The tokens after
    // it have a precedence above the text of a comment, so that a comment
    // is the text that is not a directive, a target, a footnote or a
    // substitution definition.
    _marker: _ => /\.\.[ \t]+/,

    // A directive, as in .. note:: or .. image:: logo.png.
    directive: $ => seq(
      alias($._marker, '..'),
      $.directive_name,
      optional($._space),
      optional($.arguments),
    ),

    // The name of a directive, with the :: after it.
    directive_name: _ => token(prec(1,
      /[A-Za-z0-9]([A-Za-z0-9_+.-]|:[A-Za-z0-9_+.-])*::/,
    )),

    arguments: _ => /[^\s][^\r\n]*/,

    // A substitution definition, as in .. |logo| image:: logo.png.
    substitution_definition: $ => seq(
      alias($._marker, '..'),
      $.substitution_name,
      $._space,
      $.directive_name,
      optional($._space),
      optional($.arguments),
    ),

    substitution_name: _ => token(prec(1, /\|[^|\s]([^|\r\n]*[^|\s])?\|/)),

    // A hyperlink target, as in .. _name: https://example.com.
    target: $ => seq(
      alias($._marker, '..'),
      $.target_name,
      optional($._space),
      optional(alias($._target_url, $.url)),
    ),

    _target_url: _ => /[^\s][^\r\n]*/,

    target_name: _ => token(prec(1, choice(
      /_[^:`\s]([^:`\r\n]*[^:`\s])?:/,
      /_`[^`\r\n]+`:/,
      '__:',
    ))),

    // A footnote or a citation, as in .. [1] text or .. [CIT2002] text.
    footnote: $ => seq(
      alias($._marker, '..'),
      $.footnote_label,
      optional($._space),
      optional($._line),
    ),

    footnote_label: _ => token(prec(1,
      /\[([0-9]+|#[A-Za-z0-9_.-]*|\*|[A-Za-z][A-Za-z0-9_.-]*)\]/,
    )),

    comment: $ => seq(
      alias($._marker, '..'),
      optional($._comment_text),
    ),

    _comment_text: _ => /[^\r\n]+/,

    // A code block: the directive, its options and its content.
    code_block: $ => prec.right(seq(
      optional($._space),
      alias($._marker, '..'),
      alias($._code_directive, $.directive_name),
      optional($._space),
      optional(seq($.language, optional($._space))),
      optional(seq(
        $._newline,
        repeat(seq(alias($._code_option, $.option), $._newline)),
        optional(alias($._content, $.content)),
      )),
    )),

    _code_directive: _ => token(prec(2, choice(
      'code-block::',
      'code::',
      'sourcecode::',
    ))),

    language: _ => /[^\s]+/,

    // An option of a code block, as in :linenos:, on a line of its own.
    _code_option: _ => token(prec(1, /[ \t]+:[^:\s]([^:\r\n]*[^:\s])?:([ \t][^\r\n]*)?/)),

    // A paragraph that ends with ::, and the content after it. The text of
    // the paragraph can be empty, as in a line with only ::.
    literal_block: $ => prec.right(seq(
      optional($._space),
      optional(alias($._line, $.paragraph)),
      alias(/::[ \t]*\r?\n/, '::'),
      optional(alias($._content, $.content)),
    )),

    // The content of a code block or a literal block: the lines that start
    // with a space or a tab, and the blank lines between them.
    _content: $ => prec.right(repeat1(choice($._code_line, $._newline))),

    // A line of content. The rule comes before the rule _space, because the
    // token that comes first wins when two tokens match the same text.
    _code_line: _ => /[ \t]+[^\r\n]*/,

    paragraph: $ => $._line,

    // A line of text. It does not start with a space.
    _line: $ => prec.right(seq(
      $._inline,
      repeat(choice($._inline, $._space)),
    )),

    _inline: $ => choice(
      $.strong,
      $.emphasis,
      $.literal,
      $.role,
      $.interpreted_text,
      $.reference,
      $.inline_target,
      $.substitution_reference,
      $.footnote_reference,
      $.url,
      $.escape,
      $._word,
      $._punctuation,
    ),

    strong: _ => /\*\*[^\s*]([^*\r\n]*[^\s*])?\*\*/,

    emphasis: _ => /\*[^\s*]([^*\r\n]*[^\s*])?\*/,

    literal: _ => /``[^\s`]([^`\r\n]|`[^`\r\n])*``/,

    // The role of interpreted text, as in :ref: in :ref:`intro`.
    role: _ => /:[A-Za-z0-9_.+-]+(:[A-Za-z0-9_.+-]+)*:/,

    interpreted_text: _ => /`[^`\r\n]+`/,

    // A hyperlink reference, as in `Python <https://python.org>`_, name_ or
    // name__.
    reference: _ => token(choice(
      /`[^`\r\n]+`__?/,
      /[A-Za-z0-9]+([-._+][A-Za-z0-9]+)*__?/,
    )),

    inline_target: _ => /_`[^`\r\n]+`/,

    substitution_reference: _ => /\|[^|\s]([^|\r\n]*[^|\s])?\|(__?)?/,

    footnote_reference: _ => /\[([0-9]+|#[A-Za-z0-9_.-]*|\*|[A-Za-z][A-Za-z0-9_.-]*)\]_/,

    url: _ => /(https?|ftp):\/\/[^\s<>`]+|mailto:[^\s<>`]+/,

    escape: _ => /\\[^\r\n]/,

    // A word of text, and a character that starts no token of its own. A _
    // in a word, as in snake_case, is text, and a _ at the end of a word
    // makes the word a reference.
    _word: _ => /[^\s*`|_:\[\\]+(_+[A-Za-z0-9][^\s*`|_:\[\\]*)*/,

    _punctuation: _ => /[*`|_:\[\\]/,

    _space: _ => /[ \t]+/,

    _newline: _ => /\r?\n/,
  },
});
