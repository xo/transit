// The external scanner of the usql grammar (D101, D102, D108, D112, D128,
// D130, D131, D134, D138, D139, D140, D141, D142, D144).
//
// The scanner reads every token of the grammar. It finds the end of a
// statement, the strings, the dollar quotes, the comments and the depth of
// the parentheses. It splits the name of a meta command into its base name
// and its modifiers, with the commands of usql. It ends the arguments of a
// meta command at the end of the line or at the next backslash outside
// quotes. The client lexer of PostgreSQL, src/bin/psql/psqlscan.l, is the
// reference for the rules. U+FEFF, the byte order mark, is white space
// outside a string, a quoted identifier, a dollar quote and a comment, so
// no token starts or ends with it there (D141).
//
// The scanner tells the contexts apart by the valid tokens. COMMAND_END is
// valid only inside the arguments of a meta command, the option tokens only
// inside a list of options, and VARIABLE_NAME only after the sigil of a
// variable. Everywhere else, the text is SQL.
//
// The options of the dialect change some tokens. USQL_OPTIONS gives them as
// a set of the flags below. A build can set it, as the test module does
// with -DUSQL_OPTIONS=<n>, to build the scanner of other options. With
// USQL_DASH_COMMENTS, -- starts a comment to the end of the line. Without
// it, -- is text, as in the relationship (a)--(b) of Cypher (D139). With
// USQL_BRACKETS, a name in square brackets, as [a b] of SQL Server and
// SQLite, is a quoted identifier (D140). Without it, [ is text, as in
// a[1] of PostgreSQL. With USQL_BACKSLASH_ESCAPES, a backslash escapes the
// next character in a string in single quotes and in a name in double
// quotes, as in MySQL (D142). Without it, a backslash in such a string or
// name is text, and only a doubled quote escapes a quote. A string of the
// form E'...' of PostgreSQL keeps the backslash escapes without it. The E
// must start a word, as xestart of psqlscan.l.
//
// With USQL_BEGIN_END_BLOCKS, the scanner keeps a stored program in one
// statement (D112). It reads the words of the SQL text, outside strings,
// quoted identifiers and comments. After CREATE ... PROCEDURE, FUNCTION,
// TRIGGER or EVENT, it counts BEGIN and END, and a ; inside the body does
// not end the statement. EXECUTE BLOCK of Firebird and DO BEGIN of SAP HANA
// at the start of a statement open a block too (D130). A ; in the
// declarations of EXECUTE BLOCK before its BEGIN does not end the statement.
// WITH FUNCTION of Trino at the start of a statement opens a block for the
// body of each routine that it defines (D134). The statement ends at the ;
// after the query that follows the routines.
//
// With USQL_BEGIN_END_BLOCKS, the scanner also keeps a package spec, a
// package body and a type body of PL/SQL in one statement (D144). After
// CREATE ... PACKAGE [BODY] or TYPE BODY and the name, IS or AS starts the
// unit. A ; in the unit does not end the statement. A FUNCTION or a
// PROCEDURE in the unit starts a subprogram. A ; ends its header in a
// package spec, and IS or AS starts its declarations in a body. The scanner
// counts the subprograms that wait for their BEGIN. A BEGIN with no such
// subprogram starts the part of a package body that runs when the package
// loads. The END of a subprogram returns to the unit. An END in the unit
// outside a block, or the END of the part that runs when the package
// loads, ends the unit, and the statement ends at the ; after it.
//
// With USQL_BATCHES, it keeps a
// batch of CQL in one statement. After BEGIN [UNLOGGED | COUNTER] BATCH at
// the start of a statement, a ; does not end the statement until APPLY
// BATCH. The words that it reads are in keywords below.
//
// With USQL_ANONYMOUS_BLOCKS, the scanner keeps an anonymous block of
// PL/SQL in one statement (D128). A statement that starts with BEGIN or
// DECLARE is a block. The scanner counts BEGIN and END as it does for a
// stored program. Every BEGIN in the block starts a block, but a BEGIN that
// a ;, WORK or TRANSACTION follows does not (D131). The statement ends at
// the ; after the END of the outer BEGIN. A line with only / is the text of
// the statement, as it is in psql (D138).
//
// After a colon and a quote, the scanner must read the name and the closing
// quote before it knows whether the colon starts a variable, as :'name', or
// is text before a string, as :'a b'. A token cannot end before a character
// that the scanner read for it, so the scanner first returns VARIABLE_CHECK,
// a token with no characters, and keeps what it found for the next token.

#include "tree_sitter/alloc.h"
#include "tree_sitter/parser.h"

#include <stdbool.h>
#include <stdint.h>
#include <string.h>

// The flags of the options of a dialect. They are the fields of the type
// Options of the Go package, in the same order.
#define USQL_DOLLAR_QUOTES 1   // $tag$ ... $tag$ is a string
#define USQL_BLOCK_COMMENTS 2  // /* ... */ is a comment
#define USQL_SLASH_COMMENTS 4  // // starts a comment
#define USQL_HASH_COMMENTS 8   // # starts a comment
#define USQL_BACKTICKS 16      // `...` is a quoted identifier
#define USQL_BEGIN_END_BLOCKS 32 // BEGIN ... END of a stored program is in one statement
#define USQL_ANONYMOUS_BLOCKS 64 // an anonymous block of PL/SQL is in one statement
#define USQL_BATCHES 128         // BEGIN BATCH ... APPLY BATCH of CQL is in one statement
#define USQL_DASH_COMMENTS 256   // -- starts a comment
#define USQL_BRACKETS 512        // [...] is a quoted identifier
#define USQL_BACKSLASH_ESCAPES 1024 // a backslash escapes in '...' and "..."
#define USQL_NESTED_COMMENTS 2048   // a /* ... */ can hold another one

// The options of the scanner. The default is dollar quotes, block
// comments, dash comments and backslash escapes. The upstream tool and the
// golden harness build the scanner with the default.
#ifndef USQL_OPTIONS
#define USQL_OPTIONS (USQL_DOLLAR_QUOTES | USQL_BLOCK_COMMENTS | USQL_DASH_COMMENTS | USQL_BACKSLASH_ESCAPES)
#endif

// The external tokens, in the order of externals in grammar.js.
enum TokenType {
  SQL_TEXT,
  STRING,
  QUOTED_IDENTIFIER,
  DOLLAR_STRING,
  COMMENT,
  SEMICOLON,
  BACKSLASH,
  BACKSLASH_OPTIONS,
  COMMAND_BASE,
  SHELL_COMMAND_NAME,
  SEPARATOR_COMMAND_NAME,
  MODIFIER,
  COMMAND_END,
  WORD,
  PIPE,
  SHELL_COMMAND,
  BACKTICK_OPEN,
  BACKTICK_TEXT,
  BACKTICK_CLOSE,
  OPTION_OPEN,
  OPTION_CLOSE,
  OPTION_EQUALS,
  OPTION_WORD,
  SIGIL_PLAIN,
  SIGIL_SINGLE_QUOTE,
  SIGIL_DOUBLE_QUOTE,
  SIGIL_BRACE,
  VARIABLE_NAME,
  CLOSE_SINGLE_QUOTE,
  CLOSE_DOUBLE_QUOTE,
  CLOSE_BRACE,
  VARIABLE_CHECK,
  ERROR_SENTINEL,
};

// The context of a text token: SQL, an argument of a meta command, or a
// word in a list of options.
enum Context {
  CONTEXT_SQL,
  CONTEXT_ARGUMENT,
  CONTEXT_OPTION,
};

// The longest command name that the scanner splits. A longer name is not a
// command of usql, so it is one whole name.
#define MAX_NAME_LENGTH 32

// The longest tag of a dollar quote, as usql allows it.
#define MAX_TAG_LENGTH 128

// The longest keyword that the scanner reads in SQL text.
#define MAX_WORD_LENGTH 16

// U+FEFF, the byte order mark. Outside a string, a quoted identifier, a
// dollar quote and a comment, it is white space (D141).
#define BYTE_ORDER_MARK 0xFEFF

// The number of bytes that tree_sitter_usql_external_scanner_serialize
// writes.
#define SERIALIZED_SIZE 15

