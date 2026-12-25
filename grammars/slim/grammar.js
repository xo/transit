/**
 * @file A small grammar of Slim
 * @license MIT
 */

// xo writes this grammar from the README of Slim, for the code blocks of
// Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// reads a template as a list of lines. A line is an element, Ruby code
// after - or =, text after | or ', an engine such as javascript:, a comment,
// a doctype or HTML. The grammar does not nest the lines, so it does not
// read the indentation of a line.
//
// Only these forms span more than one line: the text below an engine, the
// text below a |, a ' or a / on its own, the attributes in brackets, and
// Ruby code whose line ends with a comma or a backslash. The first line of
// such a text sets its indentation, and the text ends at the first line that
// is less deep. One token reads the text, so the grammar needs no external
// scanner.
//
// The attributes of an element come after its name with no brackets, as in
// a href="/" Home. A word after the name is an attribute only when an = comes
// after it. Else the text of the element starts at the word.
//
// Ruby code is a node ruby, which the injection query gives to the grammar
// rubylite.
//
// The grammar has no extras, because white space has a meaning in Slim.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The engines that Slim gives the text below them to.
const ENGINES = [
  'javascript', 'typescript', 'coffee', 'css', 'scss', 'sass', 'less',
  'markdown', 'ruby', 'opal', 'textile', 'rdoc', 'creole', 'wiki',
  'mediawiki', 'asciidoc', 'org', 'liquid', 'styl',
];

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

/**
 * Returns the rule of attributes between two brackets. They can span more
 * than one line.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} open
 * @param {string} close
 */
function wrapped($, open, close) {
  return seq(
    token(prec(1, open)),
    repeat(choice(
      $.attribute,
      alias($._flag, $.attribute),
      $.splat,
      $._attribute_space,
    )),
    close,
  );
}

