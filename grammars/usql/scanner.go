package usql

// This file is a port of src/scanner.c of the usql grammar of transit, in
// grammars/usql (D101, D102, D108, D112, D128, D130, D131, D134, D138,
// D139, D140, D141, D142, D144, D170).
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
// The scanner tells the contexts apart by the valid tokens. commandEnd is
// valid only inside the arguments of a meta command, the option tokens only
// inside a list of options, and variableName only after the sigil of a
// variable. Everywhere else, the text is SQL.
//
// The options of the dialect change some tokens. The C scanner reads them
// from the macro USQL_OPTIONS when it is compiled, and the Go scanner reads
// them from its field options. With the option DashComments, -- starts a
// comment to the end of the line. Without it, -- is text, as in the
// relationship (a)--(b) of Cypher (D139). With the option Brackets, a name
// in square brackets, as [a b] of SQL Server and SQLite, is a quoted
// identifier (D140). Without it, [ is text, as in a[1] of PostgreSQL.
// With the option BackslashEscapes, a backslash escapes the next character
// in a string in single quotes and in a name in double quotes, as in MySQL
// (D142). Without it, a backslash in such a string or name is text, and
// only a doubled quote escapes a quote. A string of the form E'...' of
// PostgreSQL keeps the backslash escapes without it. The E must start a
// word, as xestart of psqlscan.l. With the option NestedComments, a block
// comment can hold other block comments, as in PostgreSQL (D170). Without
// it, a block comment ends at the first */.
//
// With the option BeginEndBlocks, the scanner keeps a stored program in one
// statement (D112). It reads the words of the SQL text, outside strings,
// quoted identifiers and comments. After CREATE ... PROCEDURE, FUNCTION,
// TRIGGER or EVENT, it counts BEGIN and END, and a ; inside the body does
// not end the statement. EXECUTE BLOCK of Firebird and DO BEGIN of SAP HANA
// at the start of a statement open a block too (D130). A ; in the
// declarations of EXECUTE BLOCK before its BEGIN does not end the
// statement. WITH FUNCTION of Trino at the start of a statement opens a
// block for the body of each routine that it defines (D134). The statement
// ends at the ; after the query that follows the routines.
//
// With the option BeginEndBlocks, the scanner also keeps a package spec, a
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
// With the option Batches, it keeps a batch of CQL in one statement. After BEGIN [UNLOGGED
// | COUNTER] BATCH at the start of a statement, a ; does not end the
// statement until APPLY BATCH. The words that it reads are in keywords
// below.
//
// With the option AnonymousBlocks, the scanner keeps an anonymous block of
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
// that the scanner read for it, so the scanner first returns variableCheck,
// a token with no characters, and keeps what it found for the next token.
//
// The C scanner is the reference (D42). The test module compares the two
// scanners on every corpus input, with each set of options that it tests.

import (
	"encoding/binary"
	"math"
	"strings"

	"github.com/xo/transit/internal/abi"
)

// The external tokens, in the order of externals in grammar.json. They are
// the C enum TokenType.
const (
	sqlText = iota
	stringToken
	quotedIdentifier
	dollarString
	comment
	semicolon
	backslash
	backslashOptions
	commandBase
	shellCommandName
	separatorCommandName
	modifier
	commandEnd
	word
	pipe
	shellCommand
	backtickOpen
	backtickText
	backtickClose
	optionOpen
	optionClose
	optionEquals
	optionWord
	sigilPlain
	sigilSingleQuote
	sigilDoubleQuote
	sigilBrace
	variableName
	closeSingleQuote
	closeDoubleQuote
	closeBrace
	variableCheck
	errorSentinel
)

// context is the context of a text token: SQL, an argument of a meta
// command, or a word in a list of options. It is the C enum Context.
type context int

const (
	contextSQL context = iota
	contextArgument
	contextOption
)

// maxNameLength is MAX_NAME_LENGTH, the longest command name that the
// scanner splits. A longer name is not a command of usql, so it is one whole
// name.
const maxNameLength = 32

// maxTagLength is MAX_TAG_LENGTH, the longest tag of a dollar quote, as usql
// allows it.
const maxTagLength = 128

// maxWordLength is MAX_WORD_LENGTH, the longest keyword that the scanner
// reads in SQL text.
const maxWordLength = 16

// byteOrderMark is BYTE_ORDER_MARK, U+FEFF. Outside a string, a quoted
// identifier, a dollar quote and a comment, it is white space (D141).
const byteOrderMark = 0xFEFF

// serializedSize is SERIALIZED_SIZE, the number of bytes that Serialize
// writes.
const serializedSize = 15

// block is the C enum Block, the part of a statement that the scanner is
// in, with the option BeginEndBlocks, AnonymousBlocks or Batches.
type block uint8

const (
	// blockStart is before the first word of the statement.
	blockStart block = iota
	// blockNone is a statement that is not a stored program, or the rest of
	// a stored program after the END of its body.
	blockNone
	// blockCreate is after CREATE, before the kind of the object.
	blockCreate
	// blockDefiner is after DEFINER in blockCreate, where a word can name
	// the user.
	blockDefiner
	// blockHeader is after PROCEDURE or FUNCTION, where IS or AS can start
	// the declarations of PL/SQL.
	blockHeader
	// blockRoutine is in a stored program before its BEGIN. A ; ends the
	// statement.
	blockRoutine
	// blockDeclare is in the declarations of a stored program or of an
	// anonymous block before its BEGIN. A ; does not end the statement.
	blockDeclare
	// blockBody is inside the body, from BEGIN to its END.
	blockBody
	// blockBatchStart is after BEGIN at the start of a statement, with the
	// option Batches, where UNLOGGED, COUNTER or BATCH can come next.
	blockBatchStart
	// blockBatch is inside a batch, from BEGIN ... BATCH to APPLY BATCH. A ;
	// does not end the statement.
	blockBatch
	// blockWith is in a statement that starts with WITH FUNCTION, outside
	// the body of a routine and before the query. BEGIN opens the body of a
	// routine, and a ; ends the statement.
	blockWith
	// blockPackage is after PACKAGE in blockCreate, where BODY or the name
	// of the package comes next.
	blockPackage
	// blockType is after TYPE in blockCreate, where BODY starts a type
	// body. Another word or a quoted identifier names a type that is not a
	// type body.
	blockType
	// blockUnitName is after PACKAGE BODY or TYPE BODY, before the name. IS
	// or AS here shows that BODY was the name of the object, so the
	// statement is not a unit.
	blockUnitName
	// blockUnit is after the name of a package or a type body, where IS or
	// AS starts the unit. A ; ends the statement.
	blockUnit
	// blockUnitDeclare is in a package or a type body, outside the blocks
	// of its body. A ; does not end the statement, and END ends the unit.
	blockUnitDeclare
	// blockSubprogram is in the header of a function or a procedure of a
	// package or a type body, before its IS or AS. A ; ends the header and
	// not the statement.
	blockSubprogram
)