// Block is the part of a statement that the scanner is in, with the option
// USQL_BEGIN_END_BLOCKS, USQL_ANONYMOUS_BLOCKS or USQL_BATCHES.
enum Block {
  // BLOCK_START is before the first word of the statement.
  BLOCK_START,
  // BLOCK_NONE is a statement that is not a stored program, or the rest of
  // a stored program after the END of its body.
  BLOCK_NONE,
  // BLOCK_CREATE is after CREATE, before the kind of the object.
  BLOCK_CREATE,
  // BLOCK_DEFINER is after DEFINER in BLOCK_CREATE, where a word can name
  // the user.
  BLOCK_DEFINER,
  // BLOCK_HEADER is after PROCEDURE or FUNCTION, where IS or AS can start
  // the declarations of PL/SQL.
  BLOCK_HEADER,
  // BLOCK_ROUTINE is in a stored program before its BEGIN. A ; ends the
  // statement.
  BLOCK_ROUTINE,
  // BLOCK_DECLARE is in the declarations of a stored program or of an
  // anonymous block before its BEGIN. A ; does not end the statement.
  BLOCK_DECLARE,
  // BLOCK_BODY is inside the body, from BEGIN to its END.
  BLOCK_BODY,
  // BLOCK_BATCH_START is after BEGIN at the start of a statement, with
  // USQL_BATCHES, where UNLOGGED, COUNTER or BATCH can come next.
  BLOCK_BATCH_START,
  // BLOCK_BATCH is inside a batch, from BEGIN ... BATCH to APPLY BATCH. A ;
  // does not end the statement.
  BLOCK_BATCH,
  // BLOCK_WITH is in a statement that starts with WITH FUNCTION, outside
  // the body of a routine and before the query. BEGIN opens the body of a
  // routine, and a ; ends the statement.
  BLOCK_WITH,
  // BLOCK_PACKAGE is after PACKAGE in BLOCK_CREATE, where BODY or the name
  // of the package comes next.
  BLOCK_PACKAGE,
  // BLOCK_TYPE is after TYPE in BLOCK_CREATE, where BODY starts a type
  // body. Another word or a quoted identifier names a type that is not a
  // type body.
  BLOCK_TYPE,
  // BLOCK_UNIT_NAME is after PACKAGE BODY or TYPE BODY, before the name. IS
  // or AS here shows that BODY was the name of the object, so the
  // statement is not a unit.
  BLOCK_UNIT_NAME,
  // BLOCK_UNIT is after the name of a package or a type body, where IS or
  // AS starts the unit. A ; ends the statement.
  BLOCK_UNIT,
  // BLOCK_UNIT_DECLARE is in a package or a type body, outside the blocks
  // of its body. A ; does not end the statement, and END ends the unit.
  BLOCK_UNIT_DECLARE,
  // BLOCK_SUBPROGRAM is in the header of a function or a procedure of a
  // package or a type body, before its IS or AS. A ; ends the header and
  // not the statement.
  BLOCK_SUBPROGRAM,
};

// Unit is the part of a package or a type body that the scanner is in,
// with USQL_BEGIN_END_BLOCKS. It tells what comes after the END that
// closes the outer block of the body.
enum Unit {
  // UNIT_NONE is a statement that is not a package or a type body.
  UNIT_NONE,
  // UNIT_DECLARE is in the unit, outside a block of the body or in a CASE
  // of the declarations. The END of the CASE returns to the declarations.
  UNIT_DECLARE,
  // UNIT_SUBPROGRAM is in the body of a subprogram. Its END returns to the
  // declarations of the unit.
  UNIT_SUBPROGRAM,
  // UNIT_INIT is in the part of a package body that runs when the package
  // loads. Its END ends the unit.
  UNIT_INIT,
};

// Pending is a word whose meaning depends on the next word.
enum Pending {
  PENDING_NONE,
  // PENDING_BEGIN is after BEGIN, which starts a transaction when WORK,
  // TRANSACTION, TRAN, DISTRIBUTED or ; comes next, and else a block. In an
  // anonymous block, it starts a transaction only when WORK, TRANSACTION or
  // ; comes next.
  PENDING_BEGIN,
  // PENDING_END is after END, which ends a statement when IF, LOOP, WHILE
  // or REPEAT comes next, and else a block.
  PENDING_END,
  // PENDING_AS is after IS or AS in BLOCK_HEADER, which starts declarations
  // when a word that does not start a statement comes next.
  PENDING_AS,
  // PENDING_APPLY is after APPLY in BLOCK_BATCH, which ends the batch when
  // BATCH comes next.
  PENDING_APPLY,
  // PENDING_EXECUTE is after EXECUTE at the start of a statement, with
  // USQL_BEGIN_END_BLOCKS, which starts the declarations of a block when
  // BLOCK comes next.
  PENDING_EXECUTE,
  // PENDING_DO is after DO at the start of a statement, with
  // USQL_BEGIN_END_BLOCKS, which opens a block when BEGIN comes next.
  PENDING_DO,
  // PENDING_WITH is after WITH at the start of a statement, with
  // USQL_BEGIN_END_BLOCKS, which starts the routines of a query when
  // FUNCTION comes next.
  PENDING_WITH,
  // PENDING_SUBPROGRAM is after IS or AS in BLOCK_SUBPROGRAM. The
  // subprogram has no BEGIN when LANGUAGE or EXTERNAL comes next.
  PENDING_SUBPROGRAM,
};

// Variable is what the scanner found after a colon and a quote, which
// VARIABLE_CHECK keeps for the next token.
enum Variable {
  // VARIABLE_UNKNOWN is before VARIABLE_CHECK.
  VARIABLE_UNKNOWN,
  // VARIABLE_QUOTED is a name and a closing quote, so the colon and the
  // quote are the sigil of a variable.
  VARIABLE_QUOTED,
  // VARIABLE_TEXT is no name or no closing quote, so the colon is text, as
  // psql reads it, and the quote starts a string or a quoted identifier.
  VARIABLE_TEXT,
};

// Keyword is a word that the scanner reads in SQL text, or KW_NONE for any
// other word. The order is the order of keywords.
enum Keyword {
  KW_NONE,
  KW_AGGREGATE,
  KW_ALTER,
  KW_APPLY,
  KW_AS,
  KW_BATCH,
  KW_BEGIN,
  KW_BLOCK,
  KW_BODY,
  KW_CALL,
  KW_CASE,
  KW_CATCH,
  KW_CONSTRAINT,
  KW_COUNTER,
  KW_CREATE,
  KW_DECLARE,
  KW_DEFINER,
  KW_DELETE,
  KW_DISTRIBUTED,
  KW_DO,
  KW_EDITIONABLE,
  KW_END,
  KW_EVENT,
  KW_EXEC,
  KW_EXECUTE,
  KW_EXTERNAL,
  KW_FUNCTION,
  KW_IF,
  KW_INSERT,
  KW_IS,
  KW_LANGUAGE,
  KW_LOOP,
  KW_MERGE,
  KW_NONEDITIONABLE,
  KW_OR,
  KW_PACKAGE,
  KW_PRINT,
  KW_PROC,
  KW_PROCEDURE,
  KW_REPEAT,
  KW_REPLACE,
  KW_RETURN,
  KW_SELECT,
  KW_SET,
  KW_TEMP,
  KW_TEMPORARY,
  KW_TRAN,
  KW_TRANSACTION,
  KW_TRIGGER,
  KW_TRY,
  KW_TYPE,
  KW_UNLOGGED,
  KW_UPDATE,
  KW_VALUES,
  KW_WHILE,
  KW_WITH,
  KW_WORK,
};

// keywords holds the text of each Keyword, in lower case.
static const char *const keywords[] = {
    "", "aggregate", "alter", "apply", "as", "batch",
    "begin", "block", "body", "call", "case", "catch", "constraint",
    "counter", "create", "declare", "definer", "delete", "distributed",
    "do", "editionable", "end", "event", "exec", "execute",
    "external", "function",
    "if", "insert", "is", "language", "loop", "merge",
    "noneditionable", "or", "package", "print", "proc", "procedure", "repeat",
    "replace", "return", "select", "set", "temp", "temporary",
    "tran", "transaction", "trigger", "try", "type", "unlogged", "update",
    "values", "while", "with", "work",
};

// Word is the word of SQL text that the scanner reads, in lower case.
typedef struct {
  // text holds the first MAX_WORD_LENGTH characters of the word. A
  // character that is not ASCII is 1.
  char text[MAX_WORD_LENGTH];
  // n is the length of the word, or MAX_WORD_LENGTH + 1 for a longer word.
  unsigned n;
  // spoiled is true for a word right after ., @, $, # or [, which is a name
  // and not a keyword.
  bool spoiled;
} Word;

