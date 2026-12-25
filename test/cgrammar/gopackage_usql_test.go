package cgrammar

import (
	"bytes"
	"fmt"
	"math/rand/v2"
	"path/filepath"
	"reflect"
	"strings"
	"testing"

	"github.com/xo/transit/grammars/usql"
	"github.com/xo/transit/internal/abi"
)

func init() {
	goPackages = append(goPackages, goPackage{"usql", usql.Language})
}

// usqlOptionSets are the options of the families of dialects of D101, which
// had a grammar each before D108, sets with BeginEndBlocks (D112), sets with
// AnonymousBlocks (D128), and sets with Batches. The test builds the C
// scanner once for each of them (D108). The options of SQL Server, Oracle,
// Firebird, SAP HANA and Trino with BeginEndBlocks are those of
// standard_blocks, and postgres with BeginEndBlocks reaches the branches of
// dollar quotes. The options of Oracle are those of standard_anonymous, and
// mysql_anonymous_batches reaches the options together. Each set of a SQL
// dialect has DashComments. neo4j, postgres_no_dash and anonymous_no_dash do
// not, so that -- is text in a statement, in a block and in a batch (D139).
// sqlite, sqlserver_blocks and brackets_anonymous_batches have Brackets, so
// that [ starts a quoted identifier in a statement, in a block and in a
// batch, and the other sets do not (D140). default holds the default
// options. It and the sets of MySQL have BackslashEscapes, so that a
// backslash escapes in a string and in a name in double quotes in a
// statement, in a block and in a batch, and the other sets do not (D142).
// postgres, postgres_blocks and sqlserver_blocks have NestedComments, so that
// a block comment holds another one in a statement and in a block, and the
// other sets do not (D170). The first set must be default, because
// TestUsqlScannerOptionsDiffer compares the other sets with it.
var usqlOptionSets = []struct {
	name string
	opts usql.Options
}{
	{"default", usql.Options{DollarQuotes: true, BlockComments: true, DashComments: true, BackslashEscapes: true}},
	{"postgres", usql.Options{DollarQuotes: true, BlockComments: true, DashComments: true, NestedComments: true}},
	{"mysql", usql.Options{BlockComments: true, HashComments: true, Backticks: true, DashComments: true, BackslashEscapes: true}},
	{"sqlite", usql.Options{BlockComments: true, Backticks: true, DashComments: true, Brackets: true}},
	{"standard", usql.Options{BlockComments: true, DashComments: true}},
	{"cql", usql.Options{DollarQuotes: true, BlockComments: true, SlashComments: true, DashComments: true}},
	{"plain", usql.Options{}},
	{"mysql_blocks", usql.Options{BlockComments: true, HashComments: true, Backticks: true, BeginEndBlocks: true, DashComments: true, BackslashEscapes: true}},
	{"standard_blocks", usql.Options{BlockComments: true, BeginEndBlocks: true, DashComments: true}},
	{"postgres_blocks", usql.Options{DollarQuotes: true, BlockComments: true, BeginEndBlocks: true, DashComments: true, NestedComments: true}},
	{"standard_anonymous", usql.Options{BlockComments: true, BeginEndBlocks: true, AnonymousBlocks: true, DashComments: true}},
	{"anonymous", usql.Options{BlockComments: true, AnonymousBlocks: true, DashComments: true}},
	{"cql_batches", usql.Options{DollarQuotes: true, BlockComments: true, SlashComments: true, Batches: true, DashComments: true}},
	{"mysql_blocks_batches", usql.Options{BlockComments: true, HashComments: true, Backticks: true, BeginEndBlocks: true, Batches: true, DashComments: true, BackslashEscapes: true}},
	{"mysql_anonymous_batches", usql.Options{BlockComments: true, HashComments: true, Backticks: true, BeginEndBlocks: true, AnonymousBlocks: true, Batches: true, DashComments: true, BackslashEscapes: true}},
	{"neo4j", usql.Options{BlockComments: true, SlashComments: true, Backticks: true}},
	{"postgres_no_dash", usql.Options{DollarQuotes: true, BlockComments: true}},
	{"anonymous_no_dash", usql.Options{BlockComments: true, BeginEndBlocks: true, AnonymousBlocks: true, Batches: true}},
	{"sqlserver_blocks", usql.Options{BlockComments: true, BeginEndBlocks: true, DashComments: true, Brackets: true, NestedComments: true}},
	{"brackets_anonymous_batches", usql.Options{BlockComments: true, BeginEndBlocks: true, AnonymousBlocks: true, Batches: true, DashComments: true, Brackets: true}},
}

// usqlDefine returns the C macro of src/scanner.c of the usql grammar that
// sets the options opts, such as USQL_OPTIONS=3. Field i of usql.Options is
// the flag 1<<i of src/scanner.c, so a new field needs no change here.
func usqlDefine(opts usql.Options) string {
	v := reflect.ValueOf(opts)
	n := 0
	for i := range v.NumField() {
		if v.Field(i).Bool() {
			n |= 1 << i
		}
	}
	return fmt.Sprintf("USQL_OPTIONS=%d", n)
}