// unit is the C enum Unit, the part of a package or a type body that the
// scanner is in, with the option BeginEndBlocks. It tells what comes after
// the END that closes the outer block of the body.
type unit uint8

const (
	// unitNone is a statement that is not a package or a type body.
	unitNone unit = iota
	// unitDeclare is in the unit, outside a block of the body or in a CASE
	// of the declarations. The END of the CASE returns to the declarations.
	unitDeclare
	// unitSubprogram is in the body of a subprogram. Its END returns to the
	// declarations of the unit.
	unitSubprogram
	// unitInit is in the part of a package body that runs when the package
	// loads. Its END ends the unit.
	unitInit
)

// pending is the C enum Pending, a word whose meaning depends on the next
// word.
type pending uint8

const (
	pendingNone pending = iota
	// pendingBegin is after BEGIN, which starts a transaction when WORK,
	// TRANSACTION, TRAN, DISTRIBUTED or ; comes next, and else a block. In
	// an anonymous block, it starts a transaction only when WORK,
	// TRANSACTION or ; comes next.
	pendingBegin
	// pendingEnd is after END, which ends a statement when IF, LOOP, WHILE
	// or REPEAT comes next, and else a block.
	pendingEnd
	// pendingAs is after IS or AS in blockHeader, which starts declarations
	// when a word that does not start a statement comes next.
	pendingAs
	// pendingApply is after APPLY in blockBatch, which ends the batch when
	// BATCH comes next.
	pendingApply
	// pendingExecute is after EXECUTE at the start of a statement, with the
	// option BeginEndBlocks, which starts the declarations of a block when
	// BLOCK comes next.
	pendingExecute
	// pendingDo is after DO at the start of a statement, with the option
	// BeginEndBlocks, which opens a block when BEGIN comes next.
	pendingDo
	// pendingWith is after WITH at the start of a statement, with the option
	// BeginEndBlocks, which starts the routines of a query when FUNCTION
	// comes next.
	pendingWith
	// pendingSubprogram is after IS or AS in blockSubprogram. The
	// subprogram has no BEGIN when LANGUAGE or EXTERNAL comes next.
	pendingSubprogram
)

// variable is the C enum Variable, what the scanner found after a colon and
// a quote, which variableCheck keeps for the next token.
type variable uint8

const (
	// variableUnknown is before variableCheck.
	variableUnknown variable = iota
	// variableQuoted is a name and a closing quote, so the colon and the
	// quote are the sigil of a variable.
	variableQuoted
	// variableText is no name or no closing quote, so the colon is text, as
	// psql reads it, and the quote starts a string or a quoted identifier.
	variableText
)

// keyword is the C enum Keyword, a word that the scanner reads in SQL text,
// or kwNone for any other word. The order is the order of keywords.
type keyword int

const (
	kwNone keyword = iota
	kwAggregate
	kwAlter
	kwApply
	kwAs
	kwBatch
	kwBegin
	kwBlock
	kwBody
	kwCall
	kwCase
	kwCatch
	kwConstraint
	kwCounter
	kwCreate
	kwDeclare
	kwDefiner
	kwDelete
	kwDistributed
	kwDo
	kwEditionable
	kwEnd
	kwEvent
	kwExec
	kwExecute
	kwExternal
	kwFunction
	kwIf
	kwInsert
	kwIs
	kwLanguage
	kwLoop
	kwMerge
	kwNoneditionable
	kwOr
	kwPackage
	kwPrint
	kwProc
	kwProcedure
	kwRepeat
	kwReplace
	kwReturn
	kwSelect
	kwSet
	kwTemp
	kwTemporary
	kwTran
	kwTransaction
	kwTrigger
	kwTry
	kwType
	kwUnlogged
	kwUpdate
	kwValues
	kwWhile
	kwWith
	kwWork
)

// keywords holds the text of each keyword, in lower case.
var keywords = [...]string{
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
}

// sqlWord is the C struct Word, the word of SQL text that the scanner
// reads, in lower case.
type sqlWord struct {
	// text holds the first maxWordLength characters of the word. A
	// character that is not ASCII is 1.
	text [maxWordLength]byte
	// n is the length of the word, or maxWordLength + 1 for a longer word.
	n int
	// spoiled is true for a word right after ., @, $, # or [, which is a
	// name and not a keyword.
	spoiled bool
}

// scanner is a port of src/scanner.c of the usql grammar of transit, in
// grammars/usql. It is the C struct Scanner, the state of the scanner, with
// the options that USQL_OPTIONS gives the C scanner.
type scanner struct {
	// options are the options of the dialect. Serialize does not write
	// them, because they do not change.
	options Options

	// depth is the depth of the parentheses in the statement.
	depth uint32
	// base is the length of the base name of the meta command that
	// backslash starts, which commandBase reads, or 0 when the name is one
	// whole name.
	base uint8
	// command is 1 from the name of a meta command to its commandEnd. It
	// makes commandEnd, which reads no character, change the state.
	command uint8
	// block is the block of the statement, pending its pending word, and
	// level the number of blocks of the body that are open. anonymous is 1
	// in a statement that starts with BEGIN or DECLARE, with the option
	// AnonymousBlocks. routines is 1 in a statement that starts with WITH
	// FUNCTION, with the option BeginEndBlocks. unit is the unit of a
	// package or a type body, and subprograms the number of its subprograms
	// that wait for their BEGIN. They stay 0 without the options
	// BeginEndBlocks, AnonymousBlocks and Batches.
	block       block
	pending     pending
	level       uint8
	anonymous   uint8
	routines    uint8
	unit        unit
	subprograms uint8
	// variable is what variableCheck found for the next token.
	variable variable
	// escapes is 1 when the string of the next token has the form E'...',
	// without the option BackslashEscapes, so that a backslash escapes in
	// it.
	escapes uint8
}

// command is the C struct Command, a meta command of usql, from
// metacmd/descs.go of usql.
type command struct {
	// base is the base name, without the backslash.
	base string
	// classes holds the letters that can follow the base name in any order,
	// each once, before the modifiers.
	classes string
	// modifiers holds the letters that can follow the base name, each once,
	// in their order.
	modifiers string
	// options is true when the command takes a list of options in
	// parentheses.
	options bool
}