// Scanner is the state of the scanner.
typedef struct {
  // depth is the depth of the parentheses in the statement.
  uint32_t depth;
  // base is the length of the base name of the meta command that
  // BACKSLASH starts, which COMMAND_BASE reads, or 0 when the name is one
  // whole name.
  uint8_t base;
  // command is 1 from the name of a meta command to its COMMAND_END. It
  // makes COMMAND_END, which reads no character, change the state.
  uint8_t command;
  // block is the enum Block of the statement, pending its enum Pending, and
  // level the number of blocks of the body that are open. anonymous is 1 in
  // a statement that starts with BEGIN or DECLARE, with
  // USQL_ANONYMOUS_BLOCKS. routines is 1 in a statement that starts with
  // WITH FUNCTION, with USQL_BEGIN_END_BLOCKS. unit is the enum Unit of a
  // package or a type body, and subprograms the number of its subprograms
  // that wait for their BEGIN. They stay 0 without USQL_BEGIN_END_BLOCKS,
  // USQL_ANONYMOUS_BLOCKS and USQL_BATCHES.
  uint8_t block;
  uint8_t pending;
  uint8_t level;
  uint8_t anonymous;
  uint8_t routines;
  uint8_t unit;
  uint8_t subprograms;
  // variable is the enum Variable that VARIABLE_CHECK found for the next
  // token.
  uint8_t variable;
  // escapes is 1 when the string of the next token has the form E'...',
  // without USQL_BACKSLASH_ESCAPES, so that a backslash escapes in it.
  uint8_t escapes;
} Scanner;

// Command is a meta command of usql, from metacmd/descs.go of usql.
typedef struct {
  // base is the base name, without the backslash.
  const char *base;
  // classes holds the letters that can follow the base name in any order,
  // each once, before the modifiers.
  const char *classes;
  // modifiers holds the letters that can follow the base name, each once,
  // in their order.
  const char *modifiers;
  // options is true when the command takes a list of options in
  // parentheses.
  bool options;
} Command;

// commands holds the meta commands of usql. A name in brackets in
// metacmd/descs.go, such as d[S+], gives the base name d and the modifiers
// S and +. usql accepts the classes tvmsEi of \d in any order.
static const Command commands[] = {
    {"q", "", "", false},
    {"quit", "", "", false},
    {"copyright", "", "", false},
    {"errverbose", "", "", false},
    {"drivers", "", "", false},
    {"?", "", "", false},
    {"c", "", "", false},
    {"connect", "", "", false},
    {"Z", "", "", false},
    {"disconnect", "", "", false},
    {"password", "", "", false},
    {"passwd", "", "", false},
    {"conninfo", "", "", false},
    {"g", "", "", true},
    {"go", "", "", true},
    {"G", "", "", true},
    {"ego", "", "", true},
    {"gx", "", "", true},
    {"gexec", "", "", false},
    {"gset", "", "", true},
    {"gdesc", "", "", false},
    {"bind", "", "", false},
    {"timing", "", "", false},
    {"crosstab", "", "", true},
    {"crosstabview", "", "", true},
    {"xtab", "", "", true},
    {"chart", "", "", true},
    {"watch", "", "", true},
    {"e", "", "", false},
    {"edit", "", "", false},
    {"ef", "", "", false},
    {"ev", "", "", false},
    {"p", "", "", false},
    {"print", "", "", false},
    {"raw", "", "", false},
    {"exec", "", "", false},
    {"w", "", "", false},
    {"write", "", "", false},
    {"r", "", "", false},
    {"reset", "", "", false},
    {"s", "", "", false},
    {"hist", "", "", false},
    {"history", "", "", false},
    {"d", "tvmsEi", "Sx+", false},
    {"da", "", "Sx+", false},
    {"dA", "", "x+", false},
    {"dAc", "", "x+", false},
    {"dAf", "", "x+", false},
    {"dAo", "", "x+", false},
    {"dAp", "", "x+", false},
    {"db", "", "x+", false},
    {"dc", "", "Sx+", false},
    {"dconfig", "", "x+", false},
    {"dC", "", "x+", false},
    {"dd", "", "Sx", false},
    {"dD", "", "Sx+", false},
    {"ddp", "", "x", false},
    {"dE", "", "Sx+", false},
    {"des", "", "x+", false},
    {"det", "", "x+", false},
    {"deu", "", "x+", false},
    {"dew", "", "x+", false},
    {"df", "", "anptwSx+", false},
    {"dF", "", "x+", false},
    {"dFd", "", "x+", false},
    {"dFp", "", "x+", false},
    {"dFt", "", "x+", false},
    {"dg", "", "Sx+", false},
    {"di", "", "Sx+", false},
    {"dl", "", "x+", false},
    {"dL", "", "Sx+", false},
    {"dm", "", "Sx+", false},
    {"dn", "", "Sx+", false},
    {"do", "", "Sx+", false},
    {"dO", "", "Sx+", false},
    {"dp", "", "Sx", false},
    {"dP", "", "itnx+", false},
    {"drds", "", "x", false},
    {"drg", "", "Sx", false},
    {"dRp", "", "x+", false},
    {"dRs", "", "x+", false},
    {"ds", "", "Sx+", false},
    {"dt", "", "Sx+", false},
    {"dT", "", "Sx+", false},
    {"du", "", "Sx+", false},
    {"dv", "", "Sx+", false},
    {"dx", "", "x+", false},
    {"dX", "", "x", false},
    {"dy", "", "x+", false},
    {"l", "", "x+", false},
    {"list", "", "x+", false},
    {"lo_list", "", "x+", false},
    {"z", "", "Sx", false},
    {"sf", "", "+", false},
    {"sv", "", "+", false},
    {"ss", "", "+", false},
    {"k", "", "+", false},
    {"kube", "", "+", false},
    {"config", "", "", false},
    {"set", "", "", false},
    {"unset", "", "", false},
    {"pset", "", "", false},
    {"a", "", "", false},
    {"C", "", "", false},
    {"f", "", "", false},
    {"H", "", "", false},
    {"html", "", "", false},
    {"T", "", "", false},
    {"t", "", "", false},
    {"x", "", "", false},
    {"uset", "", "", false},
    {"cset", "", "", false},
    {"prompt", "", "", false},
    {"echo", "", "", false},
    {"qecho", "", "", false},
    {"warn", "", "", false},
    {"o", "", "", false},
    {"out", "", "", false},
    {"copy", "", "", false},
    {"dump", "", "", false},
    {"i", "", "", false},
    {"include", "", "", false},
    {"ir", "", "", false},
    {"include_relative", "", "", false},
    {"if", "", "", false},
    {"elif", "", "", false},
    {"else", "", "", false},
    {"endif", "", "", false},
    {"restrict", "", "", false},
    {"unrestrict", "", "", false},
    {"begin", "", "", false},
    {"commit", "", "", false},
    {"rollback", "", "", false},
    {"abort", "", "", false},
    {"cd", "", "", false},
    {"getenv", "", "", false},
    {"setenv", "", "", false},
};

static inline void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

static inline void skip(TSLexer *lexer) { lexer->advance(lexer, true); }

// is_newline reports whether c ends a line.
static inline bool is_newline(int32_t c) { return c == '\n' || c == '\r'; }

// is_space reports whether c is white space. U+FEFF, the byte order mark,
// is white space too (D141).
static inline bool is_space(int32_t c) {
  return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v' ||
         c == BYTE_ORDER_MARK;
}

// is_variable_char reports whether c can be in the name of a variable, as
// variable_char of psqlscan.l: a letter, a digit, an underscore or any
// character that is not ASCII, except the byte order mark, which is white
// space (D141).
static inline bool is_variable_char(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_' ||
         (c >= 0x80 && c != BYTE_ORDER_MARK);
}

// is_tag_start reports whether c can start the tag of a dollar quote, as
// dolq_start of psqlscan.l, except the byte order mark (D141).
static inline bool is_tag_start(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_' ||
         (c >= 0x80 && c != BYTE_ORDER_MARK);
}

// is_identifier_char reports whether c can be in an identifier, as
// ident_cont of psqlscan.l. A dollar quote cannot start after one.
static inline bool is_identifier_char(int32_t c) { return is_variable_char(c) || c == '$'; }

// is_name_end reports whether the lookahead ends the name of a meta command:
// white space, a backslash, a control character or the end of the input.
static inline bool is_name_end(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  return lexer->eof(lexer) || is_space(c) || c == '\\' || c < 0x20 || c == 0x7f;
}

// valid_modifiers reports whether the n letters of rest are modifiers of
// the command cmd.
static bool valid_modifiers(const Command *cmd, const char *rest, unsigned n) {
  unsigned i = 0;
  unsigned seen = 0;
  for (; i < n; i++) {
    const char *p = strchr(cmd->classes, rest[i]);
    if (p == NULL || rest[i] == '\0') {
      break;
    }
    unsigned bit = 1u << (unsigned)(p - cmd->classes);
    if (seen & bit) {
      break;
    }
    seen |= bit;
  }
  const char *m = cmd->modifiers;
  for (; i < n; i++) {
    const char *p = strchr(m, rest[i]);
    if (p == NULL || rest[i] == '\0') {
      return false;
    }
    m = p + 1;
  }
  return true;
}

