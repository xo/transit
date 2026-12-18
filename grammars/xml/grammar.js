/**
 * @file A small grammar of XML
 * @license MIT
 */

// xo writes this grammar from Extensible Markup Language (XML) 1.0, Fifth
// Edition, and Namespaces in XML 1.0, Third Edition, of the W3C (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// document is a list of items: start tags, end tags, empty tags, text,
// references, comments, CDATA sections, processing instructions, the XML
// declaration and the doctype. The grammar does not match a start tag with
// its end tag, so a tag that does not close is not an error.
//
// A name can have a prefix of a namespace, as in xsl:template. The
// declarations of the internal subset of a doctype, such as <!ELEMENT>, are
// lists of names, strings and punctuation, and the grammar does not read
// their structure.
//
// The grammar needs no external scanner. A regular expression reads a
// comment, a CDATA section and the text of a processing instruction.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'xml',

  extras: _ => [/\s/],

  rules: {
    document: $ => repeat($._node),

    _node: $ => choice(
      $.xml_declaration,
      $.processing_instruction,
      $.doctype,
      $.comment,
      $.cdata,
      $.start_tag,
      $.empty_tag,
      $.end_tag,
      $.entity_reference,
      $.character_reference,
      $.text,
    ),

    // <?xml version="1.0" encoding="UTF-8"?>
    xml_declaration: $ => seq('<?', 'xml', repeat($.attribute), '?>'),

    // <?target text?>
    processing_instruction: $ => seq(
      '<?',
      alias($._name, $.target),
      optional(alias(/([^?\s]|\?+[^?>\s])([^?]|\?+[^?>])*/, $.content)),
      '?>',
    ),

    doctype: $ => seq(
      '<!',
      'DOCTYPE',
      repeat(choice($.name, $.keyword, $.string)),
      optional($.internal_subset),
      '>',
    ),

    keyword: _ => choice('PUBLIC', 'SYSTEM'),

    // The declarations between [ and ] in a doctype.
    internal_subset: $ => seq(
      '[',
      repeat(choice(
        $.declaration,
        $.comment,
        $.processing_instruction,
        $.parameter_reference,
      )),
      ']',
    ),

    // A declaration of an element, of the attributes of an element, of an
    // entity or of a notation.
    declaration: $ => seq(
      '<!',
      choice('ELEMENT', 'ATTLIST', 'ENTITY', 'NOTATION'),
      repeat(choice(
        $.name,
        $.string,
        $.parameter_reference,
        $.keyword,
        // #PCDATA, #REQUIRED, #IMPLIED and #FIXED.
        alias(/#[A-Z]+/, $.keyword),
        '%',
        '(',
        ')',
        '|',
        ',',
        '*',
        '+',
        '?',
      )),
      '>',
    ),

    start_tag: $ => seq('<', $._qualified_name, repeat($.attribute), '>'),

    empty_tag: $ => seq('<', $._qualified_name, repeat($.attribute), '/>'),

    end_tag: $ => seq('</', $._qualified_name, '>'),

    // A name of a tag, with the prefix of its namespace.
    _qualified_name: $ => seq(
      optional(seq(alias($._name, $.namespace), ':')),
      alias($._name, $.tag_name),
    ),

    attribute: $ => seq(
      optional(seq(alias($._name, $.namespace), ':')),
      alias($._name, $.attribute_name),
      '=',
      $.attribute_value,
    ),

    // A value in quotes, with the references in it.
    attribute_value: $ => choice(
      seq(
        '"',
        repeat(choice(
          /[^"&<]+/,
          $.entity_reference,
          $.character_reference,
        )),
        '"',
      ),
      seq(
        '\'',
        repeat(choice(
          /[^'&<]+/,
          $.entity_reference,
          $.character_reference,
        )),
        '\'',
      ),
    ),

    // A string of a doctype or of a declaration.
    string: _ => token(choice(/"[^"]*"/, /'[^']*'/)),

    entity_reference: _ => /&([a-zA-Z0-9_.:-]|[^\x00-\x7F])+;/,

    character_reference: _ => /&#([0-9]+|x[0-9a-fA-F]+);/,

    parameter_reference: _ => /%([a-zA-Z0-9_.:-]|[^\x00-\x7F])+;/,

    name: $ => $._name,

    // A name of XML, which has no colon. The grammar reads a name that
    // starts with a digit too.
    _name: _ => /([a-zA-Z0-9_.-]|[^\x00-\x7F])+/,

    // A comment can hold --, as many tools read it.
    comment: _ => token(/<!--([^-]|-[^-]|--+[^->])*--+>/),

    cdata: _ => token(/<!\[CDATA\[([^\]]|\][^\]]|\]\]+[^\]>])*\]\]+>/),

    // The text between the tags.
    text: _ => /[^<&\s]([^<&]*[^<&\s])?/,
  },
});