// commands holds the meta commands of usql. A name in brackets in
// metacmd/descs.go, such as d[S+], gives the base name d and the modifiers
// S and +. usql accepts the classes tvmsEi of \d in any order.
var commands = []command{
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
}

// advance is advance.
func advance(lexer *abi.Lexer) { lexer.Advance(false) }

// skip is skip.
func skip(lexer *abi.Lexer) { lexer.Advance(true) }

// isNewline is is_newline. It reports whether c ends a line.
func isNewline(c int32) bool { return c == '\n' || c == '\r' }

// isSpace is is_space. It reports whether c is white space. U+FEFF, the
// byte order mark, is white space too (D141).
func isSpace(c int32) bool {
	return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v' ||
		c == byteOrderMark
}

// isVariableChar is is_variable_char. It reports whether c can be in the
// name of a variable, as variable_char of psqlscan.l: a letter, a digit, an
// underscore or any character that is not ASCII, except the byte order mark,
// which is white space (D141).
func isVariableChar(c int32) bool {
	return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_' ||
		(c >= 0x80 && c != byteOrderMark)
}

// isTagStart is is_tag_start. It reports whether c can start the tag of a
// dollar quote, as dolq_start of psqlscan.l, except the byte order mark
// (D141).
func isTagStart(c int32) bool {
	return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_' ||
		(c >= 0x80 && c != byteOrderMark)
}

// isIdentifierChar is is_identifier_char. It reports whether c can be in an
// identifier, as ident_cont of psqlscan.l. A dollar quote cannot start after
// one.
func isIdentifierChar(c int32) bool { return isVariableChar(c) || c == '$' }

// isNameEnd is is_name_end. It reports whether the lookahead ends the name
// of a meta command: white space, a backslash, a control character or the
// end of the input.
func isNameEnd(lexer *abi.Lexer) bool {
	c := lexer.Lookahead
	return lexer.EOF() || isSpace(c) || c == '\\' || c < 0x20 || c == 0x7f
}

// validModifiers is valid_modifiers. It reports whether the letters of rest
// are modifiers of the command cmd.
func validModifiers(cmd *command, rest string) bool {
	i := 0
	seen := uint(0)
	for ; i < len(rest); i++ {
		p := strings.IndexByte(cmd.classes, rest[i])
		if p < 0 {
			break
		}
		bit := uint(1) << uint(p)
		if seen&bit != 0 {
			break
		}
		seen |= bit
	}
	m := cmd.modifiers
	for ; i < len(rest); i++ {
		p := strings.IndexByte(m, rest[i])
		if p < 0 {
			return false
		}
		m = m[p+1:]
	}
	return true
}

// splitName is split_name. It returns the command of the longest base name
// that starts name, with modifiers after it, and the length of the base
// name. It returns nil when no command matches.
func splitName(name string) (*command, int) {
	for length := len(name); length > 0; length-- {
		for i := range commands {
			cmd := &commands[i]
			if len(cmd.base) == length && cmd.base == name[:length] && validModifiers(cmd, name[length:]) {
				return cmd, length
			}
		}
	}
	return nil, 0
}

// scanLineComment is scan_line_comment. It scans a comment to the end of the
// line.
func scanLineComment(lexer *abi.Lexer) bool {
	for !lexer.EOF() && !isNewline(lexer.Lookahead) {
		advance(lexer)
	}
	lexer.MarkEnd()
	lexer.ResultSymbol = comment
	return true
}

// scanBlockComment is scan_block_comment. It scans the rest of a block
// comment after its /*. When nested is true, a /* in the comment opens
// another comment, which its own */ closes. Else the comment ends at the
// first */. A comment with no end runs to the end of the input.
func scanBlockComment(lexer *abi.Lexer, nested bool) bool {
	for depth := uint32(1); depth > 0 && !lexer.EOF(); {
		c := lexer.Lookahead
		advance(lexer)
		switch {
		case c == '*' && lexer.Lookahead == '/':
			advance(lexer)
			depth--
		case nested && c == '/' && lexer.Lookahead == '*':
			advance(lexer)
			depth++
		}
	}
	lexer.MarkEnd()
	lexer.ResultSymbol = comment
	return true
}

// scanQuotedRest is scan_quoted_rest. It scans the rest of a quoted text
// after its opening quote q, up to the closing quote. A doubled quote is a
// quote. A backslash escapes the next character when escapes is true, and
// else it is text. With no closing quote, the text runs to the end of the
// line when line is true, and else to the end of the input.
func scanQuotedRest(lexer *abi.Lexer, q int32, line, escapes bool) {
	for !lexer.EOF() && (!line || !isNewline(lexer.Lookahead)) {
		c := lexer.Lookahead
		if c == '\\' && escapes {
			advance(lexer)
			if !lexer.EOF() && !(line && isNewline(lexer.Lookahead)) {
				advance(lexer)
			}
			continue
		}
		advance(lexer)
		if c == q {
			if lexer.Lookahead != q {
				break
			}
			advance(lexer)
		}
	}
	lexer.MarkEnd()
}

// scanQuoted is scan_quoted. It scans a quoted text from its opening quote,
// and returns the token symbol. escapes is as for scanQuotedRest.
func scanQuoted(lexer *abi.Lexer, symbol uint16, line, escapes bool) bool {
	q := lexer.Lookahead
	advance(lexer)
	scanQuotedRest(lexer, q, line, escapes)
	lexer.ResultSymbol = symbol
	return true
}

// scanBracket is scan_bracket. It scans a quoted identifier in square
// brackets from its [, up to the next ] that a second ] does not follow. ]]
// is a ], and every other character is the text of the name, a new line
// too. With no closing ], the name runs to the end of the input.
func scanBracket(lexer *abi.Lexer) bool {
	advance(lexer)
	for !lexer.EOF() {
		c := lexer.Lookahead
		advance(lexer)
		if c == ']' {
			if lexer.Lookahead != ']' {
				break
			}
			advance(lexer)
		}
	}
	lexer.MarkEnd()
	lexer.ResultSymbol = quotedIdentifier
	return true
}

// scanDollarRest is scan_dollar_rest. It scans the body of a dollar quote
// after its opening $tag$, up to the closing $tag$ or the end of the input.
func scanDollarRest(lexer *abi.Lexer, tag []int32) bool {
	for !lexer.EOF() {
		if lexer.Lookahead != '$' {
			advance(lexer)
			continue
		}
		advance(lexer)
		i := 0
		for i < len(tag) && lexer.Lookahead == tag[i] && !lexer.EOF() {
			advance(lexer)
			i++
		}
		if i == len(tag) && lexer.Lookahead == '$' {
			advance(lexer)
			break
		}
	}
	lexer.MarkEnd()
	lexer.ResultSymbol = dollarString
	return true
}

