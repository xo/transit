/**
 * @file A small grammar of FreeMarker
 * @license MIT
 */

// xo writes this grammar from the manual of Apache FreeMarker, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, tags of directives such as <#if x>, tags of
// macros such as <@menu items=x />, interpolations in ${ }, #{ } and [= ], and
// comments in <#-- -->. The grammar does not match a tag, such as <#if>, with
// its end, such as </#if>. The injection query gives the text to the grammar
// htmllite as one document.
//
// A tag can have square brackets, as in [#if x]. A template of FreeMarker has
// only one of the two forms, but the grammar reads both.
//
// The grammar does not read the form of each directive. A tag holds a list of
// items: names, members, built-ins, calls, literals, operators and groups. A
// keyword, such as as or gt, is a name, and the highlight query knows it. The
// first > of a tag in angle brackets that is not in a group ends the tag, as
// in FreeMarker.
//
// The grammar needs no external scanner. A block <#noparse> ends at the first
// </#noparse>.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns a token for the raw text of the directive name: text that does not
 * hold the end tag of the directive.
 *
 * @param {string} open the first character of the end tag
 * @param {string} name
 */
function rawText(open, name) {
  // The part after the first character: each letter of /#name in turn, or a
  // character that differs from it.
  const start = open === '[' ? '\\[' : open;
  const end = `/#${name}`;
  let tail = '';
  for (let i = end.length - 1; i >= 0; i--) {
    const c = end[i];
    const other = `[^${c}${start}]`;
    tail = i === end.length - 1 ? other : `(${other}|${c}${tail})`;
  }
  return token(new RegExp(`([^${start}]|${start}+${tail})+`));
}

// The first character of a name.
const LETTER = 'A-Za-z_$@\\u00aa-\\uffff';

