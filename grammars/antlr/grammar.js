/**
 * @file A small grammar of ANTLR
 * @license MIT
 */

// xo writes this grammar from the documentation of ANTLR 4, with the common
// forms of ANTLR 3, for the code blocks of Markdown (D145). It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each alternative. A file is a list of items:
// keywords, names of rules and tokens, literals, sets of characters,
// actions, operators and the punctuation. Parentheses do not make a group,
// so a part of a rule has no error. A line break is white space.
//
// A rule goes on to its semicolon. The name at its start is a node
// rule_name, so the highlight query tells a definition from a reference. A
// name that starts with a small letter is a node rule_ref, and a name that
// starts with a capital letter is a node token_ref.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "grammar". The commands of a lexer rule,
// such as skip, are names, and the highlight query finds them after ->.
//
// The braces after options, tokens and channels are a node block. Any other
// braces are an action, which holds code of the target language. The
// grammar reads the code as balanced braces, and it skips the braces in a
// string or in a comment. The content is a node action_content, which the
// injection query gives to the language that the option language names.
//
// A bracket after the name of a parser rule or after returns, locals or
// catch opens a node arguments. Any other bracket opens a node char_set.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'antlr',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.rule_ref,

  rules: {
    // The last statement can have no semicolon, because a code block of
    // Markdown often holds a part of a rule.
    source_file: $ => seq(
      repeat(choice(
        $.block,
        $._named_action,
        $._handler,
        seq(optional($._statement), ';'),
      )),
      optional($._statement),
    ),

    // A statement starts with a keyword, as in grammar A, with the name of
    // a rule, or with any other item of a part of a rule.
    _statement: $ => choice(
      seq(
        repeat1($.keyword),
        optional($._rule),
      ),
      $._rule,
    ),

    _rule: $ => seq(
      choice($._rule_head, $._mark),
      repeat($._item),
    ),

    // A bracket after the name opens the arguments of the rule.
    _rule_head: $ => choice(
      prec(1, seq($.rule_name, $.arguments)),
      $.rule_name,
    ),

    rule_name: $ => choice($._name, $.token_ref),

    // The word options, tokens or channels is a name when no brace comes
    // after it.
    _name: $ => choice(
      $.rule_ref,
      alias($._block_word, $.rule_ref),
    ),

    _item: $ => choice(
      $.block,
      $._mark,
      // The name of an action in a rule follows, as in @init {...}.
      '@',
      $.keyword,
      prec(1, seq(
        choice($._name, alias($._argument_word, $.keyword)),
        $.arguments,
      )),
      $._name,
      alias($._argument_word, $.keyword),
      $.token_ref,
    ),

    // The items that are not a name.
    _mark: $ => choice(
      $.string,
      $.char_set,
      $.action,
      $.variable,
      $.number,
      $.label,
      $.operator,
      '::',
      ':',
      ',',
      '(',
      ')',
    ),

    keyword: _ => choice(
      'fragment', 'grammar', 'import', 'lexer', 'mode', 'parser', 'private',
      'protected', 'public', 'throws',
    ),

    _argument_word: _ => choice('locals', 'returns'),

    // The options, the tokens or the channels of a grammar or of a rule.
    block: $ => prec(1, seq(
      alias($._block_word, $.keyword),
      '{',
      repeat(choice(
        $.rule_ref,
        $.token_ref,
        $.string,
        $.number,
        $.operator,
        $.keyword,
        ',',
        ';',
        '::',
      )),
      '}',
    )),

    _block_word: _ => choice('channels', 'options', 'tokens'),

    // An action with a name before the first rule, as in @header {...} or
    // @parser::members {...}.
    _named_action: $ => seq(
      '@',
      $._action_name,
      optional(seq('::', $._action_name)),
      $.action,
    ),

    _action_name: $ => choice($.rule_ref, $.keyword),

    // The handlers after a rule, as in catch [E e] {...}.
    _handler: $ => choice(
      seq(alias('catch', $.keyword), $.arguments, $.action),
      seq(alias('finally', $.keyword), $.action),
    ),

    // The declarations or the values in brackets, as in returns [int x].
    arguments: $ => seq(
      '[',
      optional($.argument_content),
      ']',
    ),

    argument_content: $ => repeat1($._argument_part),

    _argument_part: $ => choice(
      token.immediate(prec(1, /[^\[\]"']+/)),
      token.immediate(prec(2, /"([^"\\\n]|\\[^\n])*"/)),
      token.immediate(prec(2, /'([^'\\\n]|\\[^\n])*'/)),
      token.immediate(prec(1, /["']/)),
      seq(
        token.immediate(prec(1, '[')),
        repeat($._argument_part),
        token.immediate(prec(1, ']')),
      ),
    ),

    // A set of characters of a lexer rule, as in [a-zA-Z_].
    char_set: $ => seq(
      '[',
      repeat(choice(
        token.immediate(prec(1, /[^\]\\\n]+/)),
        $.escape_sequence,
      )),
      token.immediate(prec(1, ']')),
    ),

    action: $ => seq(
      '{',
      optional($.action_content),
      '}',
    ),

    action_content: $ => repeat1($._action_part),

    // The parts of an action are tokens with no name, so that the content
    // is one text for the injection. A quote that does not close on its
    // line is text, as in a comment of Python.
    _action_part: $ => choice(
      token.immediate(prec(1, /[^{}"'\/]+/)),
      token.immediate(prec(2, /"([^"\\\n]|\\[^\n])*"/)),
      token.immediate(prec(2, /'([^'\\\n]|\\[^\n])*'/)),
      token.immediate(prec(2, /\/\/[^\n]*/)),
      token.immediate(prec(2, /\/\*[^*]*\*+([^\/*][^*]*\*+)*\//)),
      token.immediate(prec(1, /["'\/]/)),
      seq(
        token.immediate(prec(1, '{')),
        repeat($._action_part),
        token.immediate(prec(1, '}')),
      ),
    ),

    // A literal in single quotes, or in double quotes in ANTLR 3. The
    // content has a precedence above the comment, so that // in a literal
    // is not a comment.
    string: $ => choice(
      seq(
        '\'',
        repeat(choice(
          token.immediate(prec(1, /[^'\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('\''),
      ),
      seq(
        '"',
        repeat(choice(
          token.immediate(prec(1, /[^"\\\n]+/)),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
    ),

    escape_sequence: _ => token.immediate(prec(1, choice(
      /\\u[0-9a-fA-F]{4}/,
      /\\u\{[0-9a-fA-F]+\}/,
      /\\[pP]\{[^}\n]*\}/,
      /\\[^\n]/,
    ))),

    // The name of an alternative, as in # Add.
    label: $ => seq('#', choice($.rule_ref, $.token_ref)),

    // A reference in a rewrite of ANTLR 3, as in -> ^(PLUS $a $b).
    variable: _ => /\$[A-Za-z_][A-Za-z0-9_]*/,

    number: _ => /[0-9]+/,

    operator: _ => choice(
      '->', '=>', '=', '+=', '|', '?', '*', '+', '~', '.', '..', '...', '<',
      '>', '!', '^', '-', '/', '&&',
    ),

    // A name can hold letters of any script.
    rule_ref: _ => /[a-z_\u00DF-\u00F6\u00F8-\u00FF][A-Za-z0-9_\u00B7-\u1FFF\u3040-\uD7FF]*/,

    token_ref: _ => /[A-Z\u00C0-\u00D6\u00D8-\u00DE][A-Za-z0-9_\u00B7-\u1FFF\u3040-\uD7FF]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
