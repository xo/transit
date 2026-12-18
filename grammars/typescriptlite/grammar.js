/**
 * @file A small grammar of TypeScript and TSX, for the code blocks of Markdown
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It sits
// next to the fixture grammars typescript and tsx, which stay for the tests
// of phase 3, and it copies no grammar of another project. It has the shape
// of the grammar javascriptlite, but it does not depend on it. One grammar
// reads TypeScript and TSX.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A text is a list of items:
// keywords, names, literals, operators, function calls, property accesses
// and groups in parentheses, brackets or braces. A group holds its items in
// nodes element, one for each part between two commas. The highlight query
// finds the parts of a text from the order of the items, such as the key
// of an object before a colon.
//
// A slash starts a regular expression or it is a division, and the grammar
// tells them apart by the item before it. An operand is a name, a literal,
// this, super, a group in parentheses or brackets, a call or a property
// access. After an operand, a slash is a division. In any other place, such
// as at the start of the text or after an operator, a keyword or a closing
// brace, a slash starts a regular expression. So a / b / c holds two
// divisions, and x = /a/g holds a regular expression. The grammar does this
// with the order of its items: an operand can follow an operand, but a
// regular expression cannot, and a division can only follow an operand.
// The rules _run and _chunk below hold this order. A < is a JSX tag in the
// same places as a regular expression, and it is the operator "less than"
// after an operand.
//
// The reserved words of JavaScript are one node keyword. The words that are
// keywords only in some places, such as of, as, async, get and set, are
// identifiers, and the highlight query finds them from the item after them.
// The name after a dot is always an identifier.
//
// A function call is a name with ( right after it, with no space. So
// foo(x) is a call, and the condition in if (x) is a group.
//
// The grammar reads a type as a list of items too. An annotation after a
// colon, the type arguments in angle brackets, an interface, a type alias
// and an enum hold the same items as an expression. The highlight query
// finds the types from the order of the items, such as the name after
// interface or the name after the colon of a parameter. The < of type
// arguments comes after a name, so it is the operator "less than", and the
// > after them is the operator "greater than". The words of TypeScript that
// are not reserved, such as type, keyof and readonly, are identifiers, as of
// and as are. A < in a place where a regular expression can come starts a
// JSX tag. So the type parameters of a generic arrow function, as in
// <T>(x: T) => x, and an old type assertion, as in <T>x, read as JSX.
//
// The grammar needs no external scanner. A comment is // to the end of the
// line, or /* ... */, or a #! line. A template string holds text and
// substitutions ${ ... }, and the text of a template string and of a JSX
// element is a token with a precedence over a comment, so that a // in it
// stays text.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The reserved words of JavaScript, and the words of strict mode. this and
// super are operands, and they are in KEYWORD_OPERANDS.
const KEYWORDS = [
  'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'else', 'enum', 'export', 'extends',
  'finally', 'for', 'function', 'if', 'implements', 'import', 'in',
  'instanceof', 'interface', 'let', 'new', 'package', 'private',
  'protected', 'public', 'return', 'static', 'switch', 'throw', 'try',
  'typeof', 'var', 'void', 'while', 'with', 'yield',
];

const KEYWORD_OPERANDS = ['this', 'super'];

