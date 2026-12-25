/**
 * @file A small grammar of COBOL, in the fixed form and in the free form
 * @license MIT
 */

// xo writes this grammar from ISO/IEC 1989 and from the manuals of the
// compilers of IBM and GnuCOBOL, for the code blocks of Markdown (D145). It
// copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each division, entry and statement. A program
// is a list of items: keywords, names, pictures, literals, operators,
// periods and groups in parentheses. The highlight query finds the parts of
// a statement from the order of the items, such as the name after perform.
//
// The grammar reads the fixed form and the free form alike. In the fixed
// form, a line that has * or / in column 7 is a comment. A code block often
// loses the spaces before its lines, so a * after zero to six spaces at the
// start of a line starts a comment too. A line can start with a sequence
// number of six digits and a space. These tokens hold the line break before
// them, because a grammar with no external scanner cannot find a column.
// So a line break is an item of the grammar. On the first line, they have a
// form with no line break. A string goes on to the next line when that line
// has - in column 7.
//
// COBOL does not tell upper case from lower case. A keyword is a token in
// any case. Each keyword is a node keyword. The keywords that the highlight
// query uses hold an anonymous node with the name of the keyword in lower
// case, such as "perform". The other keywords are one token, so that the
// parse table stays small. The names of the special registers and of the
// figurative constants are nodes constant.
//
// A name can start with a digit and can hold hyphens, as in 1000-MAIN. So
// A-1 is a name, and A - 1 is an expression.
//
// A picture comes after PIC, as in PIC S9(5)V99. A period or a comma at its
// end is not a part of it. The text of EXEC SQL is one node, up to
// END-EXEC. The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords that the highlight query uses.
const KEYWORDS = [
  'and', 'call', 'class-id', 'comp', 'comp-1', 'comp-2', 'comp-3', 'comp-4',
  'comp-5', 'binary', 'packed-decimal', 'computational', 'computational-3',
  'continue', 'copy', 'division', 'else', 'end-evaluate', 'end-if',
  'end-perform', 'end-try', 'evaluate', 'exec', 'exit', 'fd', 'finally',
  'function', 'function-id', 'go', 'goback', 'if', 'index', 'interface-id',
  'invoke', 'method-id', 'not', 'or', 'perform', 'program', 'program-id',
  'raise', 'raising', 'replace', 'return', 'returning', 'sd', 'section',
  'stop', 'then', 'thru', 'through', 'times', 'to', 'try', 'until',
  'varying', 'when', 'xor', 'catch', 'class', 'method', 'end', 'run',
];

