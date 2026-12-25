/**
 * @file A small grammar of Razor
 * @license MIT
 */

// xo writes this grammar from the documentation of Razor and of Blazor, for
// the code blocks of Markdown (D145). It reads views, .cshtml, and
// components, .razor. It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// document is a list of text and of forms that start with @:
//
//   - An expression, such as @Model.Name or @(a + b).
//   - A statement, such as @if (x) { ... } else { ... }.
//   - A code block, such as @{ ... }, @code { ... } or @functions { ... }.
//   - A directive, such as @page, @model or @using.
//   - A section, @section Name { ... }, which holds text.
//   - An attribute of Blazor, such as @onclick="Save".
//   - A comment, @* ... *@.
//
// The text holds HTML. The injection query gives it to the grammar htmllite
// as one document. The grammar does not read the tags of the text at the top
// of the document.
//
// The braces of a statement or of a code block hold C# and HTML. The grammar
// reads the C# itself as a list of items, because it must know where the C#
// ends and the HTML starts. An element can start only where a statement can
// start: after a brace, a semicolon or a colon. In any other place, < is an
// operator. An element in code ends at its end tag, or it is an element with
// no end tag, such as <br>. The grammar matches the number of the tags, not
// their names, so that it needs no external scanner.
//
// The items of C# are keywords, names, calls, members, literals, operators
// and groups in parentheses, brackets or braces. The highlight query finds
// the parts of a declaration from the order of the items.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The words that are keywords in C#. The words that are keywords only in
// some places, such as get, set and record, are names here, and the
// highlight query finds them.
const KEYWORDS = [
  'abstract', 'as', 'async', 'await', 'base', 'break', 'case', 'catch',
  'checked', 'class', 'const', 'continue', 'default', 'delegate', 'do',
  'else', 'enum', 'event', 'explicit', 'extern', 'finally', 'fixed', 'for',
  'foreach', 'goto', 'if', 'implicit', 'in', 'interface', 'internal', 'is',
  'lock', 'namespace', 'new', 'operator', 'out', 'override', 'params',
  'private', 'protected', 'public', 'readonly', 'ref', 'return', 'sealed',
  'sizeof', 'stackalloc', 'static', 'struct', 'switch', 'this', 'throw',
  'try', 'typeof', 'unchecked', 'unsafe', 'using', 'var', 'virtual',
  'volatile', 'when', 'where', 'while', 'yield',
];

const TYPES = [
  'bool', 'byte', 'char', 'decimal', 'double', 'dynamic', 'float', 'int',
  'long', 'nint', 'nuint', 'object', 'sbyte', 'short', 'string', 'uint',
  'ulong', 'ushort', 'void',
];

// The elements of HTML that have no end tag.
const VOID_ELEMENTS = [
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
];

const NAME = /[A-Za-z_][A-Za-z0-9_]*/;

// The type arguments of a generic type, which can hold two levels of type
// arguments.
const GENERIC = [0, 1].reduce(
  inner => `<([^<>\\r\\n]|${inner})*>`,
  '<[^<>\\r\\n]*>',
);

/**
 * Returns a pattern for a character of a text that is not an @, or for an @
 * in an email address, such as me@example.com. The string other holds more
 * characters that end the text.
 *
 * @param {string} other
 */
function chars(other) {
  return new RegExp(`([^@${other}]|[A-Za-z0-9]@[A-Za-z0-9])`);
}

/**
 * Returns the word that comes right after an @ as a keyword.
 *
 * @param {GrammarSymbols<string>} $
 * @param {string[]} words
 */
function word($, ...words) {
  return alias(
    token.immediate(prec(1, words.length > 1 ? choice(...words) : words[0])),
    $.keyword,
  );
}