// split_name returns the command of the longest base name that starts the
// name of n letters, with modifiers after it, and sets *base to its length.
// It returns NULL when no command matches.
static const Command *split_name(const char *name, unsigned n, unsigned *base) {
  for (unsigned length = n; length > 0; length--) {
    for (unsigned i = 0; i < sizeof(commands) / sizeof(commands[0]); i++) {
      const Command *cmd = &commands[i];
      if (strlen(cmd->base) == length && strncmp(cmd->base, name, length) == 0 &&
          valid_modifiers(cmd, name + length, n - length)) {
        *base = length;
        return cmd;
      }
    }
  }
  return NULL;
}

// scan_line_comment scans a comment to the end of the line.
static bool scan_line_comment(TSLexer *lexer) {
  while (!lexer->eof(lexer) && !is_newline(lexer->lookahead)) {
    advance(lexer);
  }
  lexer->mark_end(lexer);
  lexer->result_symbol = COMMENT;
  return true;
}

// scan_block_comment scans the rest of a block comment after its /*. When
// nested is true, a /* in the comment opens another comment, which its own
// */ closes. Else the comment ends at the first */. A comment with no end
// runs to the end of the input.
static bool scan_block_comment(TSLexer *lexer, bool nested) {
  uint32_t depth = 1;
  while (depth > 0 && !lexer->eof(lexer)) {
    int32_t c = lexer->lookahead;
    advance(lexer);
    if (c == '*' && lexer->lookahead == '/') {
      advance(lexer);
      depth--;
    } else if (nested && c == '/' && lexer->lookahead == '*') {
      advance(lexer);
      depth++;
    }
  }
  lexer->mark_end(lexer);
  lexer->result_symbol = COMMENT;
  return true;
}

// scan_quoted_rest scans the rest of a quoted text after its opening quote
// q, up to the closing quote. A doubled quote is a quote. A backslash
// escapes the next character when escapes is true, and else it is text.
// With no closing quote, the text runs to the end of the line when line is
// true, and else to the end of the input.
static void scan_quoted_rest(TSLexer *lexer, int32_t q, bool line, bool escapes) {
  for (;;) {
    if (lexer->eof(lexer) || (line && is_newline(lexer->lookahead))) {
      break;
    }
    int32_t c = lexer->lookahead;
    if (c == '\\' && escapes) {
      advance(lexer);
      if (!lexer->eof(lexer) && !(line && is_newline(lexer->lookahead))) {
        advance(lexer);
      }
      continue;
    }
    advance(lexer);
    if (c == q) {
      if (lexer->lookahead != q) {
        break;
      }
      advance(lexer);
    }
  }
  lexer->mark_end(lexer);
}

// scan_quoted scans a quoted text from its opening quote, and returns the
// token symbol. escapes is as for scan_quoted_rest.
static bool scan_quoted(TSLexer *lexer, enum TokenType symbol, bool line, bool escapes) {
  int32_t q = lexer->lookahead;
  advance(lexer);
  scan_quoted_rest(lexer, q, line, escapes);
  lexer->result_symbol = symbol;
  return true;
}

// scan_bracket scans a quoted identifier in square brackets from its [, up
// to the next ] that a second ] does not follow. ]] is a ], and every other
// character is the text of the name, a new line too. With no closing ], the
// name runs to the end of the input.
static bool scan_bracket(TSLexer *lexer) {
  advance(lexer);
  while (!lexer->eof(lexer)) {
    int32_t c = lexer->lookahead;
    advance(lexer);
    if (c == ']') {
      if (lexer->lookahead != ']') {
        break;
      }
      advance(lexer);
    }
  }
  lexer->mark_end(lexer);
  lexer->result_symbol = QUOTED_IDENTIFIER;
  return true;
}

// scan_dollar_rest scans the body of a dollar quote after its opening
// $tag$, up to the closing $tag$ or the end of the input.
static bool scan_dollar_rest(TSLexer *lexer, const int32_t *tag, unsigned n) {
  while (!lexer->eof(lexer)) {
    if (lexer->lookahead != '$') {
      advance(lexer);
      continue;
    }
    advance(lexer);
    unsigned i = 0;
    while (i < n && lexer->lookahead == tag[i] && !lexer->eof(lexer)) {
      advance(lexer);
      i++;
    }
    if (i == n && lexer->lookahead == '$') {
      advance(lexer);
      break;
    }
  }
  lexer->mark_end(lexer);
  lexer->result_symbol = DOLLAR_STRING;
  return true;
}

// reset_blocks resets the state of the blocks at the end of a statement.
static void reset_blocks(Scanner *s) {
  s->block = BLOCK_START;
  s->pending = PENDING_NONE;
  s->level = 0;
  s->anonymous = 0;
  s->routines = 0;
  s->unit = UNIT_NONE;
  s->subprograms = 0;
}

// open_block opens a block of the body: the first BEGIN of the body, a
// BEGIN in it, or a CASE in it, which ends at END or END CASE. In a package
// or a type body, the first BEGIN starts the body of a subprogram that
// waits for it, or else the part that runs when the package loads.
static void open_block(Scanner *s) {
  if (s->block != BLOCK_BODY) {
    s->block = BLOCK_BODY;
    s->level = 1;
    if (s->unit != UNIT_NONE) {
      s->unit = s->subprograms > 0 ? UNIT_SUBPROGRAM : UNIT_INIT;
    }
  } else if (s->level < UINT8_MAX) {
    s->level++;
  }
}

// close_block closes a block of the body. After the last one, the body
// ends. After the body of a routine of WITH FUNCTION, another routine or
// the query comes next. In a package or a type body, the declarations of
// the unit come next, but the END of the part that runs when the package
// loads ends the unit.
static void close_block(Scanner *s) {
  if (s->block != BLOCK_BODY) {
    return;
  }
  if (s->level > 0) {
    s->level--;
  }
  if (s->level > 0) {
    return;
  }
  switch ((enum Unit)s->unit) {
  case UNIT_NONE:
    s->block = s->routines ? BLOCK_WITH : BLOCK_NONE;
    break;
  case UNIT_SUBPROGRAM:
    if (s->subprograms > 0) {
      s->subprograms--;
    }
    // fall through
  case UNIT_DECLARE:
    s->block = BLOCK_UNIT_DECLARE;
    s->unit = UNIT_DECLARE;
    break;
  case UNIT_INIT:
    s->block = BLOCK_NONE;
    s->unit = UNIT_NONE;
    break;
  }
}

// resolve_pending gives the pending word its meaning when the character c,
// which is not in a word, comes after it: BEGIN starts a block unless c is a
// ;, END ends one, and AS, EXECUTE, DO and WITH do not start a block or
// declarations. White space and comments do not resolve the pending word.
static void resolve_pending(Scanner *s, int32_t c) {
  enum Pending pending = (enum Pending)s->pending;
  s->pending = PENDING_NONE;
  if (pending == PENDING_END) {
    close_block(s);
  } else if (pending == PENDING_BEGIN && c != ';') {
    open_block(s);
  }
}

// resolve_begin opens a block for a BEGIN that is pending, when a string, a
// quoted identifier or a dollar quote comes after it. It does not change
// another pending word.
static void resolve_begin(Scanner *s) {
  if (s->pending == PENDING_BEGIN) {
    s->pending = PENDING_NONE;
    open_block(s);
  }
}

// resolve_escape notes the character c of \; or \: in SQL text. It resolves
// the pending word as c does. An escaped ; also ends the header of a
// subprogram of a package spec, as a ; does, but it does not end the
// statement.
static void resolve_escape(Scanner *s, int32_t c) {
  resolve_pending(s, c);
  if (c == ';' && s->depth == 0 && s->block == BLOCK_SUBPROGRAM) {
    s->block = BLOCK_UNIT_DECLARE;
  }
}

// ends_statement reports whether a ; outside parentheses ends the
// statement. It is not the end inside the declarations or the body of a
// stored program or of an anonymous block, inside a package or a type
// body, or inside a batch. In the header of a subprogram of a package or a
// type body, the ; ends the header.
static bool ends_statement(Scanner *s, int options) {
  if (!(options & (USQL_BEGIN_END_BLOCKS | USQL_ANONYMOUS_BLOCKS | USQL_BATCHES))) {
    return true;
  }
  resolve_pending(s, ';');
  if (s->block == BLOCK_SUBPROGRAM) {
    s->block = BLOCK_UNIT_DECLARE;
  }
  return s->block != BLOCK_DECLARE && s->block != BLOCK_BODY && s->block != BLOCK_BATCH &&
         s->block != BLOCK_UNIT_DECLARE;
}