// loadUsql builds and loads the C grammar of the usql grammar with the
// options opts, and returns it with the inputs of the corpus, of the cases
// of testdata/options of the package, and of usqlScannerInputs.
func loadUsql(t *testing.T, opts usql.Options) (*Grammar, [][]byte) {
	t.Helper()
	g, examples := loadGoPackageDefines(t, goPackage{"usql", usql.Language}, usqlDefine(opts))
	root, _ := setup(t)
	more, err := ReadCorpus(filepath.Join(root, "grammars", "usql", "testdata", "options"))
	if err != nil {
		t.Fatal(err)
	}
	examples = append(examples, more...)
	inputs := make([][]byte, 0, len(examples)+len(usqlScannerInputs))
	for _, e := range examples {
		inputs = append(inputs, e.Input)
	}
	for _, s := range usqlScannerInputs {
		inputs = append(inputs, []byte(s))
	}
	return g, inputs
}

// usqlScannerInputs are inputs that reach each branch of the scanner of the
// usql grammar: each kind of token, the end of the input in each loop, each
// option, and characters that are not ASCII.
var usqlScannerInputs = []string{
	// statements, parentheses and escapes
	"select 1; select 2",
	"select (1; (2)); x",
	"select ) ; (",
	"select \\;\\: \\x",
	"\\;a;\\:b",
	"((((",
	";;;",
	"select 1\r\n\\g\r\n",
	// strings, quoted identifiers, backticks and dollar quotes
	"select 'a''b', 'c\\'d', 'e",
	"select 'a\\",
	// backslashes in strings, which escape only with BackslashEscapes or in
	// E'...' (D142)
	"select 'C:\\data\\'; select 2;",
	"select 'a\\''; select 2;",
	"select 'it''s', '\u8868\\'; select 2;",
	"select E'a\\'b', e'a\\\\'; select 2;",
	"select name'x\\', 1e'y\\', E 'z\\', $E'w\\'; select 2;",
	"select (E'a\\'b'), /* c */E'\\'', :E'v\\', ::e'u\\'; select 2;",
	"E'a\\'b'; select 2;",
	"\\E'a\\'b'; select 2;",
	"select E\\;E'a\\'b'; select 2;",
	"select x\\:e'a\\'b'; select 2;",
	"select E",
	"select E'",
	"select E'\\",
	"create procedure p() begin select 'a\\';b', E'c\\';d'; end; select 2;",
	"create procedure p() begin'a\\';b'; end; select 2;",
	"create procedure p() beginE'a\\';b'; end; select 2;",
	"begin batch insert into t (a) values ('C:\\', E'\\''); apply batch; select 2;",
	"begin select 'C:\\'; end; select 2;",
	"\\echo 'a\\'b' 'C:\\' E'x\\'\nselect 2;",
	"\\g (format='a\\'b' x=:'c\\'d')\nselect 2;",
	"select \"a\\\", `b\\`, [c\\]; select 2;",
	// backslashes in names in double quotes, which escape only with
	// BackslashEscapes (D142)
	"select \"a\\\"b\"; select 2;",
	"select \"a\\\\\"; select 2;",
	"select \"a\\\"\"b\", \"c\"\"\\\"; select 2;",
	"select \"a\\",
	"create procedure p() begin select \"a\\\";b\"; end; select 2;",
	"create procedure p() begin\"a\\\";b\"; end; select 2;",
	"begin batch insert into t (\"a\\\";b\") values (1); apply batch; select 2;",
	"\\echo \"a\\\" 'b'\nselect 2;",
	"\\g (format=\"a\\\" x=:\"c\\\")\nselect 2;",
	"select \"a\"\"b\", \"c",
	"select `a``b`, `c",
	"select $$a$$, $t$b$t$, $t$c$u$d$t$, $1, a$b$, $$e",
	"select $t$x$t",
	"select $_x$ y $_x$, $\u00e9$ z $\u00e9$",
	"select $" + string(bytes.Repeat([]byte("a"), 130)) + "$",
	"$$",
	"$a",
	// comments
	"select 1 -- a\n; -- b",
	"select /* a ; */ 1; /* b",
	// block comments that nest only with NestedComments (D170)
	"select 1 /* a /* n */ b */; select 2;",
	"select 4 /* a /* n */ ; */; select 2;",
	"select 5 /* a /* n; */ b */; select 2;",
	"select 1 /* a /* n */ + 1; select 2;",
	"/* /* */ */ select 1;",
	"/* a /* n */ b */ select count(*) as c from t;",
	"select 1 /* ; /* ; /* ; */ ; */ ; */; select 2;",
	"select 1 /* ' /* \" */ $$ */; select 2;",
	"select 1 /*/ a */; /**/ /***/ /*/**/*/ /*//**/*/ /**/*/ select 2;",
	"select 1 /* a /* b */; select 2;",
	"/* /*",
	"/* /* */ *",
	"/* /* */ /",
	"create procedure p() begin /* a /* end; */ end; */ select 1; end; select 2;",
	"select 1 # a; b\n;",
	"select 1 // a; b\n;",
	"select 1 - 2 / 3 -",
	"--",
	"/*",
	"#",
	"//",
	// variables
	"select :a, :'b', :\"c\", :{?d}, ::e, :::f",
	"select :'a b', :\"c d\", :'', :\"\", :'e",
	"select :{x}, :{?}, :{?y, :{?z z}",
	"select a:b, a:'c', a:\"d\", a:{?e}, a::f, a:",
	":",
	":'",
	":{",
	":{?",
	"select :\u540d, :'\u00f1'",
	"select :'a b' :\"c d\" :'a' :\"b\" :'' :\"\" :' :\" :'a :\"b",
	"select x:'a b', (:'c')",
	"\\echo :'a b' :\"c d\" :' :\"",
	"\\g (a=:'b c' d=:\"e f\" g=:'h' :'i j'=k l=:'m",
	"\\g (:'a'=b)",
	// meta commands
	"\\q",
	"\\dS+ a \\dtv \\dvt \\dtq \\d+S \\dfnS+",
	"\\lo_list+ \\include_relative x",
	"\\echo'a' \\'b'",
	"\\ \n\\",
	"\\",
	"\\\\ select 1",
	"\\x \\\\ \\\\",
	"\\! ls -l 'a\\b' \"c\\d\" \\p",
	"\\!",
	"\\! \n",
	"\\!x",
	"\\echo a b\tc \\p",
	"\\echo 'a''b' \"c\"\"d\" 'e\\'f' 'g",
	"\\echo 'a\\",
	"\\echo \"a",
	"\\echo a'b'c\"d\"e",
	"\\echo :a :'b' :\"c\" :{?d} x:y x::y x:'y z' x:",
	"\\echo `date` x`y`z `a",
	"\\echo `",
	"\\echo ``",
	"\\echo `a\nselect 1; \\echo ` b\n\\echo `\\p",
	"\\o |cat \\x",
	"\\o | ",
	"\\g |",
	"\\g (a=b c 'd'=e f=:g h=\"i\" j='k') file",
	"\\g (a=b",
	"\\g (a=",
	"\\g (",
	"\\g (\n)",
	"\\g ((a)",
	"\\chart bar (x=1)",
	"\\echo (a)",
	"\\copy a b 'select 1' t(a,b)",
	"\\if :a\nselect 1;\n\\elif b\n\\else\n\\endif",
	"\\echo -- a /* b */ # c",
	"\\echo \u00e9\u00e8 \\\u00e9",
	"\\" + string(bytes.Repeat([]byte("d"), 40)),
	"\\d\x01x",
	// the error recovery and mixed inputs
	"select 1 \\g ) (\nselect ';",
	"\\set a `b\nselect :'c",
	"select $$ \\g $$ \\g",
	"(\\g\n)",
	"\\g (=)",
	"\u00a0select\u2028:x",
	// the blocks of stored programs (D112)
	"create procedure p() begin select 1; end; select 2",
	"CREATE PROCEDURE p() BEGIN; END; x",
	"CREATE PROCEDURE p() BEGIN(1); x; END; y",
	"CREATE PROCEDURE p() BEGIN WORK; x; END; y",
	"CREATE PROCEDURE p() BEGIN /* a */ BEGIN TRANSACTION; END; x; END; y",
	"CREATE PROCEDURE p() BEGIN x; END) y; END END; z",
	"CREATE PROCEDURE p() BEGIN a.end; @end; $end; #end; [end]; b$end; END; x",
	"CREATE PROCEDURE p() BEGIN case x when 1 then end case; END CASE; END; y",
	"CREATE PROCEDURE p() BEGIN IF a THEN END IF; LOOP END LOOP; WHILE b DO END WHILE; REPEAT UNTIL c END REPEAT; END; x",
	"CREATE PROCEDURE p() BEGIN -- a\nBEGIN TRY x; END TRY BEGIN CATCH y; END CATCH END; z",
	"CREATE PROCEDURE p() BEGIN x; END 'a'; y",
	"CREATE PROCEDURE p() BEGIN x; END",
	"CREATE PROCEDURE p() BEGIN",
	"CREATE PROCEDURE p() BEGIN x; \\ y; END; z",
	"CREATE PROCEDURE p() BEGIN x \\; y; END; z",
	"CREATE PROCEDURE p() BEGIN :a; :'b'; END; c",
	"CREATE PROCEDURE p() BEGIN `end`; \"end\"; 'end'; -- end\n /* end */ # end\n END; x",
	"CREATE PROCEDURE p() BEGIN averyveryverylongidentifier; END averyveryverylongidentifier; x",
	"CREATE PROCEDURE p() BEGIN \u00e9nd; END \u00e9; x",
	"CREATE PROCEDURE p() BEGIN $$ end; $$; $t$ x $t$; END; y",
	"CREATE PROCEDURE p() " + strings.Repeat("BEGIN x ", 300) + strings.Repeat("END; ", 300) + "y; z",
	"CREATE DEFINER = root@localhost PROCEDURE p() BEGIN x; END; y",
	"CREATE DEFINER=`a`@`b` FUNCTION f() BEGIN x; END; y",
	"CREATE DEFINER = CURRENT_USER EVENT e DO BEGIN x; END; y",
	"CREATE DEFINER = x VIEW v AS SELECT 1; BEGIN; y",
	"CREATE OR REPLACE AGGREGATE FUNCTION f() BEGIN x; END; y",
	"CREATE TEMP TRIGGER t BEGIN x; END; y",
	"CREATE CONSTRAINT TRIGGER t BEGIN x; END; y",
	"CREATE NONEDITIONABLE PROCEDURE p IS BEGIN x; END; y",
	"CREATE TABLE t (begin int); x",
	"SELECT 1; CREATE PROCEDURE p() BEGIN x; END; y",
	"(CREATE PROCEDURE p() BEGIN x; END); y",
	"CREATE PROCEDURE p IS v NUMBER; BEGIN x; END; y",
	"CREATE PROCEDURE p AS v NUMBER; w NUMBER; BEGIN x; END; y",
	"CREATE PROCEDURE p AS BEGIN x; END; y",
	"CREATE PROCEDURE p AS SELECT 1; y",
	"CREATE PROCEDURE p AS RETURN; y",
	"CREATE PROCEDURE p AS PRINT 1; y",
	"CREATE PROCEDURE p AS IF a; y",
	"CREATE PROCEDURE p AS WHILE a; y",
	"CREATE PROCEDURE p AS LANGUAGE C; y",
	"CREATE PROCEDURE p AS EXTERNAL; y",
	"CREATE PROCEDURE p AS 'body'; y",
	"CREATE PROCEDURE p AS $$ body $$; y",
	"CREATE PROCEDURE p AS (x); y",
	"CREATE PROCEDURE p AS; y",
	"CREATE PROCEDURE p (a int AS b) x; y",
	"CREATE PROCEDURE p WITH x AS y; z",
	"CREATE PROCEDURE p CALL q; y",
	"CREATE PROCEDURE p DELETE; INSERT; UPDATE; y",
	"CREATE PROCEDURE p EXEC a; EXECUTE b; MERGE c; REPLACE d; VALUES e; SET f; y",
	"CREATE PROCEDURE p DECLARE x; BEGIN y; END; z",
	"CREATE TRIGGER t DECLARE x; BEGIN y; END; z",
	"CREATE TRIGGER t AS x; y",
	"CREATE FUNCTION f RETURN NUMBER IS BEGIN RETURN 1; END; y",
	"CREATE PROC p AS BEGIN DISTRIBUTED TRANSACTION; TRAN; END; x",
	"create Procedure P() Begin x; End; y",
	// the batches of CQL
	"BEGIN BATCH INSERT x; UPDATE y; APPLY BATCH; z",
	"begin unlogged batch x; apply batch; Begin Counter Batch y; Apply Batch; z",
	"BEGIN BATCH x; APPLY; APPLY y; APPLY -- a\n BATCH; z",
	"BEGIN BATCH x; apply/* a */batch; z",
	"BEGIN BATCH x; APPLY 'BATCH'; y; APPLY BATCH; z",
	"BEGIN BATCH x; (APPLY BATCH; y); APPLY BATCH; z",
	"BEGIN BATCH x; \\g\nselect 1; y",
	"BEGIN BATCH x;",
	"BEGIN TRANSACTION; x; BEGIN; y; BEGIN UNLOGGED; z; BEGIN COUNTER x; y",
	"x; BEGIN BATCH y; APPLY BATCH; BEGIN BATCH",
	"SELECT 1 BEGIN BATCH x; y",
	"CREATE PROCEDURE p() BEGIN BATCH x; END; y; BEGIN BATCH z; APPLY BATCH; w",
	// the anonymous blocks of PL/SQL (D128)
	"begin\n  null;\n" + "  null;\nend;\nselect 3 from dual;",
	"BEGIN x; END; BEGIN WORK; y; END; z",
	"BEGIN " + "BEGIN TRANSACTION; x; END; y; END; z",
	"BEGIN x; BEGIN :a := 1; END; y; END; z",
	"BEGIN x; BEGIN; y; END; z; END; w",
	"BEGIN(1); x; END; y",
	"DECLARE v NUMBER; w NUMBER; BEGIN x; END; y",
	"DECLARE v NUMBER; BEGIN :a := 1; END; y",
	"DECLARE v NUMBER; BEGIN WORK; END; y",
	"declare\n  v number;\nbegin\n  declare w number; begin null; end;\n" + "end;\nselect 1 from dual;",
	"BEGIN IF a THEN x; END IF; LOOP y; END LOOP; CASE b WHEN 1 THEN z; END CASE; END; w",
	"BEGIN x := CASE WHEN a THEN 1 ELSE 2 END; END lbl; y",
	"BEGIN x; END\n/\nselect 1;",
	"BEGIN x;\n  /  \n y;",
	"BEGIN x;\n/",
	"BEGIN x;\r\n/\r\ny;",
	"BEGIN x;\n/ y; END; z",
	"BEGIN x;\n/2; END; z",
	"BEGIN x;\n/* a */ y; END; z",
	"BEGIN x;\n// a\n y; END; z",
	"BEGIN x;\n-- a\n/\ny;",
	"BEGIN x;\n/* a */\n/\ny;",
	"BEGIN x; /* a */ /\ny; END; z",
	"BEGIN x := (1;\n/\ny;",
	"BEGIN x; 'a'\n/\ny;",
	"BEGIN x;\n\t/\t\ny;",
	"BEGIN x\n/\n/\ny;",
	"select 1\n/\nselect 2;",
	"/\nselect 1;",
	"x; /* a */ BEGIN y; END; z",
	"-- a\nDECLARE x; BEGIN y; END; z",
	"(BEGIN x; END); y",
	"SELECT 1 BEGIN x; END; y",
	"BEGIN x; \\g\nselect 1; y",
	"BEGIN x; :'a'; :\"b\"; END; y",
	"BEGIN x; $$ end; $$; END; y",
	"BEGIN BATCH x; APPLY BATCH; y",
	"DECLARE @x int; SELECT @x; y",
	"CREATE PROCEDURE p IS BEGIN x; END\n/\ny;",
	"BEGIN " + strings.Repeat("BEGIN x; ", 300) + strings.Repeat("END; ", 301) + "y; z",
	// a line with only a slash, which is the text of a statement (D138)
	"declare\n  x number;\nbegin\n  x := 1;\nend;\n/\nselect 'last' as s from dual;\n",
	"create or replace procedure p as begin null; end;\n/\nselect 1 from dual;",
	"select 1 from dual\n/\nselect 2 from dual;",
	"select 1;\n/\n/\nselect 2;",
	"  /  \nselect 1;",
	"\t/",
	"/",
	"x /\ny;",
	"x;/\ny;",
	"select (1\n/\nselect 2;",
	"select 1 -- a\n/\n\\g\n/",
	"\\g\n/\nselect 1;",
	"\\echo a\n  /\nselect 1;",
	"select 'a\n/\n';",
	"select \"a\n/\n\";",
	"select $$a\n/\n$$;",
	"select 1 /* a\n/\n*/;",
	"select 1 /* a */\n/\nselect 2;",
	"select :'a'\n/\nselect 2;",
	"select 1\n/ 2;",
	"select 1\n/2;",
	"select (a\n/\n) from dual;",
	"select (a\n/\n) from dual\n/\nselect 2;",
	"select ((a\n  /  \n)\n/\n)\n/\nselect 2;",
	"begin\n  x := f(1\n  /\n  );\nend;\n/\nselect 3;",
	"begin\n  null;\n/\nselect 4;",
	"select (a /* b\n/\n*/\n/\n) from dual;",
	"select ('a\n/\n'\n/\n);",
	"select (a\n\\g\n/\nselect 1;",
	"select (a\n/",
	// a PL/SQL unit whose inner ; the script escapes as \; (D138)
	"create or replace function f return number as n number\\; begin return n\\; end;\nselect 1;",
	// a BEGIN that starts a transaction in an anonymous block (D131)
	"BEGIN x; BEGIN WORK; y; END; z",
	"BEGIN x; begin transaction; y; END; z",
	"BEGIN x; Begin ; y; END; z",
	"BEGIN x; BEGIN TRAN; y; END; z; END; w",
	"BEGIN x; BEGIN DISTRIBUTED TRANSACTION; y; END; z; END; w",
	"DECLARE v NUMBER; BEGIN x; BEGIN WORK; y; END; z",
	"BEGIN x; BEGIN /* a */ WORK; y; END; z",
	"BEGIN x; BEGIN 'a'; y; END; z; END; w",
	// EXECUTE BLOCK and DO BEGIN (D130)
	"execute block as\ndeclare x int;\nbegin\n  x = 1;\n  x = 2;\nend;\nselect 1;",
	"execute block returns (n int) as\nbegin\n  n = 1;\n  suspend;\nend;\nselect 1;",
	"do begin\n  declare x int;\n  x = 1;\n  select :x from dummy;\nend;\nselect 1;",
	"EXECUTE BLOCK (a INT = ?) AS DECLARE VARIABLE i INT; BEGIN WHILE (i < a) DO BEGIN i = i + 1; END END; y",
	"Execute -- a\n Block AS BEGIN x; END; y",
	"DO /* a */ BEGIN x; BEGIN y; END; z; END; w",
	"EXECUTE PROCEDURE p; EXECUTE STATEMENT 'x; y'; z",
	"EXECUTE 'BLOCK'; BEGIN x; END; y",
	"EXECUTE (BLOCK) AS BEGIN x; END; y",
	"EXECUTE BLOCK; x; y",
	"DO 1; DO 'BEGIN x'; DO $$ BEGIN x; END $$; DO (BEGIN); y",
	"DO SLEEP(1); x; DO @a := 1; y",
	"DO BEGIN; x; END; y",
	"x; DO BEGIN y; END; z",
	"SELECT 1 DO BEGIN x; END; y",
	"SELECT 1; EXECUTE BLOCK AS BEGIN x; END; y",
	"(DO BEGIN x; END); y",
	"DO BEGIN x; \\g\nselect 1; y",
	"EXECUTE BLOCK AS BEGIN x; END\n/\ny;",
	"DO BEGIN " + "BEGIN WORK; x; END; y",
	// WITH FUNCTION (D134)
	"WITH FUNCTION f() RETURNS int BEGIN DECLARE a int; RETURN a; END SELECT f(); y",
	"with function f() returns int return 1 select f(); y",
	"WITH /* a */ Function f() BEGIN x; END, FUNCTION g() BEGIN IF x THEN y; END IF; END SELECT 1; z",
	"WITH FUNCTION f() BEGIN x; END SELECT begin FROM t; y",
	"WITH FUNCTION f() RETURNS int RETURN (SELECT 1) , FUNCTION g() BEGIN x; END SELECT 1; y",
	"WITH FUNCTION f() BEGIN CASE x WHEN 1 THEN y; END CASE; END VALUES 1; z",
	"WITH q AS (SELECT 1) SELECT begin FROM q; y",
	"WITH 'FUNCTION' BEGIN x; END; y",
	"WITH (FUNCTION) BEGIN x; END; y",
	"WITH FUNCTION f() BEGIN WORK; x; y",
	"WITH FUNCTION f() BEGIN x; \\g\nselect 1; y",
	"x; WITH FUNCTION f() BEGIN y; END SELECT 1; z",
	"SELECT 1 WITH FUNCTION f() BEGIN x; END; y",
	"WITH FUNCTION f() BEGIN x; END\n/\ny;",
	// a variable right after a BEGIN or an END (D112, D128)
	"create trigger t before update on d for each row begin :new.x := 1; end;\nselect 1 from dual;",
	"create trigger t before insert on d for each row begin :x := 1; end; y",
	"CREATE TRIGGER t BEFORE INSERT ON d FOR EACH ROW BEGIN :'a' := 1; :\"b\" := 2; END; y",
	"CREATE TRIGGER t BEFORE INSERT ON d FOR EACH ROW BEGIN :{?a}; END; y",
	"CREATE TRIGGER t BEFORE INSERT ON d FOR EACH ROW BEGIN IF :new.a > 0 THEN BEGIN :new.b := :old.b; END; END IF; :new.c := 1; END; y",
	"create trigger t before insert on d for each row declare k number; begin :old.y := k; end; y",
	"create procedure p() begin set @a = :x; end; y",
	"create procedure p() begin:x; end; y",
	"create procedure p() begin :'a b'; end; y",
	"create procedure p() begin :\"a\" ; end; y",
	"create procedure p() begin :{a}; end; y",
	"create procedure p() begin :{?a; end; y",
	"create procedure p() begin ::x; end; y",
	"create procedure p() begin :x\\g\nselect 1; y",
	"create procedure p() begin x; end :x; y; z",
	"create procedure p() begin x; end:'a'; y; z",
	"create procedure p() as :x begin y; end; z",
	"create procedure p() as :'a'; y",
	"begin :x := 1; end; y",
	"declare y number; begin :old.y := y; end; z",
	"begin x; begin :y; end; :z; end; w",
	"execute block as begin :x; end; y",
	"do begin :x; end; y",
	"do :x; begin y; end; z",
	"with function f() returns int begin :x; end select f(); y",
	"begin batch :x; apply batch; y",
	"\\echo :x begin :y\nbegin :z; end; w",
	// a character that is not ; right after a BEGIN (D112, D128)
	"create trigger t before update on d for each row begin <<l>> null; end;\nselect 1 from dual;",
	"create procedure p() begin (select 1); end; y",
	"create procedure p() begin 'x'; end; y",
	"create procedure p() begin \"x\" := 1; end; y",
	"create procedure p() begin `t`.a = 1; end; y",
	"create procedure p() begin @a = 1; end; y",
	"create procedure p() begin #t.a = 1; end; y",
	"create procedure p() begin # c\n-1; end; y",
	"create procedure p() begin [t].a = 1; end; y",
	"create procedure p() begin -1; end; y",
	"create procedure p() begin /1; end; y",
	"create procedure p() begin 1; end; y",
	"create procedure p() begin $1; end; y",
	"create procedure p() begin $$x$$; end; y",
	"create procedure p() begin $a$ x $a$; end; y",
	"create procedure p() begin \\; end; y",
	"create procedure p() begin\\; x; end; y",
	"create procedure p() begin \\:x; end; y",
	"create procedure p() begin x:: y; end; z",
	"create procedure p() begin /* c */ -- d\n<<l>> begin (x); end; x; end; y",
	"create procedure p() begin -- c\n; y",
	"create procedure p() begin /* c */ work; y",
	"create procedure p() begin (x); begin 'y'; end; x; end; z",
	"create procedure p() begin",
	"create procedure p() begin -- c",
	"begin <<a>> begin <<b>> null; end; x; end; y",
	"begin (select 1 from dual); end; y",
	"begin x; begin \"y\" := 1; end; x; end; z",
	"begin x; begin -1; end; x; end; z",
	"begin x; begin; end; y",
	"begin x; begin tran (y); end; x; end; z",
	"execute block as begin (x); end; y",
	"do begin 'x'; end; y",
	"with function f() returns int begin (x); end select f(); y",
	"CREATE PROCEDURE dbo.p AS BEGIN TRAN; COMMIT; y",
	// a package spec, a package body and a type body of PL/SQL (D144)
	"create package pk as function f return number; procedure p(a number); end pk; y",
	"create or replace noneditionable package pk authid current_user accessible by (package q) is x number; end; y",
	"create package body pk as function f return number is v number; begin if v > 0 then return 1; end if; loop exit; end loop; return v; end f; begin x; end pk; y",
	"create package body pk as procedure p is procedure q is begin null; end; begin q; end p; end; y",
	"create package body pk as function f return number as language c name \"f\"; procedure p is external library l; begin x; end; y",
	"create package body pk as procedure p as 'x'; begin y; end; z",
	"create package pk as function f return number\\; procedure p\\; end pk; y",
	"create package pk as\\;function f return number\\;end pk; y",
	"create package body pk as c number := case when a then 1 end; procedure p is begin case x when 1 then y; end case; end p; end; z",
	"create package body \"pk\" as procedure p is begin null; end p; end; y",
	"create package body [pk] as procedure p is begin null; end p; end; y",
	"create package `pk` as x number; end; y",
	"create package body hr.pk as cursor c is select case when a then 1 end from t; begin null; end; y",
	"create package body pk as procedure p is begin x; end",
	"create package body pk as procedure p is begin x; \\g\nselect 1; y",
	"create package body pk as procedure p(a number default (1)) is begin x; end p; end; y",
	"create package pk wrapped a000000; y",
	"create package pk; y",
	"create package body as x; y",
	"create type body t as member function f return number is begin return 1; end p; end; y",
	"create type body t is constructor function t return self as result is begin return; end p; end; y",
	"create type t as object (a number); y",
	"create type body as (a int); y",
	"create type \"body\" as (a int); y",
	"create type [t] as table (a int); y",
	"CREATE TYPE body AS TABLE (a int); select 1;",
	"create package pk as\ufefffunction f return number; end; y",
	"begin create package body pk as x; end; y",
	// two dashes, which are a comment only with DashComments (D139)
	"MATCH (p:Person) RETURN p.name AS person, count{(p)--()} AS degree LIMIT 2;\nMATCH (m) RETURN m;",
	"(a)--(b)--(c)",
	"(a)-->(b); (a)<--(b); (a)-[r]-(b)",
	"RETURN 5--3;",
	"RETURN 5 - -3, 5---3, 5- -3;",
	"x--y; -- a; b\n;",
	"-- a\n-- b; c\nselect 1;",
	"select 1 --\n\\g\n--",
	"select 1 -- a \\g\n\\echo -- b\nselect 2",
	"--\\g\n-- \\echo a",
	"--;--",
	"-",
	"--'a;'--\"b;\"",
	"MATCH (n) // a; b\nRETURN n /* c; */;\n-- d; e",
	"create procedure p() begin -- a; b\n x; end; y",
	"create procedure p() begin--;\nx; end; y",
	"create procedure p() begin x; end -- a\n; y",
	"BEGIN x; -- END; y\nEND; z",
	"BEGIN-- a\nx; END; y",
	"BEGIN BATCH x; APPLY -- BATCH; y\nBATCH; z",
	"execute -- a\n block as begin x; end; y",
	"with function f() returns int begin -- end;\nreturn 1; end select f(); y",
	"select :a--b, a::--c, $$--d$$, $t--e",
	// square brackets, which quote a name only with Brackets (D140)
	"select 1 as [n\u00b0 d'entr\u00e9e]; select 2;",
	"select [a;b], [a\\b], [a/*b], [a]]b'c], [a--b], [a:x], [a\\;b]; select 2;",
	"select [\u8868\\]; select 2;",
	"select [a\nb\r\n\\g]; select 2;",
	"select [], [a]]], ]a; select 2;",
	"select '[a;', \"[b;\", `[c;`, $$[d;$$ /* [e; */ -- [f;\n; select 2;",
	"select :[a], :'[b]', [c]:d, [e]::int; select 2;",
	"select a[1], array[1,2]; select 2;",
	"select [a",
	"select [a]]",
	"select [",
	"[",
	"create procedure p() begin select [a;end;b]; end; select 2;",
	"create procedure p() begin[x] = 1; end; select 2;",
	"CREATE PROCEDURE dbo.p AS [x] BEGIN y; END; select 2;",
	"EXECUTE [dbo].[p;q]; select 2;",
	"execute [block] as begin x; end; select 2;",
	"do [begin] x; end; select 2;",
	"WITH [t;u] AS (SELECT 1) SELECT * FROM [t;u]; select 2;",
	"with function [f]() returns int begin return [a;b]; end select [f](); select 2;",
	"BEGIN [x;y]; END; select 2;",
	"BEGIN[x]; END; select 2;",
	"DECLARE [a;b] INT; BEGIN NULL; END; select 2;",
	"BEGIN BATCH insert into [t;u] values (1); APPLY [BATCH]; BATCH; select 2;",
	"\\echo [a;b] \\g\nselect 2;",
	// U+FEFF, the byte order mark, which is white space outside quotes and
	// comments (D141)
	"\ufeffselect 1;",
	"select 1;\ufeffselect 2;",
	" \ufeffselect 1;",
	"00000000;\ufeff",
	"select\ufeff1\ufeff;\ufeff",
	"\ufeff",
	" \ufeff \ufeff",
	"\\x\ufeff\\d\ufeffa\ufeff\n\ufeff\\p",
	"\\g\ufeff(\ufeffformat\ufeff=\ufeffcsv\ufeff)\ufeff",
	"\\echo\ufeff'\ufeff'\ufeff\"\ufeff\"\ufeff`\ufeff`",
	"\\!\ufeffls\ufeff",
	"select :\ufefffoo, :foo\ufeff, :'\ufeff', :'foo\ufeff', :{?\ufeff};",
	"select '\ufeff', \"\ufeff\", `\ufeff`, [\ufeff];",
	"select $$\ufeff$$, $\ufeff$, $a\ufeff$, x\ufeff$$a$$;",
	"select 1 /*\ufeff*/ -- \ufeff\n# \ufeff\n// \ufeff\n;",
	"begin\ufeff;",
	"begin\ufeffselect 1; end;",
	"create procedure p() begin\ufeffselect 1; end;\ufeffselect 2;",
	"create function f return number as\ufeffx number; begin return x; end;",
	"execute\ufeffblock as declare x int; begin x = 1; end;",
	"do\ufeffbegin select 1; end;",
	"with\ufefffunction f() returns int begin return 1; end select f();",
	"begin\ufeffbatch insert into t (a) values (1); apply\ufeffbatch;",
	"create procedure p() begin\ufeffcase\ufeffwhen 1 then select 1; end\ufeffcase; end\ufeff;",
	"select 'a\ufeffb",
	"select 1\ufeff\\g\ufeff\n",
}