module.exports = grammar({
  name: 'razor',

  extras: _ => [/\s/, /\uFEFF/],

  word: $ => $.identifier,

  rules: {
    document: $ => repeat(choice(
      $.text,
      $._razor,
    )),

    // The text between the forms of Razor. It does not start with white
    // space.
    text: _ => token(seq(/[^@\s]/, repeat(chars('')))),

    // The forms that start with an @.
    _razor: $ => choice(
      $.comment,
      $.escape,
      $.expression,
      $.statement,
      $.code_block,
      $.directive,
      $.section,
      $.directive_attribute,
      // An @ with no form of Razor after it.
      alias('@', $.text),
    ),

    comment: _ => token(/@\*([^*]|\*+[^*@])*\*+@/),

    // Two @ give one @ in the text.
    escape: _ => '@@',

    // An expression, as in @(a + b) or @Model.Items[0].Name. The second form
    // holds no white space outside its parentheses and brackets.
    expression: $ => choice(
      seq('@', alias(token.immediate(prec(1, '(')), '('), optional($._elements), ')'),
      seq(
        '@',
        choice(
          alias($._immediate_name, $.identifier),
          seq(word($, 'await'), $.identifier),
          word($, 'this', 'base'),
                  ),
        repeat(choice(
          alias($._immediate_member, $.member),
          alias($._immediate_list, $.arguments),
          alias($._immediate_array, $.array),
        )),
      ),
    ),

    // The dot is a part of the token, so that the dot at the end of a
    // sentence is text.
    _immediate_member: _ => token.immediate(prec(1, /[?!]?\.[A-Za-z_][A-Za-z0-9_]*/)),

    _immediate_list: $ => seq(token.immediate(prec(1, '(')), optional($._elements), ')'),

    _immediate_array: $ => seq(token.immediate(prec(1, '[')), optional($._elements), ']'),

    // A statement, such as @if (x) { ... } else { ... }, @foreach (...) {
    // ... }, @using (...) { ... } or @try { ... } catch { ... }. A half
    // statement has no block.
    statement: $ => prec.right(seq(
      '@',
      choice(
        seq(
          word($, 'if', 'for', 'foreach', 'while', 'switch', 'lock'),
          $.list,
        ),
        // The ( wins over the text, because @using can be a directive too.
        seq(word($, 'using'), alias($._using_list, $.list)),
        seq(word($, 'await'), alias('foreach', $.keyword), $.list),
      ),
      optional($._blocks),
    )),

    _using_list: $ => seq(
      alias(token(prec(2, '(')), '('),
      optional($._elements),
      ')',
    ),

    _blocks: $ => prec.right(seq(
      $._statement_block,
      repeat($._clause),
    )),

    _statement_block: $ => alias($._first_block, $.block),

    // The { wins over the text, which can hold a { too.
    _first_block: $ => seq(
      alias(token(prec(2, '{')), '{'),
      optional($._code),
      '}',
    ),

    // A part of a statement after its first block. The words win over the
    // text after the block.
    _clause: $ => seq(
      alias(token(prec(2, choice('else', 'catch', 'finally'))), $.keyword),
      optional(alias('if', $.keyword)),
      optional($.list),
      optional(seq(alias('when', $.keyword), $.list)),
      $._statement_block,
    ),

    // A block of code, as in @{ ... }, @code { ... }, @functions { ... }, a
    // helper, or the statements @try and @do, which have no condition.
    code_block: $ => prec.right(choice(
      seq('@', alias(token.immediate(prec(1, '{')), '{'), optional($._code), '}'),
      seq(
        '@',
        word($, 'code', 'functions'),
        optional($._statement_block),
      ),
      seq('@', word($, 'helper'), $.call, $._statement_block),
      seq('@', word($, 'try'), $._blocks),
      seq(
        '@',
        word($, 'do'),
        $._statement_block,
        alias('while', $.keyword),
        $.list,
        ';',
      ),
    )),

    // A directive, which ends at the end of its line.
    directive: $ => choice(
      seq(
        '@',
        word($, 'page', 'tagHelperPrefix', 'addTagHelper',
          'removeTagHelper', 'preservewhitespace'),
        optional(choice(
          alias(token.immediate(prec(3, /[ \t]+"[^"\r\n]*"/)), $.string),
          alias($._line_value, $.value),
        )),
      ),
      seq(
        '@',
        word($, 'model', 'inherits', 'implements', 'layout', 'typeparam',
          'rendermode', 'attribute'),
        optional(alias($._line_value, $.type)),
      ),
      seq(
        '@',
        choice(word($, 'using'), word($, 'namespace')),
        optional(alias($._line_value, $.module)),
      ),
      seq(
        '@',
        word($, 'inject'),
        optional(seq(
          alias(
            token.immediate(prec(3, new RegExp(`[ \\t]+[A-Za-z_][A-Za-z0-9_.]*(${GENERIC})?\\??`))),
            $.type,
          ),
          optional(alias(token.immediate(prec(3, /[ \t]+[A-Za-z_][A-Za-z0-9_]*/)), $.name)),
        )),
      ),
    ),

    // The rest of the line of a directive. It does not start with a (, so
    // that @using (x) is a statement.
    _line_value: _ => token.immediate(prec(3, /[ \t]+[^\s("][^\r\n]*/)),

    // A section holds text up to its closing brace.
    section: $ => seq(
      '@',
      word($, 'section'),
      alias($.identifier, $.name),
      $._markup_block,
    ),

    _markup_block: $ => seq(
      '{',
      repeat(choice(
        alias($._section_text, $.text),
        $._razor,
        $._markup_braces,
      )),
      '}',
    ),

    // The braces in the text of a section, such as those of a function of
    // JavaScript.
    _markup_braces: $ => seq(
      alias('{', $.text),
      repeat(choice(
        alias($._section_text, $.text),
        $._razor,
        $._markup_braces,
      )),
      alias('}', $.text),
    ),

    _section_text: _ => token(seq(/[^@{}\s]/, repeat(chars('{}')))),

    // An attribute of Blazor, such as @onclick="Save" or
    // @bind-Value:event="oninput". The injection query gives its value to
    // the grammar csharp.
    directive_attribute: $ => choice(
      seq(
        alias(token(/@[A-Za-z][A-Za-z0-9_-]*(:[A-Za-z0-9_-]+)?="/), $.attribute_name),
        optional(alias(token.immediate(/[^"]+/), $.attribute_code)),
        token.immediate('"'),
      ),
      seq(
        alias(token(/@[A-Za-z][A-Za-z0-9_-]*(:[A-Za-z0-9_-]+)?='/), $.attribute_name),
        optional(alias(token.immediate(/[^']+/), $.attribute_code)),
        token.immediate('\''),
      ),
      // A name with a colon and no value, as in @onclick:preventDefault.
      alias(token(/@[A-Za-z][A-Za-z0-9_-]*:[A-Za-z][A-Za-z0-9_-]*/), $.attribute_name),
    ),

    // The code of a block: statements and elements. An element comes only
    // at the start of a statement.
    _code: $ => choice(
      seq(repeat1($._code_part), optional($.items)),
      $.items,
    ),

    _code_part: $ => choice(
      seq(optional($.items), choice(';', ':', ',', $.block)),
      $._element,
      $.line_text,
      $._any_comment,
      $.expression,
      $.statement,
    ),

    // The items of C# up to the end of a statement or up to a block.
    // A comment or an expression of Razor before the first item is not a
    // part of them, so that an element can come after it.
    items: $ => seq(
      $._item,
      repeat(choice($._item, $._any_comment, $.expression)),
    ),

    _any_comment: $ => choice(
      $.comment,
      alias($._code_comment, $.comment),
    ),

    _item: $ => choice(
      $.identifier,
      $.generic_name,
      $.keyword,
      $.primitive_type,
      $.boolean,
      $.null,
      $.call,
      $.member,
      $.string,
      $.char,
      $.number,
      $.operator,
      $.preprocessor,
      $.list,
      $.array,
      $.template,
    ),

    // A template of Razor in code, as in @<b>text</b>.
    template: $ => seq('@', $._element),

    // The rest of a line of text in code, as in @:Hello @name.
    line_text: $ => prec.right(seq(
      '@:',
      repeat(choice(
        alias(token.immediate(/[^@\r\n]+/), $.text),
        $.expression,
      )),
    )),

    // A name with a < right after it, as in List<string>. The highlight
    // query reads it as a type when it starts with a capital letter.
    generic_name: $ => seq($.identifier, token.immediate('<')),

    keyword: _ => choice(...KEYWORDS),

    primitive_type: _ => choice(...TYPES),

    boolean: _ => choice('true', 'false'),

    null: _ => 'null',

    list: $ => seq('(', optional($._elements), ')'),

    array: $ => seq('[', optional($._elements), ']'),

    // A block in C#, such as the body of a method or an initializer.
    block: $ => seq('{', optional($._code), '}'),

    // The elements of a group, with a comma between two of them. An element
    // can be empty.
    _elements: $ => seq(
      choice($.element, seq(',', optional($.element))),
      repeat(seq(',', optional($.element))),
    ),

    element: $ => repeat1(choice(
      $._item,
      $._any_comment,
      $.expression,
      $.block,
      ':',
      ';',
    )),

    member: $ => seq(
      choice('.', '?.', '!.', '->', '::'),
      choice($.identifier, $.call),
    ),

    call: $ => seq(
      field('name', $.identifier),
      alias(token.immediate('('), '('),
      optional($._elements),
      ')',
    ),

    // An element of HTML in code. Its tags and its text go to the grammar
    // htmllite.
    _element: $ => choice(
      seq(
        alias($._void_open, $.text),
        repeat($._tag_part),
        alias(choice('>', '/>'), $.text),
      ),
      seq(
        alias($._tag_open, $.text),
        repeat($._tag_part),
        choice(
          alias('/>', $.text),
          seq(
            alias('>', $.text),
            repeat($._content),
            alias($._tag_close, $.text),
          ),
        ),
      ),
      alias($._html_comment, $.text),
    ),

    _content: $ => choice(
      alias($._element_text, $.text),
      $._element,
      $._razor,
    ),

    // The start of a tag holds the white space after the name, so that the
    // text of the injection keeps it.
    _void_open: _ => token(seq('<', choice(...VOID_ELEMENTS), /\s*/)),

    _tag_open: _ => /<[A-Za-z][A-Za-z0-9_.:-]*\s*/,

    _tag_close: _ => /<\/[A-Za-z][A-Za-z0-9_.:-]*\s*>/,

    _html_comment: _ => token(/<!--([^-]|-[^-]|--+[^->])*--+>/),

    // The attributes of a tag: names, quoted values and forms of Razor.
    _tag_part: $ => choice(
      alias(token.immediate(/[^@>"'\/]+/), $.text),
      alias(token.immediate('/'), $.text),
      seq(
        alias(token.immediate('"'), $.text),
        repeat(choice(
          alias(token.immediate(/([^"@]|[A-Za-z0-9]@[A-Za-z0-9])+/), $.text),
          $._value_part,
        )),
        alias('"', $.text),
      ),
      seq(
        alias(token.immediate('\''), $.text),
        repeat(choice(
          alias(token.immediate(/([^'@]|[A-Za-z0-9]@[A-Za-z0-9])+/), $.text),
          $._value_part,
        )),
        alias('\'', $.text),
      ),
      $.comment,
      $.escape,
      $.expression,
      $.directive_attribute,
    ),

    // The forms of Razor in a quoted value.
    _value_part: $ => choice(
      $.escape,
      $.expression,
    ),

    _element_text: _ => token(seq(
      choice(/[^@<\s]/, /<[^A-Za-z\/!@]/),
      repeat(choice(chars('<'), /<[^A-Za-z\/!@]/)),
    )),

    // A string, a verbatim string, a raw string or an interpolated string.
    string: $ => choice(
      token(/@"([^"]|"")*"/),
      token(/"""([^"]|"[^"]|""[^"])*"""/),
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      seq(
        '$"',
        repeat(choice(
          token.immediate(prec(1, /([^"\\\n{]|\{\{)+/)),
          $.escape_sequence,
          $.interpolation,
          token.immediate('{'),
        )),
        token.immediate('"'),
      ),
      seq(
        choice('$@"', '@$"'),
        repeat(choice(
          token.immediate(prec(1, /([^"{]|\{\{|"")+/)),
          $.interpolation,
          token.immediate('{'),
        )),
        token.immediate('"'),
      ),
    ),

    escape_sequence: _ => token.immediate(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]+|[^\n])/),

    interpolation: _ => token.immediate(/\{([^{}"\n]|"[^"\n]*")+\}/),

    char: _ => token(/'([^'\\\n]|\\[^\n][0-9a-fA-F]*)'/),

    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?[fFdDmMuUlL]*/,
      /0[xXbB][0-9a-fA-F_]+[uUlL]*/,
    )),

    operator: _ => token(choice(
      '+', '-', '*', '/', '%', '=', '==', '!=', '<', '>', '<=', '>=', '&&',
      '||', '!', '&', '|', '^', '~', '?', '??', '??=', '=>', '++', '--',
      '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '..',
    )),

    // A line such as #region or #if.
    preprocessor: _ => /#[a-z]+[^\r\n]*/,

    _code_comment: _ => token(choice(
      /\/\/[^\r\n]*/,
      /\/\*([^*]|\*+[^*\/])*\*+\//,
    )),

    identifier: _ => NAME,

    // A name right after an @ or a dot. The rule comes after the rules that
    // hold the words of Razor, such as if and page, because the token that
    // comes first wins when two tokens match the same text.
    _immediate_name: _ => token.immediate(prec(1, NAME)),
  },
});