// scan_string notes a string in SQL text. After IS or AS, a string is the
// body of the stored program, so no declarations follow. After EXECUTE, DO
// or WITH, a string is not BLOCK, BEGIN or FUNCTION, so no block follows.
// After IS or AS of a subprogram, a string is not LANGUAGE or EXTERNAL.
static void scan_string(Scanner *s, int options) {
  if (!(options & USQL_BEGIN_END_BLOCKS)) {
    return;
  }
  if (s->pending == PENDING_AS) {
    s->pending = PENDING_NONE;
    s->block = BLOCK_ROUTINE;
  } else if (s->pending == PENDING_EXECUTE || s->pending == PENDING_DO ||
             s->pending == PENDING_WITH || s->pending == PENDING_SUBPROGRAM) {
    s->pending = PENDING_NONE;
  }
}

// scan_name notes a quoted identifier in SQL text. After PACKAGE, PACKAGE
// BODY or TYPE BODY, it is the name of the unit. After TYPE, it is the name
// of a type that is not a type body.
static void scan_name(Scanner *s) {
  if (s->block == BLOCK_PACKAGE || s->block == BLOCK_UNIT_NAME) {
    s->block = BLOCK_UNIT;
  } else if (s->block == BLOCK_TYPE) {
    s->block = BLOCK_NONE;
  }
}

// keyword_of returns the keyword of the word w, or KW_NONE.
static enum Keyword keyword_of(const Word *w) {
  if (w->n > MAX_WORD_LENGTH) {
    return KW_NONE;
  }
  for (unsigned i = 1; i < sizeof(keywords) / sizeof(keywords[0]); i++) {
    if (strlen(keywords[i]) == w->n && strncmp(keywords[i], w->text, w->n) == 0) {
      return (enum Keyword)i;
    }
  }
  return KW_NONE;
}

// is_statement_word reports whether kw starts a statement. After it, the
// header of a stored program ended, and IS or AS is a part of that
// statement.
static bool is_statement_word(enum Keyword kw) {
  switch (kw) {
  case KW_CALL:
  case KW_DELETE:
  case KW_EXEC:
  case KW_EXECUTE:
  case KW_INSERT:
  case KW_MERGE:
  case KW_REPLACE:
  case KW_SELECT:
  case KW_SET:
  case KW_UPDATE:
  case KW_VALUES:
  case KW_WITH:
    return true;
  default:
    return false;
  }
}

// scan_keyword changes the state of the blocks for the word kw of SQL
// text, with the options of the dialect.
static void scan_keyword(Scanner *s, enum Keyword kw, int options) {
  enum Pending pending = (enum Pending)s->pending;
  s->pending = PENDING_NONE;
  switch (pending) {
  case PENDING_NONE:
    break;
  case PENDING_BEGIN:
    if (kw == KW_WORK || kw == KW_TRANSACTION ||
        (!s->anonymous && (kw == KW_TRAN || kw == KW_DISTRIBUTED))) {
      return;
    }
    open_block(s);
    break;
  case PENDING_END:
    if (kw == KW_IF || kw == KW_LOOP || kw == KW_WHILE || kw == KW_REPEAT) {
      return;
    }
    close_block(s);
    if (kw == KW_NONE || kw == KW_CASE || kw == KW_TRY || kw == KW_CATCH) {
      // a label, or the end of CASE, BEGIN TRY or BEGIN CATCH
      return;
    }
    break;
  case PENDING_AS:
    if (is_statement_word(kw) || kw == KW_RETURN || kw == KW_PRINT || kw == KW_IF ||
        kw == KW_WHILE || kw == KW_LANGUAGE || kw == KW_EXTERNAL) {
      s->block = BLOCK_ROUTINE;
      return;
    }
    if (kw != KW_BEGIN) {
      s->block = BLOCK_DECLARE;
    }
    break;
  case PENDING_APPLY:
    if (kw == KW_BATCH) {
      s->block = BLOCK_NONE;
      return;
    }
    break;
  case PENDING_EXECUTE:
    if (kw == KW_BLOCK) {
      s->block = BLOCK_DECLARE;
      return;
    }
    break;
  case PENDING_DO:
    if (kw == KW_BEGIN) {
      open_block(s);
      return;
    }
    break;
  case PENDING_WITH:
    if (kw == KW_FUNCTION) {
      s->block = BLOCK_WITH;
      s->routines = 1;
      return;
    }
    break;
  case PENDING_SUBPROGRAM:
    if (kw == KW_LANGUAGE || kw == KW_EXTERNAL) {
      // a call specification, which has no BEGIN
      if (s->subprograms > 0) {
        s->subprograms--;
      }
      return;
    }
    break;
  }
  switch ((enum Block)s->block) {
  case BLOCK_START:
    if (kw == KW_CREATE && (options & USQL_BEGIN_END_BLOCKS)) {
      s->block = BLOCK_CREATE;
    } else if (kw == KW_BEGIN && (options & USQL_BATCHES)) {
      s->block = BLOCK_BATCH_START;
    } else if (kw == KW_BEGIN && (options & USQL_ANONYMOUS_BLOCKS)) {
      s->anonymous = 1;
      open_block(s);
    } else if (kw == KW_DECLARE && (options & USQL_ANONYMOUS_BLOCKS)) {
      s->anonymous = 1;
      s->block = BLOCK_DECLARE;
    } else if (kw == KW_EXECUTE && (options & USQL_BEGIN_END_BLOCKS)) {
      s->block = BLOCK_NONE;
      s->pending = PENDING_EXECUTE;
    } else if (kw == KW_DO && (options & USQL_BEGIN_END_BLOCKS)) {
      s->block = BLOCK_NONE;
      s->pending = PENDING_DO;
    } else if (kw == KW_WITH && (options & USQL_BEGIN_END_BLOCKS)) {
      s->block = BLOCK_NONE;
      s->pending = PENDING_WITH;
    } else {
      s->block = BLOCK_NONE;
    }
    break;
  case BLOCK_NONE:
    break;
  case BLOCK_DEFINER:
    s->block = BLOCK_CREATE;
    if (kw != KW_PROCEDURE && kw != KW_PROC && kw != KW_FUNCTION && kw != KW_TRIGGER &&
        kw != KW_EVENT) {
      // the name of the user
      break;
    }
    // fall through
  case BLOCK_CREATE:
    switch (kw) {
    case KW_PROCEDURE:
    case KW_PROC:
    case KW_FUNCTION:
      s->block = BLOCK_HEADER;
      break;
    case KW_TRIGGER:
    case KW_EVENT:
      s->block = BLOCK_ROUTINE;
      break;
    case KW_DEFINER:
      s->block = BLOCK_DEFINER;
      break;
    case KW_PACKAGE:
      s->block = BLOCK_PACKAGE;
      break;
    case KW_TYPE:
      s->block = BLOCK_TYPE;
      break;
    case KW_AGGREGATE:
    case KW_ALTER:
    case KW_CONSTRAINT:
    case KW_EDITIONABLE:
    case KW_NONEDITIONABLE:
    case KW_OR:
    case KW_REPLACE:
    case KW_TEMP:
    case KW_TEMPORARY:
      break;
    default:
      s->block = BLOCK_NONE;
      break;
    }
    break;
  case BLOCK_HEADER:
    if (kw == KW_IS || kw == KW_AS) {
      if (s->depth == 0) {
        s->pending = PENDING_AS;
      }
      break;
    }
    if (is_statement_word(kw)) {
      s->block = BLOCK_ROUTINE;
      break;
    }
    // fall through
  case BLOCK_ROUTINE:
  case BLOCK_DECLARE:
    if (kw == KW_BEGIN) {
      s->pending = PENDING_BEGIN;
    } else if (kw == KW_DECLARE) {
      s->block = BLOCK_DECLARE;
    }
    break;
  case BLOCK_BODY:
    if (kw == KW_BEGIN) {
      s->pending = PENDING_BEGIN;
    } else if (kw == KW_END) {
      s->pending = PENDING_END;
    } else if (kw == KW_CASE) {
      open_block(s);
    }
    break;
  case BLOCK_BATCH_START:
    if (kw == KW_BATCH) {
      s->block = BLOCK_BATCH;
    } else if (kw != KW_UNLOGGED && kw != KW_COUNTER) {
      // a transaction, or a statement that is not a batch
      s->block = BLOCK_NONE;
    }
    break;
  case BLOCK_BATCH:
    if (kw == KW_APPLY) {
      s->pending = PENDING_APPLY;
    }
    break;
  case BLOCK_WITH:
    if (kw == KW_BEGIN) {
      s->pending = PENDING_BEGIN;
    } else if ((kw == KW_SELECT || kw == KW_VALUES) && s->depth == 0) {
      // the query after the routines, where BEGIN can name a column
      s->block = BLOCK_NONE;
    }
    break;
  case BLOCK_PACKAGE:
    // BODY, or the name of the package spec
    s->block = kw == KW_BODY ? BLOCK_UNIT_NAME : BLOCK_UNIT;
    break;
  case BLOCK_TYPE:
    s->block = kw == KW_BODY ? BLOCK_UNIT_NAME : BLOCK_NONE;
    break;
  case BLOCK_UNIT_NAME:
    s->block = kw == KW_IS || kw == KW_AS ? BLOCK_NONE : BLOCK_UNIT;
    break;
  case BLOCK_UNIT:
    if ((kw == KW_IS || kw == KW_AS) && s->depth == 0) {
      s->block = BLOCK_UNIT_DECLARE;
      s->unit = UNIT_DECLARE;
    }
    break;
  case BLOCK_UNIT_DECLARE:
    switch (kw) {
    case KW_FUNCTION:
    case KW_PROCEDURE:
      s->block = BLOCK_SUBPROGRAM;
      break;
    case KW_BEGIN:
      s->pending = PENDING_BEGIN;
      break;
    case KW_CASE:
      // a CASE in a declaration, whose END does not end the unit
      open_block(s);
      s->unit = UNIT_DECLARE;
      break;
    case KW_END:
      // the END of the unit
      s->block = BLOCK_NONE;
      s->unit = UNIT_NONE;
      break;
    default:
      break;
    }
    break;
  case BLOCK_SUBPROGRAM:
    if ((kw == KW_IS || kw == KW_AS) && s->depth == 0) {
      s->block = BLOCK_UNIT_DECLARE;
      s->pending = PENDING_SUBPROGRAM;
      if (s->subprograms < UINT8_MAX) {
        s->subprograms++;
      }
    }
    break;
  }
}