// resetBlocks is reset_blocks. It resets the state of the blocks at the
// end of a statement.
func (s *scanner) resetBlocks() {
	s.block = blockStart
	s.pending = pendingNone
	s.level = 0
	s.anonymous = 0
	s.routines = 0
	s.unit = unitNone
	s.subprograms = 0
}

// openBlock is open_block. It opens a block of the body: the first BEGIN of
// the body, a BEGIN in it, or a CASE in it, which ends at END or END CASE.
// In a package or a type body, the first BEGIN starts the body of a
// subprogram that waits for it, or else the part that runs when the
// package loads.
func (s *scanner) openBlock() {
	if s.block != blockBody {
		s.block = blockBody
		s.level = 1
		if s.unit != unitNone {
			if s.subprograms > 0 {
				s.unit = unitSubprogram
			} else {
				s.unit = unitInit
			}
		}
	} else if s.level < math.MaxUint8 {
		s.level++
	}
}

// closeBlock is close_block. It closes a block of the body. After the last
// one, the body ends. After the body of a routine of WITH FUNCTION, another
// routine or the query comes next. In a package or a type body, the
// declarations of the unit come next, but the END of the part that runs
// when the package loads ends the unit.
func (s *scanner) closeBlock() {
	if s.block != blockBody {
		return
	}
	if s.level > 0 {
		s.level--
	}
	if s.level > 0 {
		return
	}
	switch s.unit {
	case unitNone:
		if s.routines != 0 {
			s.block = blockWith
		} else {
			s.block = blockNone
		}
	case unitSubprogram:
		if s.subprograms > 0 {
			s.subprograms--
		}
		s.block = blockUnitDeclare
		s.unit = unitDeclare
	case unitDeclare:
		s.block = blockUnitDeclare
	case unitInit:
		s.block = blockNone
		s.unit = unitNone
	}
}

// resolvePending is resolve_pending. It gives the pending word its meaning
// when the character c, which is not in a word, comes after it: BEGIN
// starts a block unless c is a ;, END ends one, and AS, EXECUTE, DO and
// WITH do not start a block or declarations. White space and comments do
// not resolve the pending word.
func (s *scanner) resolvePending(c int32) {
	p := s.pending
	s.pending = pendingNone
	switch {
	case p == pendingEnd:
		s.closeBlock()
	case p == pendingBegin && c != ';':
		s.openBlock()
	}
}

// resolveBegin is resolve_begin. It opens a block for a BEGIN that is
// pending, when a string, a quoted identifier or a dollar quote comes after
// it. It does not change another pending word.
func (s *scanner) resolveBegin() {
	if s.pending == pendingBegin {
		s.pending = pendingNone
		s.openBlock()
	}
}

// resolveEscape is resolve_escape. It notes the character c of \; or \: in
// SQL text. It resolves the pending word as c does. An escaped ; also ends
// the header of a subprogram of a package spec, as a ; does, but it does
// not end the statement.
func (s *scanner) resolveEscape(c int32) {
	s.resolvePending(c)
	if c == ';' && s.depth == 0 && s.block == blockSubprogram {
		s.block = blockUnitDeclare
	}
}

// endsStatement is ends_statement. It reports whether a ; outside
// parentheses ends the statement. It is not the end inside the
// declarations or the body of a stored program or of an anonymous block,
// inside a package or a type body, or inside a batch. In the header of a
// subprogram of a package or a type body, the ; ends the header.
func (s *scanner) endsStatement(opts Options) bool {
	if !opts.BeginEndBlocks && !opts.AnonymousBlocks && !opts.Batches {
		return true
	}
	s.resolvePending(';')
	if s.block == blockSubprogram {
		s.block = blockUnitDeclare
	}
	return s.block != blockDeclare && s.block != blockBody && s.block != blockBatch &&
		s.block != blockUnitDeclare
}

// scanString is scan_string. It notes a string in SQL text. After IS or AS,
// a string is the body of the stored program, so no declarations follow.
// After EXECUTE, DO or WITH, a string is not BLOCK, BEGIN or FUNCTION, so
// no block follows. After IS or AS of a subprogram, a string is not
// LANGUAGE or EXTERNAL.
func (s *scanner) scanString(opts Options) {
	if !opts.BeginEndBlocks {
		return
	}
	switch s.pending {
	case pendingAs:
		s.pending = pendingNone
		s.block = blockRoutine
	case pendingExecute, pendingDo, pendingWith, pendingSubprogram:
		s.pending = pendingNone
	}
}

// scanName is scan_name. It notes a quoted identifier in SQL text. After
// PACKAGE, PACKAGE BODY or TYPE BODY, it is the name of the unit. After
// TYPE, it is the name of a type that is not a type body.
func (s *scanner) scanName() {
	switch s.block {
	case blockPackage, blockUnitName:
		s.block = blockUnit
	case blockType:
		s.block = blockNone
	}
}

// keywordOf is keyword_of. It returns the keyword of the word w, or kwNone.
func keywordOf(w *sqlWord) keyword {
	if w.n > maxWordLength {
		return kwNone
	}
	for i := 1; i < len(keywords); i++ {
		if keywords[i] == string(w.text[:w.n]) {
			return keyword(i)
		}
	}
	return kwNone
}

// isStatementWord is is_statement_word. It reports whether kw starts a
// statement. After it, the header of a stored program ended, and IS or AS
// is a part of that statement.
func isStatementWord(kw keyword) bool {
	switch kw {
	case kwCall, kwDelete, kwExec, kwExecute, kwInsert, kwMerge, kwReplace,
		kwSelect, kwSet, kwUpdate, kwValues, kwWith:
		return true
	}
	return false
}

