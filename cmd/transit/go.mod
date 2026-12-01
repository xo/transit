module github.com/xo/transit/cmd/transit

go 1.27.1

require (
	github.com/xo/ox v0.7.1
	github.com/xo/ox/yaml v0.2.0
	github.com/xo/transit v0.7.12
	github.com/xo/transit/grammars/bash v0.7.12
	github.com/xo/transit/grammars/c v0.7.12
	github.com/xo/transit/grammars/clickhouse v0.7.12
	github.com/xo/transit/grammars/cpp v0.7.12
	github.com/xo/transit/grammars/cql v0.7.12
	github.com/xo/transit/grammars/duckdb v0.7.12
	github.com/xo/transit/grammars/embeddedtemplate v0.7.12
	github.com/xo/transit/grammars/go v0.7.12
	github.com/xo/transit/grammars/graphql v0.7.12
	github.com/xo/transit/grammars/html v0.7.12
	github.com/xo/transit/grammars/java v0.7.12
	github.com/xo/transit/grammars/javascript v0.7.12
	github.com/xo/transit/grammars/jsdoc v0.7.12
	github.com/xo/transit/grammars/json v0.7.12
	github.com/xo/transit/grammars/mysql v0.7.12
	github.com/xo/transit/grammars/neo4j v0.7.12
	github.com/xo/transit/grammars/oracle v0.7.12
	github.com/xo/transit/grammars/php v0.7.12
	github.com/xo/transit/grammars/postgres v0.7.12
	github.com/xo/transit/grammars/python v0.7.12
	github.com/xo/transit/grammars/ruby v0.7.12
	github.com/xo/transit/grammars/rust v0.7.12
	github.com/xo/transit/grammars/sparql v0.7.12
	github.com/xo/transit/grammars/sql v0.7.12
	github.com/xo/transit/grammars/sqlite3 v0.7.12
	github.com/xo/transit/grammars/sqlserver v0.7.12
	github.com/xo/transit/grammars/surrealdb v0.7.12
	github.com/xo/transit/grammars/trino v0.7.12
	github.com/xo/transit/grammars/typescript v0.7.12
	github.com/xo/transit/grammars/usql v0.7.12
	github.com/xo/transit/grammars/ydb v0.7.12
	github.com/xo/transit/styles v0.7.12
)

require github.com/goccy/go-yaml v1.19.2 // indirect

replace github.com/xo/transit => ../..

replace github.com/xo/transit/grammars/bash => ../../grammars/bash

replace github.com/xo/transit/grammars/c => ../../grammars/c

replace github.com/xo/transit/grammars/clickhouse => ../../grammars/clickhouse

replace github.com/xo/transit/grammars/cpp => ../../grammars/cpp

replace github.com/xo/transit/grammars/cql => ../../grammars/cql

replace github.com/xo/transit/grammars/duckdb => ../../grammars/duckdb

replace github.com/xo/transit/grammars/embeddedtemplate => ../../grammars/embeddedtemplate

replace github.com/xo/transit/grammars/go => ../../grammars/go

replace github.com/xo/transit/grammars/graphql => ../../grammars/graphql

replace github.com/xo/transit/grammars/html => ../../grammars/html

replace github.com/xo/transit/grammars/java => ../../grammars/java

replace github.com/xo/transit/grammars/javascript => ../../grammars/javascript

replace github.com/xo/transit/grammars/jsdoc => ../../grammars/jsdoc

replace github.com/xo/transit/grammars/json => ../../grammars/json

replace github.com/xo/transit/grammars/mysql => ../../grammars/mysql

replace github.com/xo/transit/grammars/neo4j => ../../grammars/neo4j

replace github.com/xo/transit/grammars/oracle => ../../grammars/oracle

replace github.com/xo/transit/grammars/php => ../../grammars/php

replace github.com/xo/transit/grammars/postgres => ../../grammars/postgres

replace github.com/xo/transit/grammars/python => ../../grammars/python

replace github.com/xo/transit/grammars/ruby => ../../grammars/ruby

replace github.com/xo/transit/grammars/rust => ../../grammars/rust

replace github.com/xo/transit/grammars/sparql => ../../grammars/sparql

replace github.com/xo/transit/grammars/sql => ../../grammars/sql

replace github.com/xo/transit/grammars/sqlite3 => ../../grammars/sqlite3

replace github.com/xo/transit/grammars/sqlserver => ../../grammars/sqlserver

replace github.com/xo/transit/grammars/surrealdb => ../../grammars/surrealdb

replace github.com/xo/transit/grammars/trino => ../../grammars/trino

replace github.com/xo/transit/grammars/typescript => ../../grammars/typescript

replace github.com/xo/transit/grammars/usql => ../../grammars/usql

replace github.com/xo/transit/grammars/ydb => ../../grammars/ydb

replace github.com/xo/transit/styles => ../../styles