module.exports = grammar({
  name: 'slim',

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
      $.verbatim_text,
      $.engine,
      $.html,
      alias($._other, $.text),
    ),

    _newline: _ => /[ \t]*\r?\n/,

    _space: _ => /[ \t]+/,

    // A doctype, such as doctype html.
    doctype: $ => seq(
      alias(token(prec(1, /doctype[ \t]+/)), $.keyword),
      optional(alias(/[^\r\n]+/, $.doctype_value)),
    ),

    // A comment that is not in the output, such as / text. If / has no text
    // after it, the lines below it are the comment.
    comment: $ => seq(
      '/',
      optional(choice(/[^\r\n!\[][^\r\n]*/, $._block_text)),
    ),

    _block_text: _ => blockText(),

    // A comment of HTML, such as /! text or /[if IE].
    html_comment: _ => /\/[!\[][^\r\n]*/,

    // An element, such as a.button#go href="/" text.
    element: $ => seq(
      choice($.tag_name, $.class, $.id),
      repeat(choice($.class, $.id, $.attributes)),
      optional($.white_space_modifier),
      repeat(seq($._space, choice($.attribute, $.splat))),
      optional($._tail),
    ),

    // What can come after the name and the attributes of an element.
    _tail: $ => choice(
      '/',
      $.output,
      seq($._space, optional(choice('/', $.output, $.text))),
      seq(alias(/[ \t]*:[ \t]+/, ':'), $.element),
      // A sign right after the name, as in a line of text that is out of its
      // block.
      alias($._loose_text, $.text),
    ),

    _loose_text: _ => token(choice(
      /[,;!?'"&%$|\\+*@~`^][^\r\n]*/,
      /\.([^A-Za-z0-9_\r\n-][^\r\n]*)?/,
      /:([^ \t\r\n][^\r\n]*)?/,
    )),

    // A name can hold a colon, as in svg:rect.
    tag_name: _ => /[A-Za-z_][A-Za-z0-9_-]*(:[A-Za-z0-9_-]+)*/,

    // A class can hold a colon and a fraction, as in md:flex and w-1/2.
    class: _ => /\.[A-Za-z0-9_-]+(:[A-Za-z0-9_-]+|\/[0-9]+)*/,

    id: _ => /#[A-Za-z0-9_-]+/,

    // The < and the > after a tag, which add white space.
    white_space_modifier: _ => /[<>]+/,

    // The attributes of an element between two brackets, as in
    // a[href="/" title=t].
    attributes: $ => choice(
      wrapped($, '(', ')'),
      wrapped($, '[', ']'),
      wrapped($, '{', '}'),
    ),

    _attribute_space: _ => /\s+/,

    // An attribute with no value, which can come only between brackets.
    _flag: $ => alias($._name, $.attribute_name),

    attribute: $ => prec.right(seq(
      alias($._name, $.attribute_name),
      alias($._equals, '='),
      choice($.string, alias($._expression, $.ruby)),
    )),

    // A name of an attribute, or the first word of a text.
    _name: _ => /[A-Za-z_@:][A-Za-z0-9_:@.-]*/,

    // The = wins over the text, because it has a higher precedence.
    _equals: _ => token(prec(1, /[ \t]*==?[ \t]*/)),

    // Attributes from a hash, as in *attributes.
    splat: $ => prec.right(seq(
      token(prec(1, '*')),
      optional(alias($._expression, $.ruby)),
    )),

    // A string of an attribute, which can hold an interpolation.
    string: $ => choice(
      seq('"', repeat(choice(/([^"\\#]|\\[\s\S])+/, '#', $.interpolation)), '"'),
      seq('\'', repeat(choice(/([^'\\#]|\\[\s\S])+/, '#', $.interpolation)), '\''),
    ),

    // Ruby in the place of the value of an attribute. White space ends it,
    // except between two brackets.
    _expression: $ => prec.right(seq(
      choice(/[^\s()\[\]{}'"]+/, $._group),
      repeat(choice(/[^\s()\[\]{}'"]+/, $._group, $._quoted)),
    )),

    _quoted: _ => token(choice(
      /"([^"\\]|\\[\s\S])*"/,
      /'([^'\\]|\\[\s\S])*'/,
    )),

    _group: $ => choice(
      seq('(', optional($._balanced), ')'),
      seq('[', optional($._balanced), ']'),
      seq('{', optional($._balanced), '}'),
    ),

    // Ruby with a closing bracket for each opening bracket.
    _balanced: $ => repeat1(choice(
      /[^()\[\]{}'"]+/,
      $._quoted,
      /['"]/,
      $._group,
    )),

    // Code with no output, such as - if a.
    code: $ => seq(
      '-',
      optional(alias($._ruby_line, $.ruby)),
    ),

    // Code whose value is output, such as = name or == html. The < and the
    // > after it add white space.
    output: $ => seq(
      alias(token(prec(1, /==?[<>]*/)), '='),
      optional(alias($._ruby_line, $.ruby)),
    ),

    // A line of Ruby. If the line ends with a comma or a backslash, the next
    // line is part of it.
    _ruby_line: _ => /([^\r\n]*[,\\][ \t]*\r?\n)*[^\r\n]+/,

    // Text after | or ', as in | text. If the line has no text, the lines
    // below it are the text.
    verbatim_text: $ => seq(
      choice('|', '\''),
      optional(choice(
        seq($._space, optional($.text)),
        alias(/[^\s][^\r\n]*/, $.text),
        alias($._block_text, $.block_text),
      )),
    ),

    // An engine, such as javascript:, with the text below it.
    engine: $ => seq(
      $.engine_name,
      optional($._space),
      optional($.attributes),
      optional(alias($._block_text, $.engine_text)),
    ),

    // The name of an engine, with its colon.
    engine_name: _ => new RegExp(`(${ENGINES.join('|')}):`),

    // A line of HTML.
    html: $ => seq(
      /<([^\r\n#]|#[^\r\n{])*/,
      repeat(choice($.interpolation, /([^\r\n#]|#[^\r\n{])+/, '#')),
    ),

    // A line that starts with no form of Slim, such as a line of code that
    // is out of its block.
    _other: _ => /[^\sA-Za-z_.#=|'<\/-][^\r\n]*/,

    text: $ => seq(
      choice($._name, $._text_start, $._text_sign, $.escape_sequence, $.interpolation),
      repeat(choice(
        $._text_chunk,
        $._text_sign,
        $._space,
        $.escape_sequence,
        $.interpolation,
      )),
    ),

    // The start of a text that does not start with a word.
    _text_start: _ => /[^\s#\\A-Za-z_@:]([^\r\n#\\]*[^\s#\\])?/,

    _text_chunk: _ => /[^\s#\\]([^\r\n#\\]*[^\s#\\])?/,

    _text_sign: _ => /[#\\]/,

    // An interpolation that an \ escapes, as in \#{a}.
    escape_sequence: _ => /\\#\{/,

    // An interpolation, such as #{name} or #{{html}}.
    interpolation: $ => seq(
      '#{',
      optional(alias($._balanced, $.ruby)),
      '}',
    ),
  },
});