// scanKeyword is scan_keyword. It changes the state of the blocks for the
// word kw of SQL text, with the options of the dialect.
func (s *scanner) scanKeyword(kw keyword, opts Options) {
	p := s.pending
	s.pending = pendingNone
	switch p {
	case pendingNone:
	case pendingBegin:
		if kw == kwWork || kw == kwTransaction ||
			(s.anonymous == 0 && (kw == kwTran || kw == kwDistributed)) {
			return
		}
		s.openBlock()
	case pendingEnd:
		if kw == kwIf || kw == kwLoop || kw == kwWhile || kw == kwRepeat {
			return
		}
		s.closeBlock()
		if kw == kwNone || kw == kwCase || kw == kwTry || kw == kwCatch {
			// a label, or the end of CASE, BEGIN TRY or BEGIN CATCH
			return
		}
	case pendingAs:
		if isStatementWord(kw) || kw == kwReturn || kw == kwPrint || kw == kwIf ||
			kw == kwWhile || kw == kwLanguage || kw == kwExternal {
			s.block = blockRoutine
			return
		}
		if kw != kwBegin {
			s.block = blockDeclare
		}
	case pendingApply:
		if kw == kwBatch {
			s.block = blockNone
			return
		}
	case pendingExecute:
		if kw == kwBlock {
			s.block = blockDeclare
			return
		}
	case pendingDo:
		if kw == kwBegin {
			s.openBlock()
			return
		}
	case pendingWith:
		if kw == kwFunction {
			s.block = blockWith
			s.routines = 1
			return
		}
	case pendingSubprogram:
		if kw == kwLanguage || kw == kwExternal {
			// a call specification, which has no BEGIN
			if s.subprograms > 0 {
				s.subprograms--
			}
			return
		}
	}
	switch s.block {
	case blockStart:
		switch {
		case kw == kwCreate && opts.BeginEndBlocks:
			s.block = blockCreate
		case kw == kwBegin && opts.Batches:
			s.block = blockBatchStart
		case kw == kwBegin && opts.AnonymousBlocks:
			s.anonymous = 1
			s.openBlock()
		case kw == kwDeclare && opts.AnonymousBlocks:
			s.anonymous = 1
			s.block = blockDeclare
		case kw == kwExecute && opts.BeginEndBlocks:
			s.block = blockNone
			s.pending = pendingExecute
		case kw == kwDo && opts.BeginEndBlocks:
			s.block = blockNone
			s.pending = pendingDo
		case kw == kwWith && opts.BeginEndBlocks:
			s.block = blockNone
			s.pending = pendingWith
		default:
			s.block = blockNone
		}
	case blockNone:
	case blockDefiner:
		s.block = blockCreate
		if kw != kwProcedure && kw != kwProc && kw != kwFunction && kw != kwTrigger && kw != kwEvent {
			// the name of the user
			return
		}
		fallthrough
	case blockCreate:
		switch kw {
		case kwProcedure, kwProc, kwFunction:
			s.block = blockHeader
		case kwTrigger, kwEvent:
			s.block = blockRoutine
		case kwDefiner:
			s.block = blockDefiner
		case kwPackage:
			s.block = blockPackage
		case kwType:
			s.block = blockType
		case kwAggregate, kwAlter, kwConstraint, kwEditionable, kwNoneditionable,
			kwOr, kwReplace, kwTemp, kwTemporary:
		default:
			s.block = blockNone
		}
	case blockHeader:
		if kw == kwIs || kw == kwAs {
			if s.depth == 0 {
				s.pending = pendingAs
			}
			return
		}
		if isStatementWord(kw) {
			s.block = blockRoutine
			return
		}
		fallthrough
	case blockRoutine, blockDeclare:
		switch kw {
		case kwBegin:
			s.pending = pendingBegin
		case kwDeclare:
			s.block = blockDeclare
		}
	case blockBody:
		switch kw {
		case kwBegin:
			s.pending = pendingBegin
		case kwEnd:
			s.pending = pendingEnd
		case kwCase:
			s.openBlock()
		}
	case blockBatchStart:
		if kw == kwBatch {
			s.block = blockBatch
		} else if kw != kwUnlogged && kw != kwCounter {
			// a transaction, or a statement that is not a batch
			s.block = blockNone
		}
	case blockBatch:
		if kw == kwApply {
			s.pending = pendingApply
		}
	case blockWith:
		if kw == kwBegin {
			s.pending = pendingBegin
		} else if (kw == kwSelect || kw == kwValues) && s.depth == 0 {
			// the query after the routines, where BEGIN can name a column
			s.block = blockNone
		}
	case blockPackage:
		// BODY, or the name of the package spec
		if kw == kwBody {
			s.block = blockUnitName
		} else {
			s.block = blockUnit
		}
	case blockType:
		if kw == kwBody {
			s.block = blockUnitName
		} else {
			s.block = blockNone
		}
	case blockUnitName:
		if kw == kwIs || kw == kwAs {
			s.block = blockNone
		} else {
			s.block = blockUnit
		}
	case blockUnit:
		if (kw == kwIs || kw == kwAs) && s.depth == 0 {
			s.block = blockUnitDeclare
			s.unit = unitDeclare
		}
	case blockUnitDeclare:
		switch kw {
		case kwFunction, kwProcedure:
			s.block = blockSubprogram
		case kwBegin:
			s.pending = pendingBegin
		case kwCase:
			// a CASE in a declaration, whose END does not end the unit
			s.openBlock()
			s.unit = unitDeclare
		case kwEnd:
			// the END of the unit
			s.block = blockNone
			s.unit = unitNone
		}
	case blockSubprogram:
		if (kw == kwIs || kw == kwAs) && s.depth == 0 {
			s.block = blockUnitDeclare
			s.pending = pendingSubprogram
			if s.subprograms < math.MaxUint8 {
				s.subprograms++
			}
		}
	}
}

// isWordChar is is_word_char. It reports whether c continues the word w: a
// letter, a digit, an underscore, a character that is not ASCII, or a $
// after the first character.
func isWordChar(w *sqlWord, c int32) bool {
	return isVariableChar(c) || (c == '$' && w.n > 0)
}

// addWordChar is add_word_char. It adds the character c to the word w.
func addWordChar(w *sqlWord, c int32) {
	if w.n < maxWordLength {
		lower := byte(1)
		if c >= 'A' && c <= 'Z' {
			lower = byte(c - 'A' + 'a')
		} else if c >= 0 && c < 0x80 {
			lower = byte(c)
		}
		w.text[w.n] = lower
	}
	if w.n <= maxWordLength {
		w.n++
	}
}

// endWord is end_word. It ends the word w at the character c, which is not
// in a word, and gives the word to scanKeyword.
func (s *scanner) endWord(w *sqlWord, c int32, opts Options) {
	if w.n > 0 && !w.spoiled {
		s.scanKeyword(keywordOf(w), opts)
	}
	w.n = 0
	w.spoiled = c == '.' || c == '@' || c == '$' || c == '#' || c == '['
}

// scanVariable is scan_variable. It notes the sigil of a variable in SQL
// text. For a BEGIN or an END that is pending, the variable is a word that
// is not a keyword. So the BEGIN of BEGIN :new.x := 1 opens a block, and an
// END closes one. The character after the variable does not decide what the
// BEGIN or the END is.
func (s *scanner) scanVariable(opts Options, ctx context) {
	if ctx == contextSQL && (s.pending == pendingBegin || s.pending == pendingEnd) {
		s.scanKeyword(kwNone, opts)
	}
}