module.exports = grammar({
  name: 'freemarker',

  extras: _ => [/\s/],

  rules: {
    template: $ => repeat(choice(
      $.text,
      alias($._space, $.text),
      alias($._special_text, $.text),
      $.comment,
      $.noparse_block,
      $.directive,
      $.macro_call,
      $.interpolation,
    )),

    // The text between the tags. A character that can start a tag is text
    // when another character comes after it.
    text: _ => token(repeat1(choice(
      /[^<\[$#]/,
      /[<\[][^#@=\/<\[$]/,
      /<=/,
      /[<\[]\/[^#@<\[$]/,
      /[$#][^{<\[$#]/,
    ))),

    // The white space at the start of a text. The precedence makes it win
    // over the white space of extras, so that no white space of the text is
    // lost.
    _space: _ => token(prec(1, /\s+/)),

    // A character that starts no tag, right before a tag or at the end of
    // the file, and the start of a tag with no name after it.
    _special_text: _ => token(choice(
      '<', '[', '</', '[/', '$', '#',
      /[<\[]\/?#[^A-Za-z<\[$#\-]/,
      /[<\[]\/?@[^A-Za-z_$@.("'>\]\s<\[#\-]/,
    )),

    comment: _ => token(choice(
      /<#--([^-]|-[^-]|--+[^->])*--+>/,
      /\[#--([^-]|-[^-]|--+[^-\]])*--+\]/,
    )),

    // A block <#noparse>, which holds text that FreeMarker does not read.
    noparse_block: $ => choice(
      seq(
        alias('<#noparse>', $.block_tag),
        optional(alias($._angle_noparse_text, $.text)),
        alias('</#noparse>', $.block_tag),
      ),
      seq(
        alias('[#noparse]', $.block_tag),
        optional(alias($._square_noparse_text, $.text)),
        alias('[/#noparse]', $.block_tag),
      ),
    ),

    _angle_noparse_text: _ => rawText('<', 'noparse'),

    _square_noparse_text: _ => rawText('[', 'noparse'),

    // A tag of a directive, such as <#if x>, <#else> or </#if>.
    directive: $ => choice(
      seq(
        choice('<#', '</#'),
        $.directive_name,
        repeat($._item),
        choice('>', '/>'),
      ),
      seq(
        choice('[#', '[/#'),
        $.directive_name,
        repeat(choice($._item, $._greater)),
        choice(']', '/]'),
      ),
    ),

    directive_name: _ => token.immediate(/[A-Za-z][A-Za-z_]*/),

    // A tag of a macro, such as <@menu items=x ; item>, </@menu> or </@>.
    macro_call: $ => choice(
      seq(choice('<@', '</@'), repeat($._item), choice('>', '/>')),
      seq(
        choice('[@', '[/@'),
        repeat(choice($._item, $._greater)),
        choice(']', '/]'),
      ),
    ),

    // An interpolation, such as ${user.name}. The form #{x} is old.
    interpolation: $ => choice(
      seq(choice('${', '#{'), $._elements, '}'),
      seq('[=', $._elements, ']'),
    ),

    _elements: $ => repeat1(choice($._item, $._greater)),

    // The operators with a >, which would end a tag in angle brackets.
    _greater: $ => alias(token(choice('>', '>=')), $.operator),

    _item: $ => choice(
      $.identifier,
      $.attribute,
      $.member,
      $.special_variable,
      $.built_in,
      $.call,
      $.string,
      $.raw_string,
      $.number,
      $.operator,
      ',',
      ';',
      ':',
      $.list,
      $.array,
      $.hash,
    ),

    // The name of a parameter of a macro or of a variable, as in title="a".
    attribute: $ => prec(1, seq($.identifier, '=')),

    // The part after a dot, as in user.name or user.getName().
    member: $ => seq('.', choice($.identifier, $.call, '*', '**')),

    // A variable of FreeMarker itself, such as .now.
    special_variable: _ => token(prec(1, seq('.', choice(
      'args', 'auto_esc', 'caller_template_name', 'current_template_name',
      'data_model', 'error', 'get_optional_template', 'globals',
      'incompatible_improvements', 'lang', 'locale', 'locals', 'main',
      'main_template_name', 'namespace', 'node', 'now', 'output_encoding',
      'output_format', 'pass', 'template_name', 'time_zone',
      'url_escaping_charset', 'vars', 'version',
    )))),

    // A built-in, as in name?upper_case or x?string("yes", "no").
    built_in: $ => seq('?', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      alias(token.immediate('('), '('),
      optional($._elements),
      ')',
    ),

    list: $ => seq('(', optional($._elements), ')'),

    // A sequence, as in [1, 2], or a key, as in user["name"].
    array: $ => seq('[', optional($._elements), ']'),

    hash: $ => seq('{', optional($._elements), '}'),

    // A string, which can hold interpolations, as in "Hello ${name}".
    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /([^"\\$#]|[$#][^"\\${#])+/)),
          $._string_part,
        )),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /([^'\\$#]|[$#][^'\\${#])+/)),
          $._string_part,
        )),
        token.immediate('\''),
      ),
    ),

    _string_part: $ => choice(
      $.escape_sequence,
      alias($._string_interpolation, $.interpolation),
      token.immediate(/[$#]/),
    ),

    _string_interpolation: $ => seq(
      choice(
        alias(token.immediate('${'), '${'),
        alias(token.immediate('#{'), '#{'),
      ),
      $._elements,
      '}',
    ),

    escape_sequence: _ => token.immediate(/\\(x[0-9A-Fa-f]{1,4}|[\s\S])/),

    // A string with no escapes, such as r"C:\dir".
    raw_string: _ => token(choice(/r"[^"]*"/, /r'[^']*'/)),

    number: _ => token(/[0-9]+(\.[0-9]+)?/),

    operator: _ => token(choice(
      '=', '==', '!=', '+', '-', '*', '/', '%', '<', '<=', '&&', '||', '&',
      '|', '!', '??', '..', '..<', '..!', '..*', '->', '++', '--', '+=',
      '-=', '*=', '/=', '%=', '...', '&lt;', '&gt;', '&lt;=', '&gt;=',
      '&amp;&amp;', '\\and',
    )),

    // A \ can put a -, a . or a : in a name.
    identifier: _ => token(new RegExp(
      `([${LETTER}]|\\\\[-.:#])([${LETTER}0-9]|\\\\[-.:#])*`,
    )),
  },
});
