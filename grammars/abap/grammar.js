/**
 * @file A small grammar of ABAP
 * @license MIT
 */

// xo writes this grammar from the ABAP Keyword Documentation of SAP, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A program is a list of items:
// keywords, names, members, calls, literals, operators, periods and groups
// in parentheses or brackets. The highlight query finds the parts of a
// statement from the order of the items, such as the name after method.
//
// ABAP does not tell upper case from lower case. A keyword is a token in
// any case. Each keyword is a node keyword. The keywords that the highlight
// query uses hold an anonymous node with the name of the keyword in lower
// case, such as "class". The other keywords are one token, so that the
// parse table stays small. ABAP reserves no word, so a variable with the name
// of a keyword reads as a keyword. The list of words leaves out the words
// that a program often uses as names, such as id and text.
//
// A selector right after a name, with no space, starts a member, as in
// wa-field, ref->attribute, class=>method( ) and interface~method. A - with
// a space before it is the operator. A word after a selector is never a
// keyword. A call is a name with ( right after it, with no space.
//
// A line that has * in its first column is a comment. The token holds the
// line break before it, because a grammar with no external scanner cannot
// find a column. So a line break is an item of the grammar. A comment on the
// first line has a form with no line break. A comment that starts with " can
// come after a statement.
//
// A string template is in | and holds a node interpolation for each {}. The
// grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords that the highlight query uses.
const KEYWORDS = [
  'abstract', 'and', 'any', 'assert', 'between', 'call', 'case', 'cast',
  'catch', 'check', 'class', 'class-data', 'class-events', 'class-methods',
  'cleanup', 'cond', 'constants', 'continue', 'conv', 'corresponding',
  'create', 'data', 'default', 'deferred', 'definition', 'delete', 'do',
  'else', 'elseif', 'end-of-definition', 'endcase', 'endclass', 'enddo',
  'endform', 'endfunction', 'endif', 'endinterface', 'endloop', 'endmethod',
  'endmodule', 'endselect', 'endtry', 'endwhile', 'events', 'exact',
  'exception', 'exit', 'field-symbols', 'filter', 'final', 'for', 'form',
  'friends', 'from', 'function', 'function-pool', 'if', 'implementation',
  'in', 'include', 'inheriting', 'initial', 'insert', 'instance', 'interface',
  'interfaces', 'into', 'is', 'join', 'like', 'line', 'loop', 'method',
  'methods', 'modify', 'module', 'new', 'not', 'object', 'of', 'optional',
  'or', 'parameters', 'perform', 'private', 'program', 'protected', 'public',
  'raise', 'raising', 'range', 'read-only', 'redefinition', 'reduce', 'ref',
  'report', 'resume', 'retry', 'return', 'section', 'select',
  'select-options', 'shared', 'statics', 'switch', 'table', 'tables', 'then',
  'to', 'try', 'type', 'types', 'until', 'update', 'value', 'when', 'while',
];