// The other reserved words that a program often uses.
const OTHER_KEYWORDS = [
  'accept', 'access', 'add', 'address', 'advancing', 'after', 'all',
  'allocate', 'alphabet', 'alphabetic', 'alphabetic-lower',
  'alphabetic-upper', 'alphanumeric', 'alphanumeric-edited', 'also',
  'alter', 'alternate', 'any', 'are', 'area', 'areas', 'as', 'ascending',
  'assign', 'at', 'author', 'based', 'before', 'blank', 'block', 'bottom',
  'by', 'cancel', 'character', 'characters', 'close', 'collating',
  'column', 'comma', 'common', 'compute', 'configuration', 'contains',
  'content', 'converting', 'corr', 'corresponding', 'count', 'currency',
  'data', 'date', 'date-compiled', 'date-written', 'day', 'day-of-week',
  'decimal-point', 'declaratives', 'delete', 'delimited', 'delimiter',
  'depending', 'descending', 'display', 'divide', 'down', 'duplicates',
  'dynamic', 'end-accept', 'end-add', 'end-call', 'end-compute',
  'end-delete', 'end-display', 'end-divide', 'end-exec', 'end-invoke',
  'end-multiply', 'end-of-page', 'end-read', 'end-return', 'end-rewrite',
  'end-search', 'end-start', 'end-string', 'end-subtract', 'end-unstring',
  'end-write', 'end-json', 'end-xml', 'entry', 'environment', 'eop',
  'equal', 'equals', 'error', 'exception', 'extend', 'external', 'factory',
  'file', 'file-control', 'filler', 'first', 'footing', 'for', 'free',
  'from', 'generate', 'giving', 'global', 'greater', 'group',
  'identification', 'id', 'in', 'indexed', 'inherits', 'initial',
  'initialize', 'initiate', 'input', 'input-output', 'inspect',
  'installation', 'into', 'invalid', 'is', 'just', 'justified', 'key',
  'label', 'leading', 'less', 'line', 'linage', 'lines', 'linkage',
  'local-storage', 'lock', 'manual', 'merge', 'mode', 'move', 'multiply',
  'national', 'native', 'negative', 'next', 'no', 'numeric',
  'numeric-edited', 'object', 'object-computer', 'occurs', 'of', 'off',
  'omitted', 'on', 'open', 'optional', 'order', 'organization', 'other',
  'output', 'overflow', 'override', 'page', 'parse', 'pointer', 'positive',
  'procedure', 'procedures', 'proceed', 'random', 'read', 'record',
  'recording', 'records', 'recursive', 'redefines', 'reference',
  'relative', 'release', 'remainder', 'removal', 'renames', 'replacing',
  'report', 'reporting', 'repository', 'reserve', 'rewind', 'rewrite',
  'rounded', 'screen', 'search', 'security', 'select', 'sentence',
  'separate', 'sequence', 'sequential', 'set', 'sharing', 'sign', 'signed',
  'size', 'sort', 'source', 'source-computer', 'special-names', 'standard',
  'start', 'status', 'string', 'subtract', 'sum', 'suppress', 'symbolic',
  'sync', 'synchronized', 'tallying', 'terminate', 'test', 'than', 'time',
  'trailing', 'type', 'typedef', 'unit', 'unsigned', 'unstring', 'up',
  'upon', 'usage', 'use', 'using', 'value', 'values', 'with',
  'working-storage', 'write', 'yyyyddd', 'yyyymmdd',
];

const CONSTANTS = [
  'high-value', 'high-values', 'low-value', 'low-values', 'null', 'nulls',
  'quote', 'quotes', 'return-code', 'space', 'spaces', 'zero', 'zeroes',
  'zeros',
];

// The paragraphs of the identification division that hold free text.
const TEXT_PARAGRAPHS = [
  'author', 'date-compiled', 'date-written', 'installation', 'remarks',
  'security',
];

// The start of a line of the fixed form, with no line break: a comment, or
// a sequence number and the space after it. A comment of the free form, which
// starts with *>, matches too when it is at the start of a line.
const FIXED_COMMENT = choice(
  / ? ? ? ? ? ?\*[^\n]*/,
  /[ 0-9]{6}[*\/][^\n]*/,
);
const SEQUENCE = /[0-9]{6}[ \t]/;

/**
 * Returns a regular expression that matches word in any case.
 *
 * @param {string} word
 */
function anyCase(word) {
  let pattern = '';
  for (const c of word) {
    const lower = c.toLowerCase();
    const upper = c.toUpperCase();
    pattern += lower === upper ? c : `[${lower}${upper}]`;
  }
  return pattern;
}

/**
 * Returns a keyword: a token that matches word in any case, as an
 * anonymous node with the name word.
 *
 * @param {string} word
 */
function kw(word) {
  return alias(new RegExp(anyCase(word)), word);
}

/**
 * Returns one token that matches each of words in any case.
 *
 * @param {string[]} words
 */
function anyOf(words) {
  return new RegExp(words.map(anyCase).join('|'));
}