// scanVariableStart is scan_variable_start. It scans from the colon of a
// variable. It returns the sigil when a valid variable follows. Else the
// colon is text in the context ctx. After :' or :", it first returns
// variableCheck, with no characters, and keeps what it found for the next
// token: the sigil, or the colon as text when no valid name and closing
// quote follow. Then the quote opens a string or a quoted identifier, as
// psql reads it. In a list of options, the colon and the quoted text are one
// word instead.
func (s *scanner) scanVariableStart(lexer *abi.Lexer, validSymbols []bool, opts Options, ctx context) bool {
	v := s.variable
	s.variable = variableUnknown
	lexer.MarkEnd()
	advance(lexer)
	c := lexer.Lookahead
	if c == ':' {
		// In SQL and in a list of options, :: is text, as a cast is. In an
		// argument of a meta command, psql reads it as a colon and the colon
		// of a variable.
		if ctx != contextArgument {
			advance(lexer)
		}
		lexer.MarkEnd()
		return s.scanText(lexer, validSymbols, opts, ctx, true, ':')
	}
	if isVariableChar(c) {
		lexer.MarkEnd()
		s.scanVariable(opts, ctx)
		lexer.ResultSymbol = sigilPlain
		return true
	}
	if c == '\'' || c == '"' {
		if v == variableQuoted {
			advance(lexer)
			lexer.MarkEnd()
			s.scanVariable(opts, ctx)
			if c == '\'' {
				lexer.ResultSymbol = sigilSingleQuote
			} else {
				lexer.ResultSymbol = sigilDoubleQuote
			}
			return true
		}
		if v == variableUnknown && validSymbols[variableCheck] {
			advance(lexer)
			n := 0
			for isVariableChar(lexer.Lookahead) && !lexer.EOF() {
				advance(lexer)
				n++
			}
			if n > 0 && lexer.Lookahead == c {
				s.variable = variableQuoted
			} else {
				s.variable = variableText
			}
			lexer.ResultSymbol = variableCheck
			return true
		}
		lexer.MarkEnd()
		if ctx == contextOption {
			// in a list of options, the colon and the quoted text are one word,
			// and a backslash escapes in single quotes as in psql
			advance(lexer)
			scanQuotedRest(lexer, c, true, c == '\'')
			lexer.ResultSymbol = optionWord
			return true
		}
		// the colon is text, and the quote ends it
		return s.scanText(lexer, validSymbols, opts, ctx, true, ':')
	}
	if c == '{' {
		advance(lexer)
		last := int32('{')
		if lexer.Lookahead == '?' {
			advance(lexer)
			last = '?'
			lexer.MarkEnd()
			n := 0
			for isVariableChar(lexer.Lookahead) && !lexer.EOF() {
				last = lexer.Lookahead
				advance(lexer)
				n++
			}
			if n > 0 && lexer.Lookahead == '}' {
				s.scanVariable(opts, ctx)
				lexer.ResultSymbol = sigilBrace
				return true
			}
		}
		// the characters are text
		lexer.MarkEnd()
		return s.scanText(lexer, validSymbols, opts, ctx, true, last)
	}
	lexer.MarkEnd()
	return s.scanText(lexer, validSymbols, opts, ctx, true, ':')
}

// scanText is scan_text. It scans a run of plain text in the context ctx:
// SQL text, a word of an argument, or a word of a list of options. content
// is true when the token already holds text, and prev is the last character
// of that text. The token ends at its last character that is not white
// space. With the option BeginEndBlocks, AnonymousBlocks or Batches,
// scanText reads the words of SQL text. Without the option
// BackslashEscapes, a quote right after an E or an e that starts a word
// sets escapes, so that the string after the text is of the form E'...'
// (D142).
func (s *scanner) scanText(lexer *abi.Lexer, validSymbols []bool, opts Options, ctx context, content bool, prev int32) bool {
	blocks := ctx == contextSQL && (opts.BeginEndBlocks || opts.AnonymousBlocks || opts.Batches)
	var w sqlWord
	// prefix is true when the last character of the token is an E or an e
	// that starts a word
	prefix := false
	for !lexer.EOF() {
		c := lexer.Lookahead
		e := prefix
		prefix = false
		if blocks {
			if isWordChar(&w, c) {
				addWordChar(&w, c)
			} else {
				s.endWord(&w, c, opts)
			}
		}
		if ctx != contextSQL {
			// an argument ends at white space, and a word at a quote
			if isSpace(c) || c == '\\' || c == '\'' || c == '"' || c == '`' {
				break
			}
			if ctx == contextOption && (c == '=' || c == ')') {
				break
			}
		} else {
			if (c == ';' && s.depth == 0 && s.endsStatement(opts)) || c == '\'' || c == '"' ||
				(c == '`' && opts.Backticks) || (c == '[' && opts.Brackets) ||
				(c == '#' && opts.HashComments) {
				if !content && c == '#' {
					return scanLineComment(lexer)
				}
				if c == '\'' && e && !opts.BackslashEscapes {
					s.escapes = 1
				}
				break
			}
			if c == '\\' {
				// \; and \: put the character in the statement, as psql does
				advance(lexer)
				if lexer.Lookahead != ';' && lexer.Lookahead != ':' {
					break
				}
				if blocks {
					s.resolveEscape(lexer.Lookahead)
				}
				prev = lexer.Lookahead
				advance(lexer)
				lexer.MarkEnd()
				content = true
				continue
			}
			if c == '-' || c == '/' {
				advance(lexer)
				d := lexer.Lookahead
				line := (c == '-' && d == '-' && opts.DashComments) || (c == '/' && d == '/' && opts.SlashComments)
				block := c == '/' && d == '*' && opts.BlockComments
				if line || block {
					if content {
						break
					}
					advance(lexer)
					if line {
						return scanLineComment(lexer)
					}
					return scanBlockComment(lexer, opts.NestedComments)
				}
				if blocks {
					s.resolvePending(c)
				}
				lexer.MarkEnd()
				content = true
				prev = c
				continue
			}
			if c == '$' && opts.DollarQuotes && !isIdentifierChar(prev) {
				advance(lexer)
				var tag [maxTagLength]int32
				n := 0
				valid := true
				last := int32('$')
				if isTagStart(lexer.Lookahead) {
					for isVariableChar(lexer.Lookahead) && !lexer.EOF() {
						if n == maxTagLength {
							valid = false
							break
						}
						tag[n] = lexer.Lookahead
						last = lexer.Lookahead
						n++
						advance(lexer)
					}
				}
				if valid && lexer.Lookahead == '$' {
					if content {
						break
					}
					advance(lexer)
					s.resolveBegin()
					s.scanString(opts)
					return scanDollarRest(lexer, tag[:n])
				}
				// not a dollar quote, so the characters are text, and the
				// word after the $ is not a keyword
				if blocks {
					s.resolvePending(c)
				}
				lexer.MarkEnd()
				content = true
				prev = last
				continue
			}
		}
		if c == ':' {
			if !content {
				return s.scanVariableStart(lexer, validSymbols, opts, ctx)
			}
			advance(lexer)
			d := lexer.Lookahead
			if d == ':' && ctx == contextArgument {
				// in an argument, the second colon can start a variable
				lexer.MarkEnd()
				prev = ':'
				continue
			}
			if d == ':' {
				if blocks {
					s.resolvePending(c)
				}
				advance(lexer)
				lexer.MarkEnd()
				prev = ':'
				continue
			}
			if isVariableChar(d) || d == '\'' || d == '"' || d == '{' {
				break
			}
			if blocks {
				s.resolvePending(c)
			}
			lexer.MarkEnd()
			prev = ':'
			continue
		}
		if ctx == contextSQL {
			if c == '(' {
				s.depth++
			} else if c == ')' && s.depth > 0 {
				s.depth--
			}
		}
		if blocks && !isSpace(c) && w.n == 0 {
			s.resolvePending(c)
		}
		advance(lexer)
		if !isSpace(c) {
			lexer.MarkEnd()
			content = true
		}
		prefix = (c == 'E' || c == 'e') && !isIdentifierChar(prev)
		prev = c
	}
	if blocks {
		s.endWord(&w, 0, opts)
	}
	if !content {
		return false
	}
	switch ctx {
	case contextSQL:
		lexer.ResultSymbol = sqlText
	case contextArgument:
		lexer.ResultSymbol = word
	case contextOption:
		lexer.ResultSymbol = optionWord
	}
	return true
}