// is_word_char reports whether c continues the word w: a letter, a digit,
// an underscore, a character that is not ASCII, or a $ after the first
// character.
static inline bool is_word_char(const Word *w, int32_t c) {
  return is_variable_char(c) || (c == '$' && w->n > 0);
}

// add_word_char adds the character c to the word w.
static void add_word_char(Word *w, int32_t c) {
  if (w->n < MAX_WORD_LENGTH) {
    char lower = 1;
    if (c >= 'A' && c <= 'Z') {
      lower = (char)(c - 'A' + 'a');
    } else if (c < 0x80) {
      lower = (char)c;
    }
    w->text[w->n] = lower;
  }
  if (w->n <= MAX_WORD_LENGTH) {
    w->n++;
  }
}

// end_word ends the word w at the character c, which is not in a word, and
// gives the word to scan_keyword.
static void end_word(Scanner *s, Word *w, int32_t c, int options) {
  if (w->n > 0 && !w->spoiled) {
    scan_keyword(s, keyword_of(w), options);
  }
  w->n = 0;
  w->spoiled = c == '.' || c == '@' || c == '$' || c == '#' || c == '[';
}

static bool scan_text(Scanner *s, TSLexer *lexer, const bool *valid_symbols, int options,
                      enum Context ctx, bool content, int32_t prev);

// scan_variable notes the sigil of a variable in SQL text. For a BEGIN or
// an END that is pending, the variable is a word that is not a keyword. So
// the BEGIN of BEGIN :new.x := 1 opens a block, and an END closes one. The
// character after the variable does not decide what the BEGIN or the END
// is.
static void scan_variable(Scanner *s, int options, enum Context ctx) {
  if (ctx == CONTEXT_SQL && (s->pending == PENDING_BEGIN || s->pending == PENDING_END)) {
    scan_keyword(s, KW_NONE, options);
  }
}

// scan_variable_start scans from the colon of a variable. It returns the
// sigil when a valid variable follows. Else the colon is text in the
// context ctx. After :' or :", it first returns VARIABLE_CHECK, with no
// characters, and keeps what it found for the next token: the sigil, or the
// colon as text when no valid name and closing quote follow. Then the quote
// opens a string or a quoted identifier, as psql reads it. In a list of
// options, the colon and the quoted text are one word instead.
static bool scan_variable_start(Scanner *s, TSLexer *lexer, const bool *valid_symbols, int options,
                                enum Context ctx) {
  enum Variable variable = (enum Variable)s->variable;
  s->variable = VARIABLE_UNKNOWN;
  lexer->mark_end(lexer);
  advance(lexer);
  int32_t c = lexer->lookahead;
  if (c == ':') {
    // In SQL and in a list of options, :: is text, as a cast is. In an
    // argument of a meta command, psql reads it as a colon and the colon of
    // a variable.
    if (ctx != CONTEXT_ARGUMENT) {
      advance(lexer);
    }
    lexer->mark_end(lexer);
    return scan_text(s, lexer, valid_symbols, options, ctx, true, ':');
  }
  if (is_variable_char(c)) {
    lexer->mark_end(lexer);
    scan_variable(s, options, ctx);
    lexer->result_symbol = SIGIL_PLAIN;
    return true;
  }
  if (c == '\'' || c == '"') {
    if (variable == VARIABLE_QUOTED) {
      advance(lexer);
      lexer->mark_end(lexer);
      scan_variable(s, options, ctx);
      lexer->result_symbol = c == '\'' ? SIGIL_SINGLE_QUOTE : SIGIL_DOUBLE_QUOTE;
      return true;
    }
    if (variable == VARIABLE_UNKNOWN && valid_symbols[VARIABLE_CHECK]) {
      advance(lexer);
      unsigned n = 0;
      while (is_variable_char(lexer->lookahead) && !lexer->eof(lexer)) {
        advance(lexer);
        n++;
      }
      s->variable = n > 0 && lexer->lookahead == c ? VARIABLE_QUOTED : VARIABLE_TEXT;
      lexer->result_symbol = VARIABLE_CHECK;
      return true;
    }
    lexer->mark_end(lexer);
    if (ctx == CONTEXT_OPTION) {
      // in a list of options, the colon and the quoted text are one word,
      // and a backslash escapes in single quotes as in psql
      advance(lexer);
      scan_quoted_rest(lexer, c, true, c == '\'');
      lexer->result_symbol = OPTION_WORD;
      return true;
    }
    // the colon is text, and the quote ends it
    return scan_text(s, lexer, valid_symbols, options, ctx, true, ':');
  }
  if (c == '{') {
    advance(lexer);
    int32_t last = '{';
    if (lexer->lookahead == '?') {
      advance(lexer);
      last = '?';
      lexer->mark_end(lexer);
      unsigned n = 0;
      while (is_variable_char(lexer->lookahead) && !lexer->eof(lexer)) {
        last = lexer->lookahead;
        advance(lexer);
        n++;
      }
      if (n > 0 && lexer->lookahead == '}') {
        scan_variable(s, options, ctx);
        lexer->result_symbol = SIGIL_BRACE;
        return true;
      }
    }
    // the characters are text
    lexer->mark_end(lexer);
    return scan_text(s, lexer, valid_symbols, options, ctx, true, last);
  }
  lexer->mark_end(lexer);
  return scan_text(s, lexer, valid_symbols, options, ctx, true, ':');
}

