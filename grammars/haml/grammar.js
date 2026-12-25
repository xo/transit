/**
 * @file A small grammar of Haml
 * @license MIT
 */

// xo writes this grammar from the reference of Haml, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// reads a template as a list of lines. A line is an element, Ruby code
// after - or =, a filter, a comment, a doctype, HTML or text. The grammar
// does not nest the lines, so it does not read the indentation of a line.
//
// Only these forms span more than one line: the text below a filter, the
// text below a -# on its own, the attributes of an element, and Ruby code
// whose line ends with a comma. The first line of the text of a filter sets
// its indentation, and the text ends at the first line that is less deep.
// One token reads the text, so the grammar needs no external scanner.
//
// Ruby code is a node ruby, which the injection query gives to the grammar
// rubylite.
//
// The grammar has no extras, because white space has a meaning in Haml.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The widths of an indentation, in spaces, that the text of a block can
// have. A width between two of them counts as the smaller one.
const SPACES = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 20, 24];

// The widths of an indentation in tabs.
const TABS = [1, 2, 3, 4, 5, 6];

/**
 * Returns a token for the text of a block: the lines after the end of the
 * line that starts the block. The first line that is not empty has an
 * indentation, and each line after it has at least that indentation. So the
 * block ends at the first line that is less deep. The token starts with the
 * line break before the first line. The token has one branch for each width
 * of the first line, so it needs no external scanner.
 */
function blockText() {
  const lineBreak = '\\n([ \\t\\r]*\\n)*';
  const branches = [];
  for (const [c, widths] of [[' ', SPACES], ['\\t', TABS]]) {
    for (const [i, width] of widths.entries()) {
      const indent = c.repeat(width);
      const more = i + 1 < widths.length ?
        `${c}?`.repeat(widths[i + 1] - width - 1) :
        `${c}*`;
      branches.push(
        `${indent}${more}[^\\s][^\\n]*(${lineBreak}${indent}[ \\t]*[^\\s][^\\n]*)*`,
      );
    }
  }
  return token(new RegExp(`[ \\t\\r]*${lineBreak}(${branches.join('|')})`));
}