// TestUsqlScannersMatchC compares the Go scanner of the usql grammar with
// its C scanner, built with the same options, for each set of options of
// usqlOptionSets, on each corpus input and on each input of
// usqlScannerInputs.
func TestUsqlScannersMatchC(t *testing.T) {
	t.Parallel()
	for _, set := range usqlOptionSets {
		t.Run(set.name, func(t *testing.T) {
			t.Parallel()
			g, inputs := loadUsql(t, set.opts)
			n, calls := compareScanners(t, g, usql.LanguageFor(set.opts), inputs)
			if calls == 0 {
				t.Errorf("the scanner was not called on %d inputs", n)
			}
			t.Logf("%d inputs, %d scanner calls", n, calls)
		})
	}
}

// TestUsqlScannerOptionsDiffer makes sure that each set of options of
// usqlOptionSets gives the C scanner and the Go scanner other trees than
// the default options on the cases of testdata/options, so that the test
// above compares scanners that read their options.
func TestUsqlScannerOptionsDiffer(t *testing.T) {
	t.Parallel()
	for _, set := range usqlOptionSets[1:] {
		t.Run(set.name, func(t *testing.T) {
			t.Parallel()
			g, inputs := loadUsql(t, set.opts)
			def, _ := loadUsql(t, usqlOptionSets[0].opts)
			differ := false
			for _, in := range inputs {
				got, _, err := g.CParse(in)
				if err != nil {
					t.Fatal(err)
				}
				want, _, err := def.CParse(in)
				if err != nil {
					t.Fatal(err)
				}
				if Diff(want, got) != "" {
					differ = true
					break
				}
			}
			if !differ {
				t.Error("expected another tree than with the default options for an input, got the same trees")
			}
		})
	}
}

