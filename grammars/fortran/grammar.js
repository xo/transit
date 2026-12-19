/**
 * @file A small grammar of Fortran, in the fixed form and in the free form
 * @license MIT
 */

// xo writes this grammar from the standard Fortran 2023 and from the
// manuals of FORTRAN 77, for the code blocks of Markdown (D145). It copies
// no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It
// does not read the form of each statement. A file is a list of lines, and
// a line is a list of items: keywords, names, components, calls, literals,
// operators and groups in parentheses or brackets. The highlight query
// finds the parts of a statement from the order of the items, such as the
// name after subroutine.
//
// The grammar reads the fixed form and the free form alike. A line that
// starts with C, c or * in its first column is a comment of the fixed form,
// as in "C     a comment", but not when the C is the start of a name or of
// a statement, as in "call f" or "c = 1". A & goes on to the next line, and
// a label of a statement is a number. A line break in a group, after a &,
// is white space.
//
// A keyword is a token in any case, as in Fortran. Each keyword is a node
// keyword, which holds an anonymous node with the name of the keyword in
// lower case, such as "subroutine". The token identifier is the word of the
// grammar, so a word of the list of keywords is always a keyword. The list
// leaves out the names of the intrinsic functions, such as len and size,
// and words that a program often uses as names, such as data and value.
// .true. and .false. are nodes boolean.
//
// A call is a name with ( right after it, with no space. A group holds its
// items in nodes element, one for each part between two commas, so that an
// anchor of a query can find the first item of a part.
//
// A comment is ! to the end of the line. A line that starts with # is a
// directive of the preprocessor, as in #include. A string is in single or
// double quotes, with a doubled quote for a quote. The grammar needs no
// external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'abstract', 'allocatable', 'allocate', 'assign', 'associate',
  'asynchronous', 'backspace', 'bind', 'block', 'call', 'case', 'character',
  'class', 'close', 'codimension', 'common', 'complex', 'concurrent',
  'contains', 'contiguous', 'continue', 'critical', 'cycle', 'deallocate',
  'default', 'deferred', 'dimension', 'do', 'double', 'elemental', 'else',
  'elseif', 'elsewhere', 'end', 'endassociate', 'endblock', 'enddo',
  'endfile', 'endforall', 'endfunction', 'endif', 'endinterface',
  'endmodule', 'endprocedure', 'endprogram', 'endselect', 'endsubmodule',
  'endsubroutine', 'endtype', 'endwhere', 'entry', 'enum', 'enumerator',
  'equivalence', 'exit', 'extends', 'external', 'flush', 'forall', 'format',
  'function', 'generic', 'go', 'goto', 'if', 'implicit', 'import', 'impure',
  'in', 'include', 'inout', 'inquire', 'integer', 'intent', 'interface',
  'intrinsic', 'logical', 'module', 'namelist', 'none', 'non_overridable',
  'nopass', 'nullify', 'only', 'open', 'optional', 'out', 'parameter',
  'pass', 'pause', 'pointer', 'precision', 'print', 'private', 'procedure',
  'program', 'protected', 'public', 'pure', 'read', 'real', 'recursive',
  'result', 'return', 'rewind', 'save', 'select', 'sequence', 'stop',
  'submodule', 'subroutine', 'sync', 'target', 'then', 'to', 'type', 'use',
  'volatile', 'wait', 'where', 'while', 'write',
];

// A comment of the fixed form, from its first column to the end of the
// line.
const FIXED_COMMENT = choice(
  /\*[^\n]*/,
  /[cC][ \t]+[^=(%\s][^\n]*/,
  /[cC][^A-Za-z0-9_=(%\s][^\n]*/,
);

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
 * Returns the elements of a group, with a comma between two of them. An
 * element can be empty.
 *
 * @param {GrammarSymbols<string>} $
 */
function elements($) {
  return seq(optional($.element), repeat(seq(',', optional($.element))));
}

module.exports = grammar({
  name: 'fortran',

  extras: $ => [
    /[ \t\r\f]/,
    $.comment,
    $.preproc,
    $.continuation,
  ],

  word: $ => $.identifier,

  rules: {
    // A comment of the fixed form is a line of its own. It holds the line
    // break before it, so that it can only start in the first column.
    source_file: $ => seq(
      optional(alias($._first_comment, $.comment)),
      repeat(choice(
        $._item,
        ',',
        ';',
        $._newline,
        alias($._fixed_comment, $.comment),
      )),
    ),

    _item: $ => choice(
      $.keyword,
      $.identifier,
      $.component,
      $.call,
      $.string,
      $.number,
      $.boolean,
      $.operator,
      $.list,
      $.array,
    ),

    keyword: _ => choice(...KEYWORDS.map(kw)),

    // A group in parentheses, such as the arguments of a call or an index.
    list: $ => seq('(', elements($), ')'),

    // An array constructor in brackets or in (/ and /).
    array: $ => choice(
      seq('[', elements($), ']'),
      seq('(/', elements($), '/)'),
    ),

    // A line break in a group is white space.
    element: $ => repeat1(choice(
      $._item,
      $._newline,
      alias($._fixed_comment, $.comment),
    )),

    // The name of a component after %, as in p%x or p%area().
    component: $ => seq('%', choice($.identifier, $.call)),

    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      elements($),
      ')',
    ),

    // A string in single or double quotes, with a doubled quote for a
    // quote. A kind can come before it, as in ucs4_'x'.
    string: _ => token(choice(
      /'([^'\n]|'')*'/,
      /"([^"\n]|"")*"/,
    )),

    // An integer or a real, with an exponent and a kind, as in 1.5d0 or
    // 1.0_dp, or a number in base 2, 8 or 16, as in Z'FF'.
    number: _ => token(choice(
      /[0-9]+(\.[0-9]*)?([eEdDqQ][+-]?[0-9]+)?(_[A-Za-z0-9_]+)?/,
      /\.[0-9]+([eEdDqQ][+-]?[0-9]+)?(_[A-Za-z0-9_]+)?/,
      /[bB]'[01]+'|[oO]'[0-7]+'|[zZ]'[0-9a-fA-F]+'/,
    )),

    boolean: _ => token(choice(
      /\.[tT][rR][uU][eE]\.(_[A-Za-z0-9_]+)?/,
      /\.[fF][aA][lL][sS][eE]\.(_[A-Za-z0-9_]+)?/,
    )),

    // An operator, and a dotted operator such as .and. or .eq.
    operator: _ => token(choice(
      '+', '-', '*', '/', '**', '//', '=', '==', '/=', '<', '>', '<=', '>=',
      '=>', ':', '::',
      /\.[A-Za-z]+\./,
    )),

    _newline: _ => '\n',

    // A & goes on to the next line.
    continuation: _ => '&',

    // A directive of the preprocessor, such as #include or #ifdef.
    preproc: _ => /#[^\n]*/,

    // A comment of the fixed form is a line that starts with *, or with C
    // or c and a character that cannot come after the name c, as in
    // "C     a comment" but not in "c = 1". The rules come before the rule
    // identifier, so that they win over a name of the same length.
    _fixed_comment: _ => token(seq(/\n/, FIXED_COMMENT)),

    // A comment of the fixed form on the first line has no line break
    // before it.
    _first_comment: _ => token(FIXED_COMMENT),

    comment: _ => /![^\n]*/,

    // The rule comes after the rules that hold keywords, such as boolean,
    // because the token that comes first wins when two tokens match the
    // same text.
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,
  },
});