module.exports = grammar({
  name: 'haml',

  extras: _ => [],

  rules: {
    source_file: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      $._space,
      seq(optional($._space), $._content),
    ),

    _content: $ => choice(
      $.doctype,
      $.comment,
      $.html_comment,
      $.element,
      $.code,
      $.output,
      $.filter,
      $.html,
      $.text,
    ),

    _newline: _ => /[ \t]*\r?\n/,

    _space: _ => /[ \t]+/,

    // A doctype, such as !!! or !!! 5.
    doctype: _ => /!!![^\r\n]*/,

    // A comment that is not in the output, such as -# text. If -# has no
    // text after it, the lines below it are the comment.
    comment: $ => seq(
      '-#',
      optional(choice(/[^\r\n]+/, $._block_text)),
    ),

    _block_text: _ => blockText(),

    // A comment of HTML, such as / text or /[if IE]. The lines below it are
    // Haml.
    html_comment: _ => /\/[^\r\n]*/,

    // An element, such as %a.button#go{ href: "/" } text.
    element: $ => seq(
      choice($.tag_name, $.class, $.id),
      repeat(choice(
        $.class,
        $.id,
        $.hash_attributes,
        $.html_attributes,
        $.object_reference,
      )),
      optional($.white_space_modifier),
      optional(choice(
        '/',
        $.output,
        seq($._space, optional($.text)),
      )),
    ),

    // The name of a tag, with its %, as in %p or %svg:rect.
    tag_name: _ => /%[A-Za-z0-9_:-]+/,

    class: _ => /\.[A-Za-z0-9_:@-]+/,

    id: _ => /#[A-Za-z0-9_:-]+/,

    // The < and the > after a tag, which remove white space.
    white_space_modifier: _ => /[<>]+/,

    // Attributes in a hash of Ruby, as in { href: "/", :id => 1 }.
    hash_attributes: $ => seq(
      '{',
      optional(alias($._balanced, $.ruby)),
      '}',
    ),

    // An object that gives the class and the id, as in [@user].
    object_reference: $ => seq(
      '[',
      optional(alias($._balanced, $.ruby)),
      ']',
    ),

    // Attributes in the style of HTML, as in (href="/" title=@title).
    html_attributes: $ => seq(
      '(',
      repeat(choice($.attribute, $._attribute_space)),
      ')',
    ),

    _attribute_space: _ => /\s+/,

    attribute: $ => seq(
      $.attribute_name,
      optional(seq(
        alias(/\s*=\s*/, '='),
        choice($.string, alias($._word, $.ruby)),
      )),
    ),

    attribute_name: _ => /[^\s=(){}"']+/,

    // The value of an attribute with no quotes, such as @title.
    _word: _ => /[^\s(){}"']+/,

    // A string of an attribute, which can hold an interpolation.
    string: $ => choice(
      seq('"', repeat(choice(/([^"\\#]|\\[\s\S])+/, '#', $.interpolation)), '"'),
      seq('\'', repeat(choice(/([^'\\#]|\\[\s\S])+/, '#', $.interpolation)), '\''),
    ),

    // Ruby with a closing bracket for each opening bracket.
    _balanced: $ => repeat1(choice(
      /[^()\[\]{}'"]+/,
      /"([^"\\]|\\[\s\S])*"/,
      /'([^'\\]|\\[\s\S])*'/,
      /['"]/,
      seq('(', optional($._balanced), ')'),
      seq('[', optional($._balanced), ']'),
      seq('{', optional($._balanced), '}'),
    )),

    // Code with no output, such as - if a.
    code: $ => seq(
      '-',
      optional(alias($._ruby_line, $.ruby)),
    ),

    // Code whose value is output, such as = name, != html, &= text or
    // ~ code. After ==, !== and &== comes text, not code.
    output: $ => choice(
      seq(
        alias(token(choice('=', '!=', '&=', '~')), '='),
        optional(alias($._ruby_line, $.ruby)),
      ),
      seq(
        alias(token(choice('==', '!==', '&==')), '='),
        optional($._space),
        optional($.text),
      ),
    ),

    // A line of Ruby. If the line ends with a comma, the next line is part
    // of it.
    _ruby_line: _ => /([^\r\n]*,[ \t]*\r?\n)*[^\r\n]+/,

    // A filter, such as :javascript, with the text below it.
    filter: $ => seq(
      ':',
      $.filter_name,
      optional($.filter_text),
    ),

    filter_name: _ => /[A-Za-z_][A-Za-z0-9_-]*/,

    filter_text: $ => $._block_text,

    // A line of HTML.
    html: $ => seq(
      /<([^\r\n#]|#[^\r\n{])*/,
      repeat(choice($.interpolation, /([^\r\n#]|#[^\r\n{])+/, '#')),
    ),

    // Text, with the interpolations in it. The first character of a line
    // cannot start another form. A \ at the start of a line makes the line
    // text.
    text: $ => seq(
      choice(
        $._text_chunk,
        $.escape_sequence,
        $.interpolation,
        $._text_sign,
      ),
      repeat(choice(
        $._text_chunk,
        $._text_sign,
        $.escape_sequence,
        $.interpolation,
        $._space,
      )),
    ),

    _text_chunk: _ => /[^\s#\\%.\-=!&~:\/<{\[(]([^\r\n#\\]*[^\s#\\])?/,

    _text_sign: _ => token(prec(-1, /[#\\%.\-=!&~:\/<{\[(]/)),

    escape_sequence: _ => /\\[^\s]/,

    // An interpolation, such as #{name}.
    interpolation: $ => seq(
      '#{',
      optional(alias($._balanced, $.ruby)),
      '}',
    ),
  },
});
