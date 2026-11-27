package usql_test

import (
	"bytes"
	"context"
	"fmt"
	"log"

	"github.com/xo/transit"
	"github.com/xo/transit/grammars/usql"
)

// This example splits a script of Oracle into its statements, as usql does
// before it sends each one to the database. With the default options of
// Language, each ; ends a statement, so the body of the procedure and the
// anonymous block break into parts. With the options of Oracle, the scanner
// counts BEGIN and END, and each unit is one statement.
func Example_languageFor() {
	src := []byte(`CREATE PROCEDURE add_row (a IN NUMBER) IS
BEGIN
  INSERT INTO t VALUES (a);
  COMMIT;
END;
BEGIN add_row(1); END;
SELECT * FROM t;
`)
	oracle := usql.Options{BlockComments: true, BeginEndBlocks: true, AnonymousBlocks: true, DashComments: true}
	language := usql.LanguageFor(oracle)
	for _, test := range []struct {
		name     string
		language *transit.Language
	}{
		{"default", usql.Language()},
		{"oracle", language},
	} {
		parser := transit.NewParser()
		if err := parser.SetLanguage(test.language); err != nil {
			log.Fatal(err)
		}
		tree, err := parser.Parse(context.Background(), src, nil)
		if err != nil {
			log.Fatal(err)
		}
		fmt.Println(test.name)
		for n := range tree.RootNode().NamedChildren() {
			if n.Kind() != "statement" {
				continue
			}
			// print the first line of the statement
			text, _, _ := bytes.Cut([]byte(n.Text(src)), []byte("\n"))
			fmt.Printf("  %d: %s\n", n.StartPoint().Row+1, text)
		}
	}
	// Output:
	// default
	//   1: CREATE PROCEDURE add_row (a IN NUMBER) IS
	//   4: COMMIT;
	//   5: END;
	//   6: BEGIN add_row(1);
	//   6: END;
	//   7: SELECT * FROM t;
	// oracle
	//   1: CREATE PROCEDURE add_row (a IN NUMBER) IS
	//   6: BEGIN add_row(1); END;
	//   7: SELECT * FROM t;
}

// This example finds what kind of text is at a cursor in the input of
// usql: a meta command, a variable or a SQL statement. A completion reads
// it first, and then asks the grammar of the dialect for the words that can
// come in a statement.
func Example_cursor() {
	src := []byte("\\set id 7\nselect * from orders where id = :id;\n")
	parser := transit.NewParser()
	if err := parser.SetLanguage(usql.Language()); err != nil {
		log.Fatal(err)
	}
	tree, err := parser.Parse(context.Background(), src, nil)
	if err != nil {
		log.Fatal(err)
	}
	for _, cursor := range []int{2, 24, 43} {
		n, ok := tree.RootNode().NamedDescendantForByteRange(cursor, cursor)
		if !ok {
			log.Fatal("no node at the cursor")
		}
		var kinds []string
		for ; ok; n, ok = n.Parent() {
			kinds = append(kinds, n.Kind())
		}
		fmt.Println(cursor, kinds)
	}
	// Output:
	// 2 [command_name meta_command source_file]
	// 24 [statement source_file]
	// 43 [variable_name variable statement source_file]
}