// scan_text scans a run of plain text in the context ctx: SQL text, a word
// of an argument, or a word of a list of options. content is true when the
// token already holds text, and prev is the last character of that text.
// The token ends at its last character that is not white space. With
// USQL_BEGIN_END_BLOCKS, USQL_ANONYMOUS_BLOCKS or USQL_BATCHES, scan_text
// reads the words of SQL text. Without USQL_BACKSLASH_ESCAPES, a quote right
// after an E or an e that starts a word sets escapes, so that the string
// after the text is of the form E'...' (D142).
static bool scan_text(Scanner *s, TSLexer *lexer, const bool *valid_symbols, int options,
                      enum Context ctx, bool content, int32_t prev) {
  bool blocks = ctx == CONTEXT_SQL &&
                (options & (USQL_BEGIN_END_BLOCKS | USQL_ANONYMOUS_BLOCKS | USQL_BATCHES));
  Word w = {{0}, 0, false};
  // prefix is true when the last character of the token is an E or an e
  // that starts a word
  bool prefix = false;
  for (;;) {
    if (lexer->eof(lexer)) {
      break;
    }
    int32_t c = lexer->lookahead;
    bool e = prefix;
    prefix = false;
    if (blocks) {
      if (is_word_char(&w, c)) {
        add_word_char(&w, c);
      } else {
        end_word(s, &w, c, options);
      }
    }
    if (ctx != CONTEXT_SQL) {
      // an argument ends at white space, and a word at a quote
      if (is_space(c) || c == '\\' || c == '\'' || c == '"' || c == '`') {
        break;
      }
      if (ctx == CONTEXT_OPTION && (c == '=' || c == ')')) {
        break;
      }
    } else {
      if ((c == ';' && s->depth == 0 && ends_statement(s, options)) || c == '\'' || c == '"' ||
          (c == '`' && (options & USQL_BACKTICKS)) || (c == '[' && (options & USQL_BRACKETS)) ||
          (c == '#' && (options & USQL_HASH_COMMENTS))) {
        if (!content && c == '#') {
          return scan_line_comment(lexer);
        }
        if (c == '\'' && e && !(options & USQL_BACKSLASH_ESCAPES)) {
          s->escapes = 1;
        }
        break;
      }
      if (c == '\\') {
        // \; and \: put the character in the statement, as psql does
        advance(lexer);
        if (lexer->lookahead != ';' && lexer->lookahead != ':') {
          break;
        }
        if (blocks) {
          resolve_escape(s, lexer->lookahead);
        }
        prev = lexer->lookahead;
        advance(lexer);
        lexer->mark_end(lexer);
        content = true;
        continue;
      }
      if (c == '-' || c == '/') {
        advance(lexer);
        int32_t d = lexer->lookahead;
        bool line = (c == '-' && d == '-' && (options & USQL_DASH_COMMENTS)) ||
                    (c == '/' && d == '/' && (options & USQL_SLASH_COMMENTS));
        bool block = c == '/' && d == '*' && (options & USQL_BLOCK_COMMENTS);
        if (line || block) {
          if (content) {
            break;
          }
          advance(lexer);
          return line ? scan_line_comment(lexer)
                      : scan_block_comment(lexer, options & USQL_NESTED_COMMENTS);
        }
        if (blocks) {
          resolve_pending(s, c);
        }
        lexer->mark_end(lexer);
        content = true;
        prev = c;
        continue;
      }
      if (c == '$' && (options & USQL_DOLLAR_QUOTES) && !is_identifier_char(prev)) {
        advance(lexer);
        int32_t tag[MAX_TAG_LENGTH];
        unsigned n = 0;
        bool valid = true;
        if (is_tag_start(lexer->lookahead)) {
          while (is_variable_char(lexer->lookahead) && !lexer->eof(lexer)) {
            if (n == MAX_TAG_LENGTH) {
              valid = false;
              break;
            }
            tag[n++] = lexer->lookahead;
            advance(lexer);
          }
        }
        if (valid && lexer->lookahead == '$') {
          if (content) {
            break;
          }
          advance(lexer);
          resolve_begin(s);
          scan_string(s, options);
          return scan_dollar_rest(lexer, tag, n);
        }
        // not a dollar quote, so the characters are text, and the word
        // after the $ is not a keyword
        if (blocks) {
          resolve_pending(s, c);
        }
        lexer->mark_end(lexer);
        content = true;
        prev = n > 0 ? tag[n - 1] : '$';
        continue;
      }
    }
    if (c == ':') {
      if (!content) {
        return scan_variable_start(s, lexer, valid_symbols, options, ctx);
      }
      advance(lexer);
      int32_t d = lexer->lookahead;
      if (d == ':' && ctx == CONTEXT_ARGUMENT) {
        // in an argument, the second colon can start a variable
        lexer->mark_end(lexer);
        prev = ':';
        continue;
      }
      if (d == ':') {
        if (blocks) {
          resolve_pending(s, c);
        }
        advance(lexer);
        lexer->mark_end(lexer);
        prev = ':';
        continue;
      }
      if (is_variable_char(d) || d == '\'' || d == '"' || d == '{') {
        break;
      }
      if (blocks) {
        resolve_pending(s, c);
      }
      lexer->mark_end(lexer);
      prev = ':';
      continue;
    }
    if (ctx == CONTEXT_SQL) {
      if (c == '(') {
        s->depth++;
      } else if (c == ')' && s->depth > 0) {
        s->depth--;
      }
    }
    if (blocks && !is_space(c) && w.n == 0) {
      resolve_pending(s, c);
    }
    advance(lexer);
    if (!is_space(c)) {
      lexer->mark_end(lexer);
      content = true;
    }
    prefix = (c == 'E' || c == 'e') && !is_identifier_char(prev);
    prev = c;
  }
  if (blocks) {
    end_word(s, &w, 0, options);
  }
  if (!content) {
    return false;
  }
  switch (ctx) {
  case CONTEXT_SQL:
    lexer->result_symbol = SQL_TEXT;
    break;
  case CONTEXT_ARGUMENT:
    lexer->result_symbol = WORD;
    break;
  case CONTEXT_OPTION:
    lexer->result_symbol = OPTION_WORD;
    break;
  }
  return true;
}

// scan_command_name scans the name of a meta command after its backslash.
// For \\ and \!, the token holds the whole name. Else the token is the
// backslash, and the scanner keeps the length of the base name for
// COMMAND_BASE.
static bool scan_command_name(Scanner *s, TSLexer *lexer, const bool *valid_symbols) {
  lexer->mark_end(lexer);
  s->depth = 0;
  reset_blocks(s);
  if (lexer->lookahead == '\\') {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = SEPARATOR_COMMAND_NAME;
    return valid_symbols[SEPARATOR_COMMAND_NAME];
  }
  char name[MAX_NAME_LENGTH];
  unsigned n = 0;
  bool ascii = true;
  while (!is_name_end(lexer)) {
    if (n < MAX_NAME_LENGTH && lexer->lookahead < 0x80) {
      name[n] = (char)lexer->lookahead;
    } else {
      ascii = false;
    }
    n++;
    advance(lexer);
  }
  s->command = 1;
  if (ascii && n == 1 && name[0] == '!') {
    lexer->mark_end(lexer);
    lexer->result_symbol = SHELL_COMMAND_NAME;
    return valid_symbols[SHELL_COMMAND_NAME];
  }
  unsigned base = 0;
  const Command *cmd = NULL;
  if (ascii && n > 0) {
    cmd = split_name(name, n, &base);
  }
  s->base = cmd == NULL ? 0 : (uint8_t)base;
  lexer->result_symbol = cmd != NULL && cmd->options ? BACKSLASH_OPTIONS : BACKSLASH;
  return valid_symbols[lexer->result_symbol];
}

// scan_command_base scans the base name of a meta command after its
// backslash.
static bool scan_command_base(Scanner *s, TSLexer *lexer) {
  for (unsigned i = 0; (s->base == 0 || i < s->base) && !is_name_end(lexer); i++) {
    advance(lexer);
  }
  s->base = 0;
  lexer->mark_end(lexer);
  lexer->result_symbol = COMMAND_BASE;
  return true;
}

// scan_shell_command scans a shell command to the end of the line or to the
// next backslash outside quotes.
static bool scan_shell_command(TSLexer *lexer) {
  int32_t quote = 0;
  for (;;) {
    int32_t c = lexer->lookahead;
    if (lexer->eof(lexer) || is_newline(c) || (quote == 0 && c == '\\')) {
      break;
    }
    if (quote == 0 && (c == '\'' || c == '"')) {
      quote = c;
    } else if (c == quote) {
      quote = 0;
    }
    advance(lexer);
    if (!is_space(c)) {
      lexer->mark_end(lexer);
    }
  }
  lexer->result_symbol = SHELL_COMMAND;
  return true;
}