// scanCommandName is scan_command_name. It scans the name of a meta command
// after its backslash. For \\ and \!, the token holds the whole name. Else
// the token is the backslash, and the scanner keeps the length of the base
// name for commandBase.
func (s *scanner) scanCommandName(lexer *abi.Lexer, validSymbols []bool) bool {
	lexer.MarkEnd()
	s.depth = 0
	s.resetBlocks()
	if lexer.Lookahead == '\\' {
		advance(lexer)
		lexer.MarkEnd()
		lexer.ResultSymbol = separatorCommandName
		return validSymbols[separatorCommandName]
	}
	var name [maxNameLength]byte
	n := 0
	ascii := true
	for !isNameEnd(lexer) {
		if n < maxNameLength && lexer.Lookahead < 0x80 {
			name[n] = byte(lexer.Lookahead)
		} else {
			ascii = false
		}
		n++
		advance(lexer)
	}
	s.command = 1
	if ascii && n == 1 && name[0] == '!' {
		lexer.MarkEnd()
		lexer.ResultSymbol = shellCommandName
		return validSymbols[shellCommandName]
	}
	base := 0
	var cmd *command
	if ascii && n > 0 {
		cmd, base = splitName(string(name[:n]))
	}
	if cmd == nil {
		s.base = 0
	} else {
		s.base = uint8(base)
	}
	if cmd != nil && cmd.options {
		lexer.ResultSymbol = backslashOptions
	} else {
		lexer.ResultSymbol = backslash
	}
	return validSymbols[lexer.ResultSymbol]
}

// scanCommandBase is scan_command_base. It scans the base name of a meta
// command after its backslash.
func (s *scanner) scanCommandBase(lexer *abi.Lexer) bool {
	for i := 0; (s.base == 0 || i < int(s.base)) && !isNameEnd(lexer); i++ {
		advance(lexer)
	}
	s.base = 0
	lexer.MarkEnd()
	lexer.ResultSymbol = commandBase
	return true
}

// scanShellCommand is scan_shell_command. It scans a shell command to the
// end of the line or to the next backslash outside quotes.
func scanShellCommand(lexer *abi.Lexer) bool {
	quote := int32(0)
	for {
		c := lexer.Lookahead
		if lexer.EOF() || isNewline(c) || (quote == 0 && c == '\\') {
			break
		}
		if quote == 0 && (c == '\'' || c == '"') {
			quote = c
		} else if c == quote {
			quote = 0
		}
		advance(lexer)
		if !isSpace(c) {
			lexer.MarkEnd()
		}
	}
	lexer.ResultSymbol = shellCommand
	return true
}

// scanArguments is scan_arguments. It scans a token in the arguments of a
// meta command, or in a list of options.
func (s *scanner) scanArguments(lexer *abi.Lexer, validSymbols []bool, opts Options) bool {
	for !lexer.EOF() && isSpace(lexer.Lookahead) && !isNewline(lexer.Lookahead) {
		skip(lexer)
	}
	c := lexer.Lookahead
	if lexer.EOF() || isNewline(c) || c == '\\' {
		if !validSymbols[commandEnd] {
			return false
		}
		lexer.MarkEnd()
		s.command = 0
		lexer.ResultSymbol = commandEnd
		return true
	}
	if validSymbols[optionClose] && c == ')' {
		advance(lexer)
		lexer.MarkEnd()
		lexer.ResultSymbol = optionClose
		return true
	}
	if validSymbols[optionEquals] && c == '=' {
		advance(lexer)
		lexer.MarkEnd()
		lexer.ResultSymbol = optionEquals
		return true
	}
	if validSymbols[shellCommand] {
		return scanShellCommand(lexer)
	}
	if validSymbols[pipe] && c == '|' {
		advance(lexer)
		lexer.MarkEnd()
		lexer.ResultSymbol = pipe
		return true
	}
	if validSymbols[optionOpen] && c == '(' {
		advance(lexer)
		lexer.MarkEnd()
		lexer.ResultSymbol = optionOpen
		return true
	}
	if validSymbols[backtickOpen] && c == '`' {
		advance(lexer)
		lexer.MarkEnd()
		lexer.ResultSymbol = backtickOpen
		return true
	}
	// a backslash escapes in an argument in single quotes, as in psql
	if validSymbols[stringToken] && c == '\'' {
		return scanQuoted(lexer, stringToken, true, true)
	}
	if validSymbols[quotedIdentifier] && c == '"' {
		return scanQuoted(lexer, quotedIdentifier, true, false)
	}
	ctx := contextArgument
	if validSymbols[optionWord] {
		ctx = contextOption
	}
	if ctx == contextArgument && !validSymbols[word] {
		return false
	}
	return s.scanText(lexer, validSymbols, opts, ctx, false, 0)
}