/**
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

module.exports = grammar({
  name: 'typescriptlite',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis, bracket or brace with no opening one is not an error at
    // the top of the text.
    program: $ => seq(
      optional($.hash_bang_line),
      optional($._items),
      repeat(seq(choice(',', ')', ']', '}'), optional($._items))),
    ),

    // A list of items. A _chunk ends in a place where a regular expression
    // can come, and a _run ends after an operand.
    _items: $ => choice(
      seq(repeat1($._chunk), optional($._run)),
      $._run,
    ),

    _chunk: $ => choice(
      $._prefix,
      seq($._run, choice($._prefix, $._infix)),
    ),

    _run: $ => seq(
      choice($.regex, $.jsx_element, $._operand),
      repeat($._operand),
    ),

    // The items that a regular expression can follow.
    _prefix: $ => choice(
      $.keyword,
      $.operator,
      $.object,
      $.decorator,
      ':',
      ';',
    ),

    // The operators that only an operand can come before.
    _infix: $ => alias(choice('/', '/=', '<'), $.operator),

    _operand: $ => choice(
      $.identifier,
      alias($._keyword_operand, $.keyword),
      $.number,
      $.string,
      $.template_string,
      $.true,
      $.false,
      $.null,
      $.list,
      $.array,
      $.call,
      $.member,
    ),

    keyword: _ => choice(...KEYWORDS),

    _keyword_operand: _ => choice(...KEYWORD_OPERANDS),

    // A group in parentheses, such as the arguments of a function.
    list: $ => seq('(', elements($), ')'),

    // A group in brackets, such as an array or an index.
    array: $ => seq('[', elements($), ']'),

    // A group in braces, such as an object or a block.
    object: $ => seq('{', elements($), '}'),

    // An element of a group is a node of its own, so that the highlight
    // query can find the first item of each element, such as the key of an
    // object.
    element: $ => $._items,

    // The name after a dot, as in a.b, a?.b and a.b(), or an index or a call
    // after ?., as in a?.[0] and a?.().
    member: $ => choice(
      seq('.', choice($.identifier, $.call)),
      seq('?.', choice($.identifier, $.call, $.list, $.array)),
    ),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    decorator: _ => /@[A-Za-z_$][A-Za-z0-9_$.]*/,

    true: _ => 'true',

    false: _ => 'false',

    null: _ => 'null',

    // A number is a decimal number with an optional exponent, a hexadecimal,
    // octal or binary integer, or a BigInt with n, with _ between digits.
    number: _ => token(choice(
      /[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9_]+)?n?/,
      /\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?/,
      /0[xX][0-9a-fA-F_]+n?/,
      /0[oO][0-7_]+n?/,
      /0[bB][01_]+n?/,
    )),

    // A string is in single or double quotes, with a backslash before a
    // quote or another escaped character. It ends at the end of the line.
    string: $ => choice(
      seq('"', repeat(choice($._double_content, $.escape_sequence)), '"'),
      seq('\'', repeat(choice($._single_content, $.escape_sequence)), '\''),
    ),

    _double_content: _ => token.immediate(prec(1, /[^"\\\n]+/)),

    _single_content: _ => token.immediate(prec(1, /[^'\\\n]+/)),

    escape_sequence: _ => token.immediate(seq('\\', choice(
      /u[0-9a-fA-F]{4}/,
      /u\{[0-9a-fA-F]+\}/,
      /x[0-9a-fA-F]{2}/,
      /[^ux]/,
    ))),

    template_string: $ => seq(
      '`',
      repeat(choice(
        $.string_fragment,
        $.escape_sequence,
        $.template_substitution,
      )),
      '`',
    ),

    // The text of a template string. A $ that does not start ${ is text.
    string_fragment: _ => token(prec(1, /([^`\\$]|\$[^`\\{$])+|\$/)),

    // The token ${ has a precedence over the text of a template string, so
    // that the $ of ${ is not text.
    template_substitution: $ => seq(
      token(prec(2, '${')),
      optional($.element),
      '}',
    ),

    // A regular expression is a slash, a pattern on one line and a slash,
    // with flags after it. A slash in a class in brackets, as in /[/]/, does
    // not end it. It cannot start with * or /, which start a comment.
    regex: $ => seq(
      '/',
      field('pattern', $.regex_pattern),
      token.immediate('/'),
      optional(field('flags', $.regex_flags)),
    ),

    regex_pattern: _ => token.immediate(prec(-1, seq(
      choice(/[^*/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/),
      repeat(choice(/[^/\\\[\n]/, /\\./, /\[([^\]\\\n]|\\.)*\]/)),
    ))),

    regex_flags: _ => token.immediate(/[a-z]+/),

    operator: _ => token(choice(
      '=', '+=', '-=', '*=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=',
      '^=', '&&=', '||=', '??=',
      '==', '===', '!=', '!==', '<=', '>', '>=', '<<', '>>', '>>>',
      '+', '-', '*', '%', '**', '++', '--', '!', '~', '&', '|', '^', '&&',
      '||', '??', '?', '=>', '...',
    )),

    // A JSX element, read leniently: the name of the closing tag need not
    // match the name of the opening tag.
    jsx_element: $ => choice(
      $.jsx_self_closing_element,
      seq(
        $.jsx_opening_element,
        repeat($._jsx_child),
        $.jsx_closing_element,
      ),
    ),

    jsx_opening_element: $ => seq(
      '<',
      optional(seq(
        field('name', $._jsx_tag_name),
        repeat($._jsx_attribute_item),
      )),
      '>',
    ),

    jsx_self_closing_element: $ => seq(
      '<',
      optional(seq(
        field('name', $._jsx_tag_name),
        repeat($._jsx_attribute_item),
      )),
      '/>',
    ),

    jsx_closing_element: $ => seq(
      '</',
      optional(field('name', $._jsx_tag_name)),
      '>',
    ),

    _jsx_attribute_item: $ => choice($.jsx_attribute, $.jsx_expression),

    jsx_attribute: $ => seq(
      field('name', alias($._jsx_name, $.attribute_name)),
      optional(seq('=', choice($.string, $.jsx_expression, $.jsx_element))),
    ),

    _jsx_tag_name: $ => alias($._jsx_name, $.tag_name),

    // A name of a tag or an attribute, such as div, Foo.Bar, aria-label or
    // xlink:href.
    _jsx_name: _ => /[A-Za-z_$][A-Za-z0-9_$]*([.:-][A-Za-z0-9_$]+)*/,

    _jsx_child: $ => choice($.jsx_text, $.jsx_element, $.jsx_expression),

    jsx_text: _ => token(prec(1, /[^{}<>\s]([^{}<>]*[^{}<>\s])?/)),

    jsx_expression: $ => seq('{', optional($.element), '}'),

    hash_bang_line: _ => /#![^\n]*/,

    // The rule comes after the rules that hold keywords, such as true,
    // because the token that comes first wins when two tokens match the
    // same text. A name of a private field starts with #.
    identifier: _ => /#?[A-Za-z_$ -￿][A-Za-z0-9_$ -￿]*/,

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});