// The other words of the statements.
const OTHER_KEYWORDS = [
  'add', 'adjacent', 'alias', 'aliases', 'all', 'append', 'appending', 'as',
  'ascending', 'assign', 'assigned', 'assigning', 'at', 'authority-check',
  'avg', 'back', 'background', 'base', 'begin', 'binary', 'bit-and',
  'bit-not', 'bit-or', 'bit-xor', 'bound', 'break', 'break-point', 'bt', 'by',
  'bypassing', 'byte', 'byte-co', 'byte-cs', 'ca', 'center', 'centered',
  'chain', 'change', 'changing', 'checkbox', 'class-pool', 'clear', 'client',
  'close', 'cn', 'co', 'collect', 'commit', 'communication', 'comparing',
  'components', 'compute', 'concatenate', 'condense', 'connection',
  'controls', 'convert', 'count', 'cp', 'cs', 'currency', 'cursor',
  'database', 'dataset', 'decimals', 'descending', 'describe', 'destination',
  'distinct', 'div', 'divide', 'duplicates', 'during', 'editor-call', 'empty',
  'end', 'end-of-file', 'end-of-page', 'end-of-selection', 'endat',
  'endchain', 'endexec', 'endian', 'endon', 'endprovide', 'endtestseam',
  'enum', 'eq', 'equal', 'escape', 'escaping', 'event', 'exceptions',
  'exclude', 'excluding', 'exec', 'exists', 'export', 'exporting', 'extended',
  'fetch', 'field', 'field-groups', 'field-symbol', 'fields', 'find', 'first',
  'fixed-point', 'frame', 'free', 'full', 'ge', 'generate', 'get', 'global',
  'group', 'groups', 'gt', 'handler', 'hashed', 'having', 'header', 'heading',
  'help-request', 'hide', 'hold', 'hotspot', 'ignoring', 'implemented',
  'import', 'importing', 'incl', 'increment', 'index', 'init',
  'initialization', 'inner', 'input', 'instances', 'intensified', 'invalid',
  'inverse', 'joining', 'keep', 'keeping', 'key', 'keys', 'last', 'layout',
  'le', 'leading', 'leave', 'left', 'left-justified', 'let', 'level',
  'line-count', 'line-selection', 'line-size', 'lines', 'list-processing',
  'load-of-program', 'local', 'locale', 'log-point', 'lower', 'lt', 'mapping',
  'match', 'matchcode', 'max', 'maximum', 'medium', 'memory', 'mesh',
  'message', 'message-id', 'min', 'minimum', 'mod', 'mode', 'modif', 'move',
  'move-corresponding', 'multiply', 'na', 'ne', 'nested', 'new-line',
  'new-page', 'next', 'no', 'no-display', 'no-extension', 'no-gap', 'no-gaps',
  'no-sign', 'no-zero', 'nodes', 'non-unique', 'np', 'ns', 'objects',
  'obligatory', 'occurrence', 'occurrences', 'occurs', 'off', 'offset', 'on',
  'open', 'option', 'order', 'others', 'outer', 'output', 'overlay', 'pad',
  'page', 'parameter-table', 'partially', 'pf-status', 'preferred', 'primary',
  'print', 'provide', 'pushbutton', 'put', 'radiobutton', 'ranges', 'read',
  'receive', 'receiving', 'reference', 'refresh', 'regex', 'reject',
  'replace', 'replacement', 'requested', 'reserve', 'respecting', 'results',
  'returning', 'right', 'right-justified', 'risk', 'rollback', 'rows', 'run',
  'scan', 'screen', 'scroll', 'search', 'selection', 'selection-screen',
  'selection-table', 'separated', 'set', 'shift', 'short', 'single', 'skip',
  'sort', 'sorted', 'space', 'split', 'standard', 'start',
  'start-of-selection', 'starting', 'stop', 'structure', 'style',
  'submatches', 'submit', 'subroutine', 'subscreen', 'subtract', 'sum',
  'supplied', 'supply', 'suppress', 'syntax-check', 'system-call', 'tabstrip',
  'task', 'testing', 'testseam', 'textpool', 'times', 'titlebar',
  'top-of-page', 'trailing', 'transaction', 'transfer', 'transformation',
  'translate', 'transporting', 'truncate', 'type-pool', 'type-pools', 'uline',
  'unassign', 'under', 'unicode', 'union', 'unique', 'up', 'upper',
  'user-command', 'using', 'values', 'visible', 'wait', 'warning', 'where',
  'width', 'window', 'with', 'with-heading', 'with-title', 'work', 'write',
  'xor', 'zone',
];

const SELECTORS = ['-', '->', '=>', '~'];