// TestUsqlScannerDeserializeMatchesC gives random bytes to Deserialize of
// the Go scanner and of the C scanner of the usql grammar, and compares what
// Serialize writes after it. Every fifth run gives 13 bytes, the size of the
// state. The options do not change the state, so the test uses the default
// options.
func TestUsqlScannerDeserializeMatchesC(t *testing.T) {
	t.Parallel()
	g, _ := loadUsql(t, usqlOptionSets[0].opts)
	goCreate := tablesOf(usql.Language()).ExternalScanner.Create
	cCreate := tablesOf(g.Language).ExternalScanner.Create
	r := rand.New(rand.NewPCG(1, 2))
	for i := range 1000 {
		size := r.IntN(abi.SerializationBufferSize + 1)
		if i%5 == 0 {
			size = 13
		}
		in := make([]byte, size)
		for k := range in {
			in[k] = byte(r.Uint32())
		}
		goScanner, cScanner := goCreate(), cCreate()
		goScanner.Deserialize(in)
		cScanner.Deserialize(in)
		goBuf := make([]byte, abi.SerializationBufferSize)
		cBuf := make([]byte, abi.SerializationBufferSize)
		goN, cN := goScanner.Serialize(goBuf), cScanner.Serialize(cBuf)
		if goN != cN || !bytes.Equal(goBuf[:goN], cBuf[:cN]) {
			t.Fatalf("run %d with %d bytes: Serialize writes %x in Go and %x in C", i, len(in), goBuf[:goN], cBuf[:cN])
		}
	}
}
