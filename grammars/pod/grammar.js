/**
 * @file A small grammar of Pod, the documentation format of Perl 5
 * @license MIT
 */

// xo writes this grammar from the documents perlpod and perlpodspec of Perl,
// for the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time. A line is a command such as =head1, a line of a
// verbatim paragraph, which starts with a space, or a line of text. The
// grammar does not nest the lists, and it does not join the lines of a
// paragraph.
//
// Only a text that is not Pod spans more than one line: a verbatim block, a
// block between =begin and =end, a paragraph after =for, and the Perl code
// after =cut. The code ends at the next command. The grammar perl reads all
// of its Pod as one comment, so it does not use this grammar.
//
// A formatting code, such as B<bold> or C<< $a->b >>, can hold other codes
// and can span lines. A code that does not close ends at a blank line.
//
// The grammar has no extras. A space is a token of its own, so that a line
// that starts with a space is verbatim, and a space before >> closes a code.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The formatting codes: the name of the rule, and the letter of the code.
const CODES = [
  ['bold', 'B'],
  ['italic', 'I'],
  ['code', 'C'],
  ['file', 'F'],
  ['index_entry', 'X'],
  ['nonbreaking', 'S'],
  ['zero_width', 'Z'],
];

/**
 * Returns the rule of the formatting code of a letter. The code has a form
 * for each number of angle brackets: one, two or three.
 *
 * @param {string} letter
 */
function formattingCode(letter) {
  return (/** @type {any} */ $) => prec.right(choice(
    seq(
      alias(`${letter}<`, $.code_start),
      repeat($._code_part),
      optional(alias('>', $.code_end)),
    ),
    ...LONG_FORMS.map(form => seq(
      alias(token(form.start(letter)), $.code_start),
      repeat(choice($._code_part, '>')),
      optional(alias(token(form.end), $.code_end)),
    )),
  ));
}

// The forms of a code with two and with three angle brackets. White space
// comes after the first brackets and before the last ones.
const LONG_FORMS = ['<<', '<<<'].map(open => ({
  start: (/** @type {string} */ letter) =>
    new RegExp(`${letter}${open}([ \\t]+|\\r?\\n)`),
  end: new RegExp(
    `([ \\t]+|[ \\t]*\\r?\\n[ \\t]*)${open.replaceAll('<', '>')}`,
  ),
}));

