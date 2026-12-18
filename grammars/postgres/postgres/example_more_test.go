package postgres_test

import (
	"context"
	"embed"
	"fmt"
	"log"
	"slices"
	"strings"

	"github.com/xo/transit"
	"github.com/xo/transit/grammars/postgres/plpgsql"
	"github.com/xo/transit/grammars/postgres/postgres"
	"github.com/xo/transit/inject"
)

// lookup returns a function that gives the injection configuration of the
// grammars postgres and plpgsql, with the injection query of each one. It
// gives false for every other language name.
func lookup() func(name string) (*inject.Config, bool) {
	configs := map[string]*inject.Config{}
	for name, g := range map[string]struct {
		language *transit.Language
		queries  embed.FS
	}{
		"postgres": {postgres.Language(), postgres.Queries},
		"plpgsql":  {plpgsql.Language(), plpgsql.Queries},
	} {
		query, err := g.queries.ReadFile("queries/injections.scm")
		if err != nil {
			log.Fatal(err)
		}
		config, err := inject.NewConfig(g.language, name, string(query))
		if err != nil {
			log.Fatal(err)
		}
		configs[name] = config
	}
	return func(name string) (*inject.Config, bool) {
		config, ok := configs[name]
		return config, ok
	}
}

// This example parses a function whose body is in PL/pgSQL. The injection
// query of postgres gives the body to plpgsql, and the injection query of
// plpgsql gives each expression and each SQL statement of the body back to
// postgres. Layers parses each of them as a layer of its own.
func Example_layers() {
	src := []byte(`CREATE FUNCTION touch() RETURNS trigger AS $$
BEGIN
  NEW.placed := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;`)
	lookup := lookup()
	config, _ := lookup("postgres")
	layers, err := config.Layers(context.Background(), transit.NewParser(), src, lookup)
	if err != nil {
		log.Fatal(err)
	}
	for _, l := range layers {
		// The range of the root layer ends at the largest offset, so the
		// text of a range ends at the end of src at most.
		var texts []string
		for _, r := range l.Ranges {
			texts = append(texts, strings.TrimSpace(string(src[r.StartByte:min(r.EndByte, len(src))])))
		}
		fmt.Printf("%d %-8s %q\n", l.Depth, l.Name, texts)
	}
	// Output:
	// 0 postgres ["CREATE FUNCTION touch() RETURNS trigger AS $$\nBEGIN\n  NEW.placed := now();\n  RETURN NEW;\nEND;\n$$ LANGUAGE plpgsql;"]
	// 1 plpgsql  ["BEGIN\n  NEW.placed := now();\n  RETURN NEW;\nEND;"]
	// 2 postgres ["now()"]
	// 2 postgres ["NEW"]
}

// This example lists the tokens that can start a statement of PL/pgSQL at
// a cursor in the body of a function, as a completion does. The cursor is
// at the start of RETURN. Layer.StatesAt gives the parse states of the
// layer of the body at the cursor, and the lookahead iterator of each state
// gives the tokens that the parser can accept there.
func Example_statesAt() {
	src := []byte(`CREATE FUNCTION f() RETURNS void AS $$
BEGIN
  RETURN;
END;
$$ LANGUAGE plpgsql;`)
	cursor := strings.Index(string(src), "RETURN;")
	lookup := lookup()
	config, _ := lookup("postgres")
	parser := transit.NewParser()
	layers, err := config.Layers(context.Background(), parser, src, lookup)
	if err != nil {
		log.Fatal(err)
	}
	i := slices.IndexFunc(layers, func(l inject.Layer) bool { return l.Name == "plpgsql" })
	if i < 0 {
		log.Fatal("no layer of plpgsql")
	}
	states, err := layers[i].StatesAt(context.Background(), parser, cursor)
	if err != nil {
		log.Fatal(err)
	}
	language := plpgsql.Language()
	var keywords []string
	for _, state := range states {
		it, ok := language.LookaheadIterator(state)
		if !ok {
			continue
		}
		for sym := range it.Symbols() {
			name := language.SymbolName(sym)
			if language.SymbolType(sym) == transit.SymbolAnonymous && !slices.Contains(keywords, name) {
				keywords = append(keywords, name)
			}
		}
	}
	slices.Sort(keywords)
	fmt.Println(keywords)
	// Output:
	// [<< ASSERT BEGIN CASE CLOSE COMMIT CONTINUE DECLARE END EXCEPTION EXECUTE EXIT FETCH FOR FOREACH GET IF LOOP MOVE NULL OPEN PERFORM RAISE RETURN ROLLBACK WHILE]
}

// This example parses a DO block whose body is in single quotes, with the
// replacer of the package. Each quote in the body is doubled. The replacer
// makes the quotes single in the text of the layer of plpgsql, so the
// layer has no error. The text keeps the offsets of src.
func Example_replacer() {
	src := []byte(`DO 'BEGIN RAISE NOTICE ''it''''s %'', now(); END';`)
	lookup := lookup()
	config, _ := lookup("postgres")
	layers, err := config.Layers(context.Background(), transit.NewParser(), src, lookup,
		inject.WithOffset(), inject.WithReplacer(postgres.Replacer))
	if err != nil {
		log.Fatal(err)
	}
	for _, l := range layers[1:] {
		var texts []string
		for _, r := range l.Ranges {
			texts = append(texts, string(l.Text[r.StartByte:r.EndByte]))
		}
		fmt.Printf("%d %-8s %q error: %t\n", l.Depth, l.Name, texts, l.Tree.RootNode().HasError())
	}
	// Output:
	// 1 plpgsql  ["BEGIN RAISE NOTICE ' it''  s %' , now(); END"] error: false
	// 2 postgres ["now()"] error: false
}
