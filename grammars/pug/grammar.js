/**
 * @file A small grammar of Pug
 * @license MIT
 */

// xo writes this grammar from the language reference of Pug, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// reads a template as a list of lines. A line is an element, a statement
// such as if or each, a call of a mixin, code, text after |, HTML, a filter
// or a comment. The grammar does not nest the lines, so it does not read
// the indentation of a line.
//
// Only a block of text spans more than one line: the text after a tag that
// ends with a dot, as in script., the text after a filter, the code after a
// - on its own and the text after a // on its own. The first line of the
// block sets its indentation, and the block ends at the first line that is
// less deep. One token reads the block, so the grammar needs no external
// scanner.
//
// An expression of JavaScript is a node javascript, which the injection
// query gives to the grammar javascriptlite. The value of an attribute is a
// string or such a node. It ends at a space that does not come next to an
// operator.
//
// The grammar has no extras, because white space has a meaning in Pug.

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

/**
 * Returns a seq of a keyword and the rest of its line, which is an
 * expression of JavaScript.
 *
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} keyword
 */
function statement($, keyword) {
  return seq(
    alias(keyword, $.keyword),
    optional($._space),
    optional(alias($._rest, $.javascript)),
  );
}

module.exports = grammar({
  name: 'pug',

  extras: _ => [],

  word: $ => $.tag_name,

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
      $.element,
      $.mixin_call,
      $.control_statement,
      $.import_statement,
      $.block_statement,
      $.mixin_definition,
      $.code,
      $.output,
      $.piped_text,
      $.dot_block,
      $.filter,
      $.html,
      alias($._other, $.text),
    ),

    _newline: _ => /[ \t]*\r?\n/,

    _space: _ => /[ \t]+/,

    // The rest of a line.
    _rest: _ => /[^\r\n]+/,

    doctype: $ => seq(
      alias('doctype', $.keyword),
      optional(seq($._space, alias($._rest, $.doctype_value))),
    ),

    // A comment, such as // text or //- text. If // has no text after it,
    // the lines below it are the comment.
    comment: $ => seq(
      /\/\/-?/,
      optional(choice($._rest, $._block_text)),
    ),

    _block_text: _ => blockText(),

    // An element, such as a.button#go(href="/") text.
    element: $ => seq(
      choice($.tag_name, $.class, $.id, $.interpolation),
      repeat($._part),
      optional($._tail),
    ),

    _part: $ => choice(
      $.class,
      $.id,
      $.attributes,
      $.and_attributes,
    ),

    // What can come after the name and the attributes of an element.
    _tail: $ => choice(
      '/',
      $.output,
      seq($._space, optional($.text)),
      seq(alias($._dot, '.'), optional($.block_text)),
      seq(
        alias($._colon, ':'),
        choice($.element, $.mixin_call, $.control_statement),
      ),
      // A sign right after the name, as in a line of text that is out of its
      // block.
      alias($._loose_text, $.text),
    ),

    _loose_text: _ => /[,;?'"%$|\\*@~`^<>{}\[\]][^\r\n]*/,

    // The dot at the end of a line that starts a block of text.
    _dot: _ => '.',

    // The colon between an element and the element in it, as in li: a.
    _colon: _ => /:[ \t]+/,

    // A name can hold a colon, as in svg:rect.
    tag_name: _ => /[A-Za-z_][A-Za-z0-9_-]*(:[A-Za-z0-9_-]+)*/,

    class: _ => /\.[A-Za-z0-9_-]+/,

    id: _ => /#[A-Za-z0-9_-]+/,

    // The attributes of an element. They can span more than one line.
    attributes: $ => seq(
      '(',
      repeat(choice($.attribute, ',', $._attribute_space)),
      ')',
    ),

    _attribute_space: _ => /\s+/,

    attribute: $ => prec.right(seq(
      choice($.attribute_name, alias($._quoted_name, $.attribute_name)),
      optional(seq(
        alias(token(prec(1, /\s*!?=\s*/)), '='),
        $._value,
      )),
    )),

    // A name of Vue or Angular can start with a sign, as in :href, @click,
    // #item, *ngFor, [value] or (click).
    attribute_name: _ => token(choice(
      /[A-Za-z_:@#*$][^\s=,()!'"`]*/,
      /\[[^\s\]]+\][^\s=,()!'"`]*/,
      /\([A-Za-z][A-Za-z0-9_.-]*\)/,
    )),

    _quoted_name: _ => token(choice(/"[^"\r\n]*"/, /'[^'\r\n]*'/)),

    _value: $ => choice(
      alias($._string, $.string),
      alias($._expression, $.javascript),
    ),

    // An expression in the place of the value of an attribute. White space
    // ends it, except next to an operator. An operator always has an operand
    // after it, so the next word is not the name of an attribute.
    _expression: $ => prec.right(seq(
      choice($._operand, $._operation, seq($._string, $._operation)),
      repeat(choice($._operand, $._operation)),
    )),

    _operation: $ => seq(
      repeat1($._operator),
      choice($._operand, $._string),
    ),

    _operand: $ => choice($._word, $._template_string, $._group),

    _string: _ => token(choice(
      /"([^"\\]|\\[\s\S])*"/,
      /'([^'\\]|\\[\s\S])*'/,
    )),

    _template_string: _ => /`([^`\\]|\\[\s\S])*`/,

    // A word can start with a dot, as in items[0].name.
    _word: _ => /\.?[A-Za-z0-9_$][A-Za-z0-9_$.]*/,

    // An operator, with the white space next to it. A colon needs a space
    // after it, because :name is an attribute, and so does a * after a space,
    // because *ngIf is one.
    _operator: _ => token(prec(1, choice(
      /\s*(\+|-|\/|%|\?|\?\?|\?\.|\|\||&&|\||&|===?|!==?|<|>|<=|>=|=>|!|\.\.\.)\s*/,
      /\*\s*/,
      /\s+\*\s+/,
      /\s*:\s+/,
      /\s+(in|of|instanceof)\s+/,
      /(new|typeof|await|void)\s+/,
    ))),

    // A ( or a [ right after a word is not the start of the name of an
    // attribute, so these tokens have a higher precedence.
    _group: $ => choice(
      seq(token(prec(1, '(')), optional($._balanced), ')'),
      seq(token(prec(1, '[')), optional($._balanced), ']'),
      seq('{', optional($._balanced), '}'),
    ),

    // JavaScript with a closing bracket for each opening bracket.
    _balanced: $ => repeat1(choice(
      /[^()\[\]{}'"`]+/,
      $._string,
      $._template_string,
      $._group,
      /['"`]/,
    )),

    // Attributes from an object, as in &attributes(props).
    and_attributes: $ => seq('&attributes', $.arguments),

    arguments: $ => seq(
      '(',
      optional(alias($._balanced, $.javascript)),
      ')',
    ),

    // A call of a mixin, such as +link("/", "Home")(class="a"). The first
    // parentheses hold the arguments of the mixin.
    mixin_call: $ => seq(
      '+',
      choice(alias($.tag_name, $.mixin_name), $.interpolation),
      optional($._mixin_parts),
      optional($._tail),
    ),

    _mixin_parts: $ => seq(
      choice($.arguments, $.class, $.id, $.and_attributes),
      repeat($._part),
    ),

    mixin_definition: $ => seq(
      alias('mixin', $.keyword),
      $._space,
      alias($.tag_name, $.mixin_name),
      optional($._space),
      optional($.arguments),
      optional($._space),
    ),

    // A condition or a loop. Its keyword holds an anonymous node with the
    // name of the keyword.
    control_statement: $ => statement($, $._control_keyword),

    _control_keyword: _ => choice(
      'if', 'unless', 'else', 'case', 'when', 'default',
      'each', 'for', 'while',
      alias(/else[ \t]+if/, 'else if'),
    ),

    // An include or an extends, such as include:markdown-it page.md.
    // The keyword include: with its colon is one token, because the name of a
    // tag can hold a colon.
    import_statement: $ => seq(
      choice(
        alias(choice('include', 'extends', 'extend'), $.keyword),
        seq(
          alias(token(prec(1, 'include:')), $.keyword),
          alias($.tag_name, $.filter_name),
          optional($.attributes),
        ),
      ),
      optional(seq($._space, optional(alias($._rest, $.path)))),
    ),

    // A block of a template, such as block content or append scripts.
    block_statement: $ => seq(
      alias(choice('block', 'append', 'prepend'), $.keyword),
      optional(seq(
        $._space,
        optional(seq(
          alias(choice('append', 'prepend'), $.keyword),
          $._space,
        )),
        optional(alias($.tag_name, $.block_name)),
        optional($._space),
      )),
    ),

    // Code with no output, such as - var a = 1. If - has no code after it,
    // the lines below it are the code.
    code: $ => seq(
      alias(/-[ \t]*/, '-'),
      optional(choice(
        alias($._rest, $.javascript),
        alias($._block_text, $.javascript),
      )),
    ),

    // Code whose value is output, such as = name or != html.
    output: $ => seq(
      alias(/!?=[ \t]*/, '='),
      optional(alias($._rest, $.javascript)),
    ),

    // A dot on its own, which starts a block of text with no element.
    dot_block: $ => seq(alias($._dot, '.'), optional($.block_text)),

    piped_text: $ => seq('|', optional($._space), optional($.text)),

    // A filter, such as :markdown-it, with the text below it.
    filter: $ => seq(
      ':',
      alias($.tag_name, $.filter_name),
      optional($.attributes),
      optional(choice(
        seq($._space, optional($.text)),
        $.block_text,
      )),
    ),

    block_text: $ => $._block_text,

    // A line of HTML.
    html: _ => /<[^\r\n]*/,

    // A line that starts with no form of Pug, such as a line of code that
    // is out of its block.
    _other: _ => /[^\sA-Za-z_.#+\-=!|:<\/][^\r\n]*/,

    text: $ => repeat1(choice(
      $._text_chunk,
      $._text_sign,
      $.interpolation,
      $.tag_interpolation,
      $.escape_sequence,
    )),

    _text_chunk: _ => /[^\s#!\\]([^\r\n#!\\]*[^\s#!\\])?|[ \t]+/,

    _text_sign: _ => /[#!\\]/,

    // An interpolation that an \ escapes, as in \#{a}.
    escape_sequence: _ => /\\[#!][\[{]/,

    // An interpolation, such as #{name} or !{html}.
    interpolation: $ => seq(
      choice('#{', '!{'),
      optional(alias($._balanced, $.javascript)),
      '}',
    ),

    // An element in a text, such as #[a(href="/") Home].
    tag_interpolation: $ => seq(
      '#[',
      choice(
        alias($._nested_element, $.element),
        alias($._nested_mixin_call, $.mixin_call),
      ),
      ']',
    ),

    _nested_element: $ => seq(
      choice($.tag_name, $.class, $.id),
      repeat($._part),
      optional($._nested_tail),
    ),

    _nested_mixin_call: $ => seq(
      '+',
      alias($.tag_name, $.mixin_name),
      optional($._mixin_parts),
      optional($._nested_tail),
    ),

    _nested_tail: $ => seq(
      $._space,
      optional(alias($._nested_text, $.text)),
    ),

    _nested_text: $ => repeat1(choice(
      /[^\r\n#!\\\]]+/,
      $._text_sign,
      $.interpolation,
      $.tag_interpolation,
      $.escape_sequence,
    )),
  },
});