// scan_arguments scans a token in the arguments of a meta command, or in a
// list of options.
static bool scan_arguments(Scanner *s, TSLexer *lexer, const bool *valid_symbols, int options) {
  while (!lexer->eof(lexer) && is_space(lexer->lookahead) && !is_newline(lexer->lookahead)) {
    skip(lexer);
  }
  int32_t c = lexer->lookahead;
  if (lexer->eof(lexer) || is_newline(c) || c == '\\') {
    if (!valid_symbols[COMMAND_END]) {
      return false;
    }
    lexer->mark_end(lexer);
    s->command = 0;
    lexer->result_symbol = COMMAND_END;
    return true;
  }
  if (valid_symbols[OPTION_CLOSE] && c == ')') {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = OPTION_CLOSE;
    return true;
  }
  if (valid_symbols[OPTION_EQUALS] && c == '=') {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = OPTION_EQUALS;
    return true;
  }
  if (valid_symbols[SHELL_COMMAND]) {
    return scan_shell_command(lexer);
  }
  if (valid_symbols[PIPE] && c == '|') {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = PIPE;
    return true;
  }
  if (valid_symbols[OPTION_OPEN] && c == '(') {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = OPTION_OPEN;
    return true;
  }
  if (valid_symbols[BACKTICK_OPEN] && c == '`') {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = BACKTICK_OPEN;
    return true;
  }
  // a backslash escapes in an argument in single quotes, as in psql
  if (valid_symbols[STRING] && c == '\'') {
    return scan_quoted(lexer, STRING, true, true);
  }
  if (valid_symbols[QUOTED_IDENTIFIER] && c == '"') {
    return scan_quoted(lexer, QUOTED_IDENTIFIER, true, false);
  }
  enum Context ctx = valid_symbols[OPTION_WORD] ? CONTEXT_OPTION : CONTEXT_ARGUMENT;
  if (ctx == CONTEXT_ARGUMENT && !valid_symbols[WORD]) {
    return false;
  }
  return scan_text(s, lexer, valid_symbols, options, ctx, false, 0);
}

// scan_sql scans a token of SQL, or the name of a meta command.
static bool scan_sql(Scanner *s, TSLexer *lexer, const bool *valid_symbols, int options) {
  while (!lexer->eof(lexer) && is_space(lexer->lookahead)) {
    skip(lexer);
  }
  if (lexer->eof(lexer)) {
    return false;
  }
  int32_t c = lexer->lookahead;
  if (c == '\\') {
    advance(lexer);
    if (lexer->lookahead == ';' || lexer->lookahead == ':') {
      // \; and \: put the character in the statement, as psql does
      int32_t d = lexer->lookahead;
      resolve_escape(s, d);
      advance(lexer);
      lexer->mark_end(lexer);
      return scan_text(s, lexer, valid_symbols, options, CONTEXT_SQL, true, d);
    }
    return scan_command_name(s, lexer, valid_symbols);
  }
  if (c == ';' && s->depth == 0 && ends_statement(s, options)) {
    advance(lexer);
    lexer->mark_end(lexer);
    reset_blocks(s);
    lexer->result_symbol = SEMICOLON;
    return true;
  }
  if (c == '\'') {
    bool escapes = (options & USQL_BACKSLASH_ESCAPES) || s->escapes;
    s->escapes = 0;
    resolve_begin(s);
    scan_string(s, options);
    return scan_quoted(lexer, STRING, false, escapes);
  }
  if (c == '"' || (c == '`' && (options & USQL_BACKTICKS))) {
    // with USQL_BACKSLASH_ESCAPES, a backslash escapes in "...", but not
    // in backticks
    bool escapes = c == '"' && (options & USQL_BACKSLASH_ESCAPES);
    resolve_begin(s);
    scan_name(s);
    return scan_quoted(lexer, QUOTED_IDENTIFIER, false, escapes);
  }
  if (c == '[' && (options & USQL_BRACKETS)) {
    resolve_begin(s);
    scan_name(s);
    return scan_bracket(lexer);
  }
  return scan_text(s, lexer, valid_symbols, options, CONTEXT_SQL, false, 0);
}

void *tree_sitter_usql_external_scanner_create(void) { return ts_calloc(1, sizeof(Scanner)); }

void tree_sitter_usql_external_scanner_destroy(void *payload) { ts_free(payload); }

// tree_sitter_usql_external_scanner_serialize writes the depth in its first
// 4 bytes, then base, command, block, pending, level, variable, anonymous,
// routines, escapes, unit and subprograms.
unsigned tree_sitter_usql_external_scanner_serialize(void *payload, char *buffer) {
  Scanner *s = (Scanner *)payload;
  memcpy(buffer, &s->depth, sizeof(s->depth));
  buffer[4] = (char)s->base;
  buffer[5] = (char)s->command;
  buffer[6] = (char)s->block;
  buffer[7] = (char)s->pending;
  buffer[8] = (char)s->level;
  buffer[9] = (char)s->variable;
  buffer[10] = (char)s->anonymous;
  buffer[11] = (char)s->routines;
  buffer[12] = (char)s->escapes;
  buffer[13] = (char)s->unit;
  buffer[14] = (char)s->subprograms;
  return SERIALIZED_SIZE;
}

// tree_sitter_usql_external_scanner_deserialize reads the bytes that
// tree_sitter_usql_external_scanner_serialize writes, or resets the scanner
// when there are none.
void tree_sitter_usql_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  Scanner *s = (Scanner *)payload;
  s->depth = 0;
  s->base = 0;
  s->command = 0;
  s->variable = VARIABLE_UNKNOWN;
  s->escapes = 0;
  reset_blocks(s);
  if (length == SERIALIZED_SIZE) {
    memcpy(&s->depth, buffer, sizeof(s->depth));
    s->base = (uint8_t)buffer[4];
    s->command = (uint8_t)buffer[5];
    s->block = (uint8_t)buffer[6];
    s->pending = (uint8_t)buffer[7];
    s->level = (uint8_t)buffer[8];
    s->variable = (uint8_t)buffer[9];
    s->anonymous = (uint8_t)buffer[10];
    s->routines = (uint8_t)buffer[11];
    s->escapes = (uint8_t)buffer[12];
    s->unit = (uint8_t)buffer[13];
    s->subprograms = (uint8_t)buffer[14];
  }
}

// tree_sitter_usql_external_scanner_scan scans one token with the options
// USQL_OPTIONS.
bool tree_sitter_usql_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  Scanner *s = (Scanner *)payload;
  int options = USQL_OPTIONS;
  if (lexer->lookahead != ':') {
    // VARIABLE_CHECK keeps what it found only for the colon after it
    s->variable = VARIABLE_UNKNOWN;
  }
  if (lexer->lookahead != '\'') {
    // escapes holds only for the quote right after the text
    s->escapes = 0;
  }
  if (valid_symbols[ERROR_SENTINEL]) {
    // In the recovery from an error every token is valid, so the text is
    // read as SQL.
    return scan_sql(s, lexer, valid_symbols, options);
  }
  if (valid_symbols[VARIABLE_NAME]) {
    unsigned n = 0;
    while (is_variable_char(lexer->lookahead) && !lexer->eof(lexer)) {
      advance(lexer);
      n++;
    }
    lexer->mark_end(lexer);
    lexer->result_symbol = VARIABLE_NAME;
    return n > 0;
  }
  if (valid_symbols[CLOSE_SINGLE_QUOTE] || valid_symbols[CLOSE_DOUBLE_QUOTE] ||
      valid_symbols[CLOSE_BRACE]) {
    int32_t c = lexer->lookahead;
    if (valid_symbols[CLOSE_SINGLE_QUOTE] && c == '\'') {
      lexer->result_symbol = CLOSE_SINGLE_QUOTE;
    } else if (valid_symbols[CLOSE_DOUBLE_QUOTE] && c == '"') {
      lexer->result_symbol = CLOSE_DOUBLE_QUOTE;
    } else if (valid_symbols[CLOSE_BRACE] && c == '}') {
      lexer->result_symbol = CLOSE_BRACE;
    } else {
      return false;
    }
    advance(lexer);
    lexer->mark_end(lexer);
    return true;
  }
  if (valid_symbols[COMMAND_BASE] && !is_name_end(lexer)) {
    return scan_command_base(s, lexer);
  }
  if (valid_symbols[MODIFIER] && !is_name_end(lexer)) {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = MODIFIER;
    return true;
  }
  if (valid_symbols[BACKTICK_TEXT] || valid_symbols[BACKTICK_CLOSE]) {
    if (valid_symbols[BACKTICK_CLOSE] && lexer->lookahead == '`') {
      advance(lexer);
      lexer->mark_end(lexer);
      lexer->result_symbol = BACKTICK_CLOSE;
      return true;
    }
    if (valid_symbols[BACKTICK_TEXT]) {
      unsigned n = 0;
      while (!lexer->eof(lexer) && lexer->lookahead != '`' && !is_newline(lexer->lookahead)) {
        advance(lexer);
        n++;
      }
      if (n > 0) {
        lexer->mark_end(lexer);
        lexer->result_symbol = BACKTICK_TEXT;
        return true;
      }
    }
    // a backtick with no end runs to the end of the line, which ends the
    // arguments
  }
  if (valid_symbols[COMMAND_END] || valid_symbols[OPTION_CLOSE] || valid_symbols[OPTION_WORD] ||
      valid_symbols[OPTION_EQUALS]) {
    return scan_arguments(s, lexer, valid_symbols, options);
  }
  return scan_sql(s, lexer, valid_symbols, options);
}