// scanSQL is scan_sql. It scans a token of SQL, or the name of a meta
// command.
func (s *scanner) scanSQL(lexer *abi.Lexer, validSymbols []bool, opts Options) bool {
	for !lexer.EOF() && isSpace(lexer.Lookahead) {
		skip(lexer)
	}
	if lexer.EOF() {
		return false
	}
	c := lexer.Lookahead
	if c == '\\' {
		advance(lexer)
		if lexer.Lookahead == ';' || lexer.Lookahead == ':' {
			// \; and \: put the character in the statement, as psql does
			d := lexer.Lookahead
			s.resolveEscape(d)
			advance(lexer)
			lexer.MarkEnd()
			return s.scanText(lexer, validSymbols, opts, contextSQL, true, d)
		}
		return s.scanCommandName(lexer, validSymbols)
	}
	if c == ';' && s.depth == 0 && s.endsStatement(opts) {
		advance(lexer)
		lexer.MarkEnd()
		s.resetBlocks()
		lexer.ResultSymbol = semicolon
		return true
	}
	if c == '\'' {
		escapes := opts.BackslashEscapes || s.escapes != 0
		s.escapes = 0
		s.resolveBegin()
		s.scanString(opts)
		return scanQuoted(lexer, stringToken, false, escapes)
	}
	if c == '"' || (c == '`' && opts.Backticks) {
		// with the option BackslashEscapes, a backslash escapes in "...", but
		// not in backticks
		escapes := c == '"' && opts.BackslashEscapes
		s.resolveBegin()
		s.scanName()
		return scanQuoted(lexer, quotedIdentifier, false, escapes)
	}
	if c == '[' && opts.Brackets {
		s.resolveBegin()
		s.scanName()
		return scanBracket(lexer)
	}
	return s.scanText(lexer, validSymbols, opts, contextSQL, false, 0)
}

// newScanner returns a new scanner with the default options.
//
// newScanner is tree_sitter_usql_external_scanner_create.
func newScanner() *scanner { return &scanner{options: defaultOptions} }

// Serialize writes the depth in its first 4 bytes, in little-endian order,
// then base, command, block, pending, level, variable, anonymous, routines,
// escapes, unit and subprograms.
//
// Serialize is tree_sitter_usql_external_scanner_serialize.
func (s *scanner) Serialize(buffer []byte) int {
	binary.LittleEndian.PutUint32(buffer, s.depth)
	buffer[4] = s.base
	buffer[5] = s.command
	buffer[6] = byte(s.block)
	buffer[7] = byte(s.pending)
	buffer[8] = s.level
	buffer[9] = byte(s.variable)
	buffer[10] = s.anonymous
	buffer[11] = s.routines
	buffer[12] = s.escapes
	buffer[13] = byte(s.unit)
	buffer[14] = s.subprograms
	return serializedSize
}

// Deserialize reads the bytes that Serialize writes, or resets the scanner
// when there are none.
//
// Deserialize is tree_sitter_usql_external_scanner_deserialize.
func (s *scanner) Deserialize(buffer []byte) {
	s.depth = 0
	s.base = 0
	s.command = 0
	s.variable = variableUnknown
	s.escapes = 0
	s.resetBlocks()
	if len(buffer) == serializedSize {
		s.depth = binary.LittleEndian.Uint32(buffer)
		s.base = buffer[4]
		s.command = buffer[5]
		s.block = block(buffer[6])
		s.pending = pending(buffer[7])
		s.level = buffer[8]
		s.variable = variable(buffer[9])
		s.anonymous = buffer[10]
		s.routines = buffer[11]
		s.escapes = buffer[12]
		s.unit = unit(buffer[13])
		s.subprograms = buffer[14]
	}
}

// Scan scans one token with the options of the scanner.
//
// Scan is tree_sitter_usql_external_scanner_scan.
func (s *scanner) Scan(lexer *abi.Lexer, validSymbols []bool) bool {
	opts := s.options
	if lexer.Lookahead != ':' {
		// variableCheck keeps what it found only for the colon after it
		s.variable = variableUnknown
	}
	if lexer.Lookahead != '\'' {
		// escapes holds only for the quote right after the text
		s.escapes = 0
	}
	if validSymbols[errorSentinel] {
		// In the recovery from an error every token is valid, so the text is
		// read as SQL.
		return s.scanSQL(lexer, validSymbols, opts)
	}
	if validSymbols[variableName] {
		n := 0
		for isVariableChar(lexer.Lookahead) && !lexer.EOF() {
			advance(lexer)
			n++
		}
		lexer.MarkEnd()
		lexer.ResultSymbol = variableName
		return n > 0
	}
	if validSymbols[closeSingleQuote] || validSymbols[closeDoubleQuote] || validSymbols[closeBrace] {
		c := lexer.Lookahead
		switch {
		case validSymbols[closeSingleQuote] && c == '\'':
			lexer.ResultSymbol = closeSingleQuote
		case validSymbols[closeDoubleQuote] && c == '"':
			lexer.ResultSymbol = closeDoubleQuote
		case validSymbols[closeBrace] && c == '}':
			lexer.ResultSymbol = closeBrace
		default:
			return false
		}
		advance(lexer)
		lexer.MarkEnd()
		return true
	}
	if validSymbols[commandBase] && !isNameEnd(lexer) {
		return s.scanCommandBase(lexer)
	}
	if validSymbols[modifier] && !isNameEnd(lexer) {
		advance(lexer)
		lexer.MarkEnd()
		lexer.ResultSymbol = modifier
		return true
	}
	if validSymbols[backtickText] || validSymbols[backtickClose] {
		if validSymbols[backtickClose] && lexer.Lookahead == '`' {
			advance(lexer)
			lexer.MarkEnd()
			lexer.ResultSymbol = backtickClose
			return true
		}
		if validSymbols[backtickText] {
			n := 0
			for !lexer.EOF() && lexer.Lookahead != '`' && !isNewline(lexer.Lookahead) {
				advance(lexer)
				n++
			}
			if n > 0 {
				lexer.MarkEnd()
				lexer.ResultSymbol = backtickText
				return true
			}
		}
		// a backtick with no end runs to the end of the line, which ends the
		// arguments
	}
	if validSymbols[commandEnd] || validSymbols[optionClose] || validSymbols[optionWord] ||
		validSymbols[optionEquals] {
		return s.scanArguments(lexer, validSymbols, opts)
	}
	return s.scanSQL(lexer, validSymbols, opts)
}