module.exports = grammar({
  name: 'pod',

  extras: _ => [],

  rules: {
    // A line ends at a newline or at the end of the input. The other blocks
    // hold the newlines in them.
    document: $ => seq(
      repeat(choice(
        seq($._line, $._line_end),
        $.verbatim_block,
        $.cut_block,
        $.format_block,
        $.comment_block,
        $._line_end,
      )),
      optional($._line),
    ),

    _line: $ => choice(
      $.heading,
      $.command,
      $._text_line,
    ),

    _text_line: $ => prec.right(repeat1(choice($._inline, '>'))),

    // A heading, as in =head1 NAME.
    heading: $ => seq(
      choice(
        $.h1_marker,
        $.h2_marker,
        $.h3_marker,
        $.h4_marker,
        $.h5_marker,
        $.h6_marker,
      ),
      optional($._text_line),
    ),

    h1_marker: _ => token(prec(3, '=head1')),
    h2_marker: _ => token(prec(3, '=head2')),
    h3_marker: _ => token(prec(3, '=head3')),
    h4_marker: _ => token(prec(3, '=head4')),
    h5_marker: _ => token(prec(3, '=head5')),
    h6_marker: _ => token(prec(3, '=head6')),

    // Another command. The commands =over and =encoding have an argument,
    // =item can have a marker, and the format of =begin and =for is an
    // argument when it starts with a colon, because its content is Pod.
    command: $ => choice(
      seq(
        alias($._item, $.command_name),
        optional($.list_marker),
        optional($._text_line),
      ),
      seq(
        alias($._command_with_argument, $.command_name),
        optional($.argument),
      ),
      seq(
        alias(choice($._begin, $._for), $.command_name),
        optional(alias($._pod_format, $.argument)),
        optional($._text_line),
      ),
      seq(
        $.command_name,
        optional($._text_line),
      ),
    ),

    _item: _ => token(prec(3, /=item[ \t]*/)),

    _command_with_argument: _ => token(prec(3, /=(over|encoding)[ \t]*/)),

    // A command that the other rules do not read, such as =back or =pod.
    command_name: _ => token(prec(2, /=[A-Za-z][A-Za-z0-9_]*/)),

    // The marker of an item. A longer word, as in *args, is text.
    list_marker: _ => /\*|[0-9]+\.?/,

    argument: _ => /[^ \t\r\n][^\r\n]*/,

    // The lines of a verbatim paragraph, and the blank lines between them.
    verbatim_block: $ => prec.right(seq(
      $._verbatim_line,
      repeat(choice($._verbatim_line, $._line_end)),
    )),

    _verbatim_line: _ => token(prec(2, /[ \t]+[^ \t\r\n][^\r\n]*/)),

    // The command =cut, and the Perl code after it.
    cut_block: $ => prec.right(seq(
      alias($._cut, $.command_name),
      optional(seq(
        $._line_end,
        optional(alias($._code, $.content)),
      )),
    )),

    _cut: _ => token(prec(3, /=cut([ \t][^\r\n]*)?/)),

    _code: $ => prec.right(repeat1(choice($._code_line, $._line_end))),

    // A line of code. A line that starts with = and a letter is a command.
    _code_line: _ => token(prec(3,
      /([^=\r\n]|=[^A-Za-z\r\n])[^\r\n]*|=/,
    )),

    // A text in another format: a block, as in =begin html, or a paragraph,
    // as in =for html <br>.
    format_block: $ => prec.right(choice(
      seq(
        alias($._begin, $.command_name),
        alias($._format, $.language),
        optional($._block_body),
      ),
      seq(
        alias($._for, $.command_name),
        alias($._format, $.language),
        optional(alias($._raw_paragraph, $.content)),
      ),
    )),

    // The format comment is a comment.
    comment_block: $ => prec.right(choice(
      seq(
        alias($._begin, $.command_name),
        alias($._comment_format, $.language),
        optional($._block_body),
      ),
      seq(
        alias($._for, $.command_name),
        alias($._comment_format, $.language),
        optional(alias($._raw_paragraph, $.content)),
      ),
    )),

    _begin: _ => token(prec(4, /=begin[ \t]+/)),
    _for: _ => token(prec(4, /=for[ \t]+/)),

    // The rule _comment_format comes first, because the token that comes
    // first wins when two tokens match the same text.
    _comment_format: _ => token(prec(5, 'comment')),
    _format: _ => token(prec(5, /[^: \t\r\n][^ \t\r\n]*/)),
    _pod_format: _ => token(prec(5, /:[^ \t\r\n]*/)),

    // The rest of the line of =begin, and the lines up to =end.
    _block_body: $ => prec.right(choice(
      alias($._raw_line, $.argument),
      seq(
        optional(alias($._raw_line, $.argument)),
        $._line_end,
        optional(alias($._raw_lines, $.content)),
        optional(alias($._end, $.command_name)),
      ),
    )),

    _raw_lines: $ => prec.right(repeat1(choice($._raw_line, $._line_end))),

    // The lines up to the next blank line.
    _raw_paragraph: $ => prec.right(repeat1(choice($._raw_line, $._newline))),

    // The end of a block comes before a line of its content, so that the
    // text =end is always the end.
    _end: _ => token(prec(6, /=end([ \t][^\r\n]*)?/)),
    _raw_line: _ => token(prec(5, /[^\r\n]+/)),

    // A part of a text. The character > is a part of its own, because it
    // closes a code.
    _inline: $ => choice(
      ...CODES.map(([name]) => $[name]),
      $.link,
      $.escape,
      $._word,
      '|',
      $._space,
    ),

    // A code can hold a newline, but not a blank line.
    _code_part: $ => choice($._inline, $._newline),

    ...Object.fromEntries(CODES.map(
      ([name, letter]) => [name, formattingCode(letter)],
    )),

    // A link, as in L<perlpod>, L<the text|Module/section> or
    // L<< the text|https://example.com >>.
    link: $ => prec.right(choice(
      seq(
        alias('L<', $.code_start),
        optional(seq($.link_text, '|')),
        optional($.link_target),
        optional(alias('>', $.code_end)),
      ),
      ...LONG_FORMS.map(form => seq(
        alias(token(form.start('L')), $.code_start),
        optional(seq($.link_text, '|')),
        optional($.link_target),
        optional(alias(token(form.end), $.code_end)),
      )),
    )),

    // The text and the target hold the same parts. The | after the text
    // tells them apart.
    link_text: $ => prec(1, $._link_parts),
    link_target: $ => $._link_parts,

    _link_parts: $ => prec.right(repeat1(choice(
      ...CODES.map(([name]) => $[name]),
      $.escape,
      $._word,
      $._space,
      $._newline,
    ))),

    // An escape, as in E<gt> or E<0x201E>.
    escape: _ => /E<[^<>|\r\n]+>/,

    // Text: a word, a letter that can start a code, or a < that starts no
    // code.
    _word: _ => token(choice(
      /[^ \t\r\n<>|BCEFILSXZ]+/,
      /[BCEFILSXZ<]/,
    )),

    _space: _ => /[ \t]+/,

    _line_end: $ => choice($._newline, $._blank),

    _newline: _ => /\r?\n/,

    // A newline and the blank lines after it.
    _blank: _ => /\r?\n([ \t]*\r?\n)+/,
  },
});