// A comment that starts with * in the first column.
const STAR_COMMENT = /\*[^\n]*/;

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
  name: 'abap',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
    $.pragma,
  ],

  word: $ => $.identifier,

  rules: {
    // A code block of Markdown often holds a part of a text, so a closing
    // parenthesis with no opening one is not an error at the top of the
    // text.
    program: $ => seq(
      optional(alias($._first_comment, $.comment)),
      repeat(choice($._item, '.', ')', ']', '}')),
    ),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.field_symbol,
      $.member,
      $.call,
      $.string,
      $.template,
      $.number,
      $.operator,
      $.placeholder,
      ',',
      ':',
      $.list,
      $.array,
      $._newline,
      alias($._star_comment, $.comment),
    ),

    // A word with a hyphen does not match the token identifier, so such words
    // have a token of their own.
    keyword: _ => choice(
      ...KEYWORDS.map(kw),
      anyOf(OTHER_KEYWORDS.filter(w => !w.includes('-'))),
      anyOf(OTHER_KEYWORDS.filter(w => w.includes('-'))),
    ),

    // A group in parentheses, such as a list of values or an expression.
    list: $ => seq('(', repeat($._item), ')'),

    // A group in brackets, such as the index of itab[ 1 ].
    array: $ => seq('[', repeat($._item), ']'),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      repeat($._item),
      ')',
    ),

    // A selector and the name after it, as in wa-field, me->run( ),
    // zcl_a=>create( ), if_b~c or ref->*. A name can be dynamic, as in
    // ref->(name).
    member: $ => seq(
      choice(...SELECTORS.map(s => alias(token.immediate(prec(1, s)), s))),
      choice(
        alias($._member_name, $.identifier),
        alias($._member_call, $.call),
        alias($._member_symbol, $.field_symbol),
        alias($._member_list, $.list),
        '*',
      ),
    ),

    _member_name: _ => token.immediate(
      /[A-Za-z0-9_%$][A-Za-z0-9_%$]*|\/[A-Za-z0-9_]+\/[A-Za-z0-9_]+/,
    ),

    _member_call: $ => seq(
      field('name', alias($._member_name, $.identifier)),
      token.immediate('('),
      repeat($._item),
      ')',
    ),

    _member_symbol: _ => token.immediate(/<[A-Za-z0-9_\/]+>/),

    _member_list: $ => seq(token.immediate('('), repeat($._item), ')'),

    // A field symbol, as in <row>. An operator has spaces around it.
    field_symbol: _ => /<[A-Za-z_\/%][A-Za-z0-9_\/%]*>/,

    // The type that the compiler finds, as in VALUE #( ).
    placeholder: _ => '#',

    // A text literal in single quotes or a string literal in back quotes,
    // with a doubled quote for a quote.
    string: _ => token(choice(
      /'([^'\n]|'')*'/,
      /`([^`\n]|``)*`/,
    )),

    // A string template, as in |Hello { name }|. The content has a
    // precedence above the comment, so that " in a template is not a
    // comment.
    template: $ => seq(
      '|',
      repeat(choice(
        token.immediate(prec(1, /[^|{}\\\n]+/)),
        $.escape_sequence,
        $.interpolation,
      )),
      token.immediate('|'),
    ),

    escape_sequence: _ => token.immediate(prec(1, /\\[^\n]/)),

    interpolation: $ => seq('{', repeat($._item), '}'),

    // ABAP has integers only. A number with decimals is in quotes.
    number: _ => /[0-9]+/,

    // @ comes before a variable in ABAP SQL, and ! before a name that is a
    // keyword too. The = is a node of its own in operator, so that a query can
    // find the name before it.
    operator: _ => choice(
      '=',
      token(choice(
        '+', '-', '*', '/', '**', '<>', '<', '>', '<=', '>=', '+=', '-=',
        '*=', '/=', '&&=', '?=', '&', '&&', '@', '!', '=>', '->', '~', '\\',
      )),
    ),

    _newline: _ => '\n',

    _star_comment: _ => token(seq(/\n/, STAR_COMMENT)),

    _first_comment: _ => token(STAR_COMMENT),

    // A comment from " to the end of the line. "! starts a comment of ABAP
    // Doc.
    comment: _ => /"[^\n]*/,

    // A pragma, as in ##NEEDED or ##SHADOW[X].
    pragma: _ => /##[A-Za-z0-9_]+(\[[^\]\n]*\])*/,

    // A name, which can start with a namespace, as in /ABC/NAME, or with &,
    // as in the parameter &1 of a macro. The rule comes after the rules that
    // hold keywords, because the token that comes first wins when two tokens
    // match the same text.
    identifier: _ => token(choice(
      /[A-Za-z_%$][A-Za-z0-9_%$]*/,
      /\/[A-Za-z0-9_]+\/[A-Za-z0-9_%$]+/,
      /&[1-9]/,
    )),
  },
});
