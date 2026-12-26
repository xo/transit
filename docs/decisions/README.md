# Decisions

Every decision of this project is a file in this folder, named by its number
and its title. This table is the index. Find the number here, then open the
file.

Each file opens with its status. `Decided` means that the maintainers chose
it. `Proposed` means that an agent suggested it and the maintainers did not
confirm it yet. A decision that changes an earlier one says so in its status,
as `Amends D3`, and the earlier one says it back, as `Amended by D9`. Read the
status before the decision.

A bare number, such as D3, names a decision in this folder. A decision of
another repository names that repository, such as dbmeta D110.

A new decision gets the next number and a file of its own. Add its row here.
An open question is not a decision. It goes at the end of
[`../PLAN.md`](../PLAN.md) until the maintainers answer it (dbmeta D111).

| # | Decision | Status |
| --- | --- | --- |
| [D1](D001-transit-is-a-pure-go-port-of-tree-sitter.md) | transit is a pure Go port of tree-sitter | Decided, amended by D24 |
| [D2](D002-transit-is-set-up-for-agents-as-dbmeta-d110-says.md) | transit is set up for coding agents as dbmeta D110 says | Decided |
| [D3](D003-the-plan-and-the-rules-come-before-any-code.md) | The plan and the rules come before any code | Decided |
| [D4](D004-the-upstream-checkout-is-in-the-root-and-git-ignores-it.md) | The upstream checkout is in the root, and git ignores it | Decided |
| [D5](D005-each-decision-is-a-file-of-its-own.md) | Each decision is a file of its own | Decided |
| [D6](D006-transit-serves-rline-and-usql-and-depends-on-neither.md) | transit serves rline and usql, and depends on neither | Decided |
| [D7](D007-transit-ports-the-generator-and-the-runtime.md) | transit ports the generator and the runtime | Decided, amended by D27 and D41 |
| [D8](D008-the-generator-has-pluggable-backends-c-first-then-go.md) | The generator has pluggable backends, C first, then Go | Decided |
| [D9](D009-the-go-backend-waits-for-50-correct-grammars.md) | The Go backend waits for 50 correct grammars | Decided |
| [D10](D010-the-target-go-api-comes-from-a-working-c-example.md) | The target Go API comes from a working C example | Decided |
| [D11](D011-rline-imports-the-transit-runtime.md) | rline imports the transit runtime | Decided |
| [D12](D012-the-runtime-is-ported-beside-the-generator.md) | The runtime is ported beside the generator, and a cgo test module tests it | Decided |
| [D13](D013-usql-input-is-parsed-by-a-usql-grammar-that-embeds-sql.md) | usql input is parsed by a usql grammar that embeds SQL | Decided, amended by D101 |
| [D14](D014-chroma-is-used-only-for-its-styles.md) | chroma is used only for its styles | Decided, amended by D32 and D65 |
| [D15](D015-no-go-package-is-added-without-the-maintainers.md) | No Go package is added without the maintainers | Decided, amended by D32, D65 and D149 |
| [D16](D016-the-grammar-set-covers-the-c-template-and-the-runtime.md) | The grammar set covers the C template and the runtime, and prefers upstream grammars | Decided |
| [D17](D017-transit-starts-from-grammar-json.md) | transit starts from grammar.json, and the upstream tool makes it | Decided |
| [D18](D018-the-grammar-set-is-the-three-tiers-and-the-sql-grammars.md) | The grammar set is the three tiers and the SQL grammars | Decided |
| [D19](D019-golden-files-are-made-at-abi-14-and-abi-15.md) | Golden files are made at ABI 14 and ABI 15 | Decided |
| [D20](D020-a-grammar-with-no-license-is-accepted.md) | A freely available grammar with no license is accepted | Decided |
| [D21](D021-transit-will-support-the-languages-of-every-dbmeta-dialect.md) | transit will support the languages of every dbmeta dialect | Decided, amended by D155 |
| [D22](D022-transit-does-not-generate-abi-13.md) | transit does not generate ABI 13, and the runtime keeps upstream's ABI 13 branch | Decided |
| [D23](D023-grammars-for-dbmeta-languages-join-the-set-now.md) | The grammars that exist for dbmeta's languages join the set now | Decided, amended by D155 |
| [D24](D024-the-port-and-the-generated-code-are-idiomatic-go.md) | The port and the generated code are idiomatic Go | Decided, amends D1, amended by D64 |
| [D25](D025-the-go-api-follows-the-rust-binding-in-go-idioms.md) | The Go API follows the Rust binding, in Go idioms | Decided |
| [D26](D026-the-packages-and-modules-of-transit.md) | The packages and modules of transit | Decided, amended by D48, D65, D99, D107 and D149 |
| [D27](D027-predicates-and-injections-are-ported.md) | Query predicates and injections are ported | Decided, amends D7 |
| [D28](D028-transit-can-add-an-api-that-upstream-lacks.md) | transit can add an API that upstream does not have | Decided |
| [D29](D029-the-subtree-form-is-chosen-by-a-benchmark.md) | The Go form of a subtree is chosen by a benchmark | Decided |
| [D30](D030-the-base-commit-and-the-upstream-ledger.md) | The base commit, and how the gap to upstream stays small | Decided, amended by D116 |
| [D31](D031-the-go-backend-output-is-chosen-by-measurement.md) | The form of the Go tables is chosen by measurement, and grammar packages embed their queries | Decided, amended by D47 |
| [D32](D032-a-chroma-module-maps-captures-to-token-types.md) | A chroma module maps capture names to chroma token types | Decided, amends D14 and D15, amended by D48, superseded by D65 |
| [D33](D033-the-license-names-2026-and-upstream.md) | The license names 2026, and keeps the upstream notice | Decided |
| [D34](D034-gotreesitter-is-read-and-not-copied.md) | gotreesitter can be read, and no code is copied from it | Decided |
| [D35](D035-every-upstream-test-of-the-ported-parts-is-ported.md) | Every upstream test of the ported parts is ported | Decided |
| [D36](D036-ci-runs-in-tiers-on-linux-amd64.md) | CI comes with the first package, runs in tiers, and runs on linux/amd64 | Decided, amended by D118 |
| [D37](D037-the-speed-targets.md) | The speed targets are proposed, and phase 3 confirms them | Decided, amended by D47, D91, D97 and D176 |
| [D38](D038-unicode-tables-are-an-input-of-the-generator.md) | The generator uses Go's Unicode tables, and takes them as an input | Decided, amended by D60 |
| [D39](D039-scanner-character-functions-use-go-unicode.md) | Scanner character functions use Go's unicode package | Decided, amended by D46 |
| [D40](D040-golden-files-are-hashes.md) | Golden files are hashes, and the test grammars keep their files | Decided |
| [D41](D041-cmd-transit-generates-tests-parses-and-queries.md) | cmd/transit generates, tests, parses and queries | Decided, amends D7, amended by D149 |
| [D42](D042-xo-grammars-live-in-transit.md) | Grammars that xo writes live in transit | Decided, amended by D104 and D106 |
| [D43](D043-modules-are-tagged-one-by-one.md) | Each module is tagged on its own | Decided, amended by D48, D65 and D99 |
| [D44](D044-input-that-transit-cannot-trust.md) | Input that transit cannot trust | Decided |
| [D45](D045-go-grammars-are-compared-with-c-at-unicode-16.md) | Go grammars are compared with C grammars at the Unicode version of upstream | Decided, amended by D60 |
| [D46](D046-scanner-character-functions-can-be-swapped-in-tests.md) | Scanner character functions can be swapped in tests | Decided, amends D39 |
| [D47](D047-phase-3-measures-with-a-prototype-go-lexer.md) | Phase 3 measures with a prototype of the Go output | Decided, amends D31 and D37 |
| [D48](D048-the-chroma-module-is-chromastyles.md) | The chroma module is chromastyles | Decided, amends D26, D32 and D43, superseded by D65 |
| [D49](D049-local-modules-are-wired-with-generated-replace-blocks.md) | Local modules are wired with generated replace blocks | Decided, amended by D65 and D152 |
| [D50](D050-one-unit-of-work-per-change.md) | One unit of work per change | Decided, amended by D61 |
| [D51](D051-a-grammar-is-pinned-by-its-commit.md) | A grammar is pinned by its commit | Decided |
| [D52](D052-the-concurrency-guarantees-follow-upstream.md) | The concurrency guarantees follow upstream, in Go terms | Decided |
| [D53](D053-examples-and-two-sample-programs.md) | Examples, and two sample programs | Decided, amended by D115 |
| [D54](D054-the-plan-is-ready-and-phase-1-starts.md) | The plan is ready, and phase 1 starts | Decided |
| [D55](D055-transit-adds-the-lua-match-predicate.md) | transit adds the #lua-match? predicate | Decided, amended by D69 |
| [D56](D056-a-node-lookup-returns-a-bool.md) | A node lookup returns the node and a bool | Decided |
| [D57](D057-statesat-is-the-first-api-that-upstream-lacks.md) | StatesAt is the first API that upstream does not have | Decided |
| [D58](D058-the-golden-harness-is-a-command-of-the-test-module.md) | The golden harness is a command of the test module | Decided |
| [D59](D059-the-generator-ports-regex-syntax.md) | The generator ports the parser and the translator of regex-syntax | Decided |
| [D60](D060-the-generator-uses-the-unicode-tables-of-regex-syntax.md) | The generator uses the Unicode tables of regex-syntax | Decided, amends D38 and D45 |
| [D61](D061-a-staged-change-can-hold-several-units.md) | A staged change can hold several units | Decided, amends D50 |
| [D62](D062-a-subtree-is-a-pointer-from-a-chunk.md) | A subtree is a pointer to a node from a chunk | Decided, amended by D64 |
| [D63](D063-a-language-is-built-from-internal-tables.md) | A language is built from tables of an internal type | Decided |
| [D64](D064-a-go-subtree-keeps-the-count-and-the-inline-flag.md) | A Go subtree keeps the reference count and the inline flag of C | Decided, amends D24 and D62 |
| [D65](D065-transit-publishes-its-own-styles.md) | transit publishes its own styles as embedded JSON files | Decided, supersedes D32 and D48, amends D14, D15, D26, D43 and D49, amended by D98, D99 and D150 |
| [D66](D066-a-json-error-keeps-the-text-of-go.md) | An error of grammar.json keeps the text of Go | Decided |
| [D67](D067-the-generator-logs-with-slog.md) | The generator logs with log/slog | Decided |
| [D68](D068-node-equal-is-ts-node-eq.md) | Node.Equal is ts_node_eq, and == also compares the position | Decided |
| [D69](D069-the-neovim-dialect-waits-for-the-tier-1-grammars.md) | The Neovim dialect of queries waits for the tier 1 grammars | Decided, amends D55 |
| [D70](D070-statesat-stops-before-the-first-token-after-the-offset.md) | StatesAt stops before the first token that ends after the offset | Decided |
| [D71](D071-inject-takes-utf-8-and-a-rust-oracle-tests-it.md) | The package inject takes UTF-8, and a Rust oracle tests it | Decided |
| [D72](D072-the-api-of-inject-gives-every-layer-at-once.md) | The API of inject gives every layer at once | Decided, amended by D153 and D156 |
| [D73](D073-the-measurements-of-the-prototype.md) | The measurements of the prototype of phase 3 | Decided, amended by D161 |
| [D74](D074-the-go-backend-writes-literal-tables-and-a-lexer-as-data.md) | The Go backend writes literal tables and a lexer as data | Decided, amended by D121 |
| [D75](D075-phase-4-starts-before-the-review-of-api-md.md) | Phase 4 starts before the review of API.md | Decided |
| [D76](D076-nodetype-holds-node-types-json.md) | NodeType holds node-types.json | Decided |
| [D77](D077-the-rules-of-a-generated-grammar-package.md) | The rules of a generated grammar package | Decided, amended by D82 |
| [D78](D078-a-large-character-set-of-surrogates-is-an-error.md) | A large character set of surrogates is an error | Decided |
| [D79](D079-the-tests-of-a-grammar-module.md) | The tests of a grammar module | Decided, amended by D80, D83 and D88 |
| [D80](D080-the-highlight-test-follows-the-upstream-highlighter.md) | The highlight test follows the upstream highlighter | Decided, amends D79, amended by D84 and D160 |
| [D81](D081-the-ruby-scanner-checks-the-room-of-its-state.md) | The ruby scanner checks the room of its state | Decided |
| [D82](D082-keywords-leaves-out-hidden-tokens.md) | Keywords leaves out hidden tokens | Decided, amends D77 |
| [D83](D083-a-corpus-case-runs-in-the-package-of-its-grammar.md) | A corpus case runs in the package of its grammar | Decided, amends D79 |
| [D84](D084-a-module-copies-the-queries-of-another-grammar-that-it-lists.md) | A module copies the queries of another grammar that it lists | Decided, amends D80 |
| [D85](D085-the-rules-of-a-scanner-port.md) | The rules of a scanner port | Decided, amended by D96 |
| [D86](D086-the-layout-of-the-fixture-grammar-modules.md) | The layout of the fixture grammar modules | Decided |
| [D87](D087-the-test-module-runs-with-a-timeout-of-an-hour.md) | The test module runs with a timeout of an hour | Decided |
| [D88](D088-a-grammar-module-holds-its-list-of-upstream-failures.md) | A grammar module holds its list of upstream failures | Decided, amends D79, amended by D93 |
| [D89](D089-querymatch-remove-has-a-go-form.md) | QueryMatch.Remove has a Go form | Decided, amended by D94 |
| [D90](D090-the-folder-of-a-package-comes-from-its-path.md) | The folder of a package comes from its path | Decided |
| [D91](D091-tree-close-returns-the-nodes-to-a-free-list.md) | Tree.Close returns the nodes to a free list | Decided, amends D37, amended by D97 |
| [D92](D092-the-benchmarks-of-phase-4.md) | The benchmarks of phase 4 | Decided |
| [D93](D093-the-failure-list-of-a-package-holds-its-own-cases.md) | The failure list of a package holds its own cases | Decided, amends D88 |
| [D94](D094-remove-on-a-zero-match-does-nothing.md) | Remove on a zero match does nothing | Decided, amends D89 |
| [D95](D095-the-tests-of-phase-4-run-on-each-grammar-package.md) | The tests of phase 4 run on each grammar package | Decided |
| [D96](D096-a-scanner-keeps-its-slices-in-deserialize.md) | A scanner keeps its slices in Deserialize | Decided, amends D85 |
| [D97](D097-target-3-counts-the-chunks-of-new-nodes.md) | Target 3 counts the chunks of new nodes | Decided, amends D37 and D91 |
| [D98](D098-the-styles-that-transit-bundles.md) | The styles that transit bundles | Decided, amends D65, amended by D100 |
| [D99](D099-the-package-styles-is-a-module-of-its-own.md) | The package styles is a module of its own | Decided, amends D26, D43 and D65 |
| [D100](D100-three-choices-for-the-hand-made-styles.md) | Three choices for the hand-made styles | Decided, amends D98 |
| [D101](D101-the-usql-grammar-has-one-grammar-for-each-family-of-dialects.md) | The usql grammar has one grammar for each family of dialects | Decided, amends D13, amended by D105 and D108 |
| [D102](D102-the-shape-of-the-usql-grammar.md) | The shape of the usql grammar | Decided, amended by D105 |
| [D103](D103-the-maintainer-accepts-the-target-api.md) | The maintainer accepts the target API | Decided, amended by D119 |
| [D104](D104-a-grammar-that-xo-writes-lives-in-grammars.md) | A grammar that xo writes lives in grammars | Decided, amends D42 |
| [D105](D105-the-maintainer-accepts-the-usql-grammar.md) | The maintainer accepts the usql grammar | Decided, amends D101 and D102, amended by D108, D142 and D170 |
| [D106](D106-the-grammars-of-phase-5.md) | The grammars of phase 5 | Decided, amends D42, amended by D107, D122, D124, D126, D127, D143 and D155 |
| [D107](D107-a-grammar-module-takes-the-name-of-its-dialect.md) | A grammar module takes the name of its dialect | Decided, amends D26 and D106, amended by D108, D110 and D155 |
| [D108](D108-the-usql-grammar-is-one-language-that-takes-options.md) | The usql grammar is one language that takes options | Decided, amends D101, D105 and D107, amended by D112, D114, D139, D140, D142 and D170 |
| [D109](D109-the-grammar-modules-fit-a-runner-of-ci.md) | The grammar modules fit a runner of CI | Decided |
| [D110](D110-no-grammar-for-bigquery-or-spanner.md) | No grammar for bigquery or spanner | Decided, amends D107 |
| [D111](D111-inject-gives-the-replaced-text-of-a-layer.md) | inject gives the replaced text of a layer | Decided, amended by D165 |
| [D112](D112-the-usql-grammar-can-keep-a-block-in-one-statement.md) | The usql grammar can keep a block in one statement | Decided, amends D108, amended by D128 and D130 |
| [D113](D113-xo-writes-the-highlight-queries-that-upstream-lacks.md) | xo writes the highlight queries that upstream lacks | Decided, amended by D151 and D155 |
| [D114](D114-usql-language-has-the-options-of-postgres.md) | usql.Language has the options of PostgreSQL | Decided, amends D108 |
| [D115](D115-each-grammar-package-has-a-generated-example.md) | Each grammar package has a generated example | Decided, amends D53 |
| [D116](D116-phase-6-ports-upstream-in-strict-order.md) | Phase 6 ports upstream in strict order | Decided, amends D30 |
| [D117](D117-transit-follows-upstream-on-request.md) | transit follows upstream on request | Decided |
| [D118](D118-the-nightly-tier-of-ci-starts.md) | The nightly tier of CI starts | Decided, amends D36 |
| [D119](D119-the-go-api-gets-the-forms-that-upstream-tests-need.md) | The Go API gets the forms that the upstream tests need | Decided, amends D103 |
| [D120](D120-transit-does-not-report-the-nul-byte-fault.md) | transit does not report the NUL byte fault upstream | Decided |
| [D121](D121-the-go-backend-can-change-the-form-of-its-tables.md) | The Go backend can change the form of its tables | Decided, amends D74, amended by D154 |
| [D122](D122-xo-writes-the-postgresql-grammars.md) | xo writes the PostgreSQL grammars | Decided, amends D106, amended by D164 |
| [D123](D123-the-mysql-grammar-tunes-its-identifier-rules.md) | The MySQL grammar tunes its identifier rules | Decided, amended by D163 |
| [D124](D124-xo-writes-the-oracle-and-sql-server-grammars.md) | xo writes the Oracle and SQL Server grammars | Decided, amends D106, amended by D125 and D155 |
| [D125](D125-the-oracle-grammar-has-no-fixed-size-budget.md) | The Oracle grammar has no fixed size budget | Decided, amends D124, amended by D155 |
| [D126](D126-xo-writes-the-sqlite-and-duckdb-grammars.md) | xo writes the SQLite and DuckDB grammars | Decided, amends D106 |
| [D127](D127-xo-writes-the-clickhouse-and-trino-grammars.md) | xo writes the ClickHouse and Trino grammars | Decided, amends D106, amended by D131 and D134 |
| [D128](D128-the-usql-grammar-can-keep-an-anonymous-block-in-one-statement.md) | The usql grammar can keep an anonymous block in one statement | Decided, amends D112, amended by D131, D135 and D138 |
| [D129](D129-the-size-choices-of-the-sqlite-and-duckdb-grammars.md) | The size choices of the SQLite and DuckDB grammars | Decided |
| [D130](D130-begin-end-blocks-open-at-execute-block-and-do-begin.md) | BeginEndBlocks opens a block at EXECUTE BLOCK and DO BEGIN | Decided, amends D112, amended by D134 |
| [D131](D131-the-choices-of-the-clickhouse-grammar-and-of-anonymous-blocks.md) | The choices of the ClickHouse grammar and of anonymous blocks | Decided, amends D127 and D128, amended by D132 |
| [D132](D132-the-clickhouse-grammar-reads-the-costly-forms-of-part-2.md) | The ClickHouse grammar reads the costly forms of part 2 | Decided, amends D131, amended by D133 |
| [D133](D133-the-clickhouse-grammar-reads-the-costly-forms-of-part-3.md) | The ClickHouse grammar reads the costly forms of part 3 | Decided, amends D132 |
| [D134](D134-the-choices-of-the-trino-grammar.md) | The choices of the Trino grammar | Decided, amends D127 and D130 |
| [D135](D135-a-slash-line-is-a-node-of-its-own.md) | A line with only a slash is a node of its own | Decided, amends D128, amended by D136, superseded by D138 |
| [D136](D136-a-slash-line-inside-parentheses-is-text.md) | A line with only a slash inside parentheses is text | Decided, amends D135, amended by D137, superseded by D138 |
| [D137](D137-a-highlight-test-can-name-its-options.md) | A highlight test can name its options | Decided, amends D136, amended by D138 |
| [D138](D138-a-slash-line-is-statement-text.md) | A line with only a slash is statement text | Decided, supersedes D135 and D136, amends D128 and D137, amended by D144 |
| [D139](D139-dash-comments-are-an-option.md) | A dash comment is an option of the usql grammar | Decided, amends D108 |
| [D140](D140-brackets-are-an-option.md) | A name in square brackets is an option of the usql grammar | Decided, amends D108 |
| [D141](D141-a-byte-order-mark-is-white-space.md) | A byte order mark is white space in the usql grammar | Decided |
| [D142](D142-backslash-escapes-are-an-option.md) | A backslash escape in a string is an option of the usql grammar | Decided, amends D105 and D108 |
| [D143](D143-xo-writes-the-generic-sql-grammar.md) | xo writes the generic SQL grammar | Decided, amends D106 |
| [D144](D144-a-package-is-one-statement.md) | A package and a type body are each one statement | Decided, amends D138 |
| [D145](D145-a-small-grammar-for-each-markdown-language.md) | A small grammar for each language of a Markdown code block | Decided, amended by D157 |
| [D146](D146-a-table-from-a-fence-word-to-a-language.md) | A table from a fence word to a language | Decided |
| [D147](D147-a-small-grammar-is-at-most-1-mb.md) | The parser of a small grammar is at most 1 MB | Decided |
| [D148](D148-a-double-colon-in-an-argument.md) | A double colon in an argument of a meta command | Decided |
| [D149](D149-cmd-transit-is-a-syntax-highlighter.md) | cmd/transit is a syntax highlighter | Decided, amends D15, D26 and D41, amended by D152, D157, D166, D168, D171 and D172 |
| [D150](D150-a-style-can-color-a-language-apart.md) | A style can color a language apart | Decided, amends D65 |
| [D151](D151-xo-adds-to-a-copied-highlight-query.md) | xo adds to a copied highlight query | Decided, amends D113 |
| [D152](D152-go-install-builds-the-command-at-a-release.md) | go install builds the command at a release | Decided, amends D49 and D149 |
| [D153](D153-the-sql-grammars-inject-embedded-code.md) | The SQL grammars inject embedded code | Decided, amends D72, amended by D165 |
| [D154](D154-the-go-backend-compresses-its-tables.md) | The Go backend compresses its tables | Decided, amends D121 |
| [D155](D155-xo-writes-small-grammars-for-five-languages-of-usql.md) | xo writes small grammars for five languages of usql | Decided, amends D21, D23, D106, D107, D113, D124 and D125 |
| [D156](D156-inject-ports-two-features-of-the-highlighter.md) | inject ports two features of the highlighter | Decided, amends D72 |
| [D157](D157-the-small-grammars-of-tier-1.md) | The small grammars of tier 1 | Decided, amends D145 and D149 |
| [D158](D158-the-small-grammars-of-tier-2.md) | The small grammars of tier 2 | Decided |
| [D159](D159-the-small-grammars-of-tier-3.md) | The small grammars of tier 3 | Decided |
| [D160](D160-the-highlight-test-and-the-upstream-tool.md) | The highlight test and the upstream tool | Decided, amends D80 |
| [D161](D161-the-memory-of-the-generator.md) | The memory of the generator | Decided, amends D73 |
| [D162](D162-the-decoders-and-the-trees-at-abi-14.md) | The decoders and the trees at ABI 14 | Decided |
| [D163](D163-the-rest-of-the-mysql-grammar.md) | The rest of the MySQL grammar | Decided, amends D123 |
| [D164](D164-the-rest-of-the-postgresql-grammars.md) | The rest of the PostgreSQL grammars | Decided, amends D122 |
| [D165](D165-a-layer-parses-the-text-of-its-parent.md) | A layer parses the text of its parent | Decided, amends D111 and D153 |
| [D166](D166-the-packages-of-the-command.md) | The packages of the command | Decided, amends D149 |
| [D167](D167-the-small-grammars-of-tier-4.md) | The small grammars of tier 4 | Decided |
| [D168](D168-xo-writes-the-highlight-query-of-sparql.md) | xo writes the highlight query of sparql | Decided, amends D149 |
| [D169](D169-the-second-batch-of-tier-4.md) | The second batch of tier 4 | Decided |
| [D170](D170-nested-comments-are-an-option.md) | A block comment that nests is an option of the usql grammar | Decided, amends D105 and D108 |
| [D171](D171-the-command-lists-the-languages-as-json.md) | The command lists the languages as JSON | Decided, amends D149 |
| [D172](D172-the-tag-holds-the-notes-of-a-release.md) | The tag holds the notes of a release | Decided, amends D149 |
| [D173](D173-the-third-batch-of-tier-4.md) | The third batch of tier 4 | Decided, amended by D175 |
| [D174](D174-a-disabled-pattern-with-a-wildcard.md) | A disabled pattern that starts with a wildcard | Decided |
| [D175](D175-helm-is-a-language-of-the-command.md) | Helm is a language of the command | Decided, amends D173 |
| [D176](D176-target-1-is-relative-to-the-c-runtime.md) | Target 1 is relative to the C runtime | Decided, amends D37 |