module.exports = grammar({
  name: 'cobol',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
    $.directive,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis with no opening one is not an error at the top of the
    // text.
    program: $ => seq(
      optional(choice(
        alias($._first_comment, $.comment),
        alias($._first_sequence, $.sequence_number),
      )),
      repeat(choice($._item, $._line, '.', ')')),
    ),

    // The tokens that hold a line break.
    _line: $ => choice(
      $._newline,
      alias($._fixed_comment, $.comment),
      $.sequence_number,
    ),

    _item: $ => choice(
      $.keyword,
      $.constant,
      $.boolean,
      $.identifier,
      $._picture_clause,
      $._text_paragraph,
      $._exec_sql,
      $.string,
      $.number,
      $.operator,
      ',',
      ';',
      $.list,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw), anyOf(OTHER_KEYWORDS)),

    // The figurative constants, and the special register RETURN-CODE.
    constant: _ => anyOf(CONSTANTS),

    boolean: _ => anyOf(['true', 'false']),

    // A group in parentheses, such as an index, the arguments of a
    // function or the reference modification (1:3).
    list: $ => seq('(', repeat(choice($._item, $._line)), ')'),

    // A picture. The token of IS holds the space after it and has a higher
    // precedence, so that IS is not a picture.
    _picture_clause: $ => seq(
      alias($._pic, $.keyword),
      optional(alias($._is, $.keyword)),
      $.picture,
    ),

    _pic: _ => choice(kw('pic'), kw('picture')),

    _is: _ => alias(token(prec(2, /[iI][sS][ \t]+/)), 'is'),

    picture: _ => token(prec(1,
      /[^\s.,;"'=]+([.,][^\s.,;"'=]+)*/,
    )),

    // A paragraph such as AUTHOR, with free text up to the end of the line.
    // Its token holds the period, so that the word is a name in any other
    // place.
    _text_paragraph: $ => prec.right(seq(
      alias($._text_name, $.keyword),
      optional($.comment_entry),
    )),

    _text_name: _ => token(prec(1, seq(anyOf(TEXT_PARAGRAPHS), /[ \t]*\./))),

    comment_entry: _ => /[^\s][^\n]*/,

    // The text of EXEC SQL, up to END-EXEC. EXEC CICS and the others are
    // lists of items.
    _exec_sql: $ => seq(
      alias($._exec, $.keyword),
      optional($.sql_content),
      alias($._end_exec, $.keyword),
    ),

    _exec: _ => alias(token(prec(1,
      /[eE][xX][eE][cC][ \t]+[sS][qQ][lL]/,
    )), 'exec sql'),

    sql_content: $ => repeat1(choice($._sql_word, $._line)),

    _sql_word: _ => token(/[^\s]+/),

    _end_exec: _ => alias(token(prec(2, new RegExp(anyCase('end-exec')))), 'end-exec'),

    // A string in single or double quotes, with a doubled quote for a
    // quote. A prefix can come before it, as in X"0D". The string goes on
    // to a line that has - in column 7.
    string: _ => token(seq(
      optional(/[xX]|[nN][xX]?|[zZ]|[gG]|[bB][xX]?|[hH]|[uU]/),
      choice(
        /"([^"\n]|""|\n[ 0-9]{6}-[ \t]*")*"/,
        /'([^'\n]|''|\n[ 0-9]{6}-[ \t]*')*'/,
      ),
    )),

    number: _ => token(choice(
      /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
    )),

    // == starts and ends a text of REPLACING. : is in (1:3), and :: is in
    // the names of an object.
    operator: _ => token(choice(
      '+', '-', '*', '/', '**', '=', '<', '>', '<=', '>=', '<>', '&', '==',
      ':', '::',
    )),

    _newline: _ => '\n',

    // A comment of the fixed form, with the line break before it.
    _fixed_comment: _ => token(seq(/\n/, FIXED_COMMENT)),

    _first_comment: _ => token(FIXED_COMMENT),

    // The sequence number of a line of the fixed form, in columns 1 to 6.
    sequence_number: _ => token(seq(/\n/, SEQUENCE)),

    _first_sequence: _ => token(SEQUENCE),

    // A comment of the free form, which can come after a statement too.
    comment: _ => /\*>[^\n]*/,

    // A directive of the compiler, as in >>SOURCE FORMAT FREE or $SET.
    directive: _ => token(choice(
      />>[^\n]*/,
      /\$[sS][eE][tT][^\n]*/,
    )),

    // The rule comes after the rules that hold keywords, because the token
    // that comes first wins when two tokens match the same text. A name
    // holds at least one letter and does not end with a hyphen.
    identifier: _ => /([0-9]+[_-]*)*[A-Za-z@#$]([A-Za-z0-9@#$]|[_-]+[A-Za-z0-9@#$])*/,
  },
});
