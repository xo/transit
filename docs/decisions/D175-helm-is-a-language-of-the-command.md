# D175. Helm is a language of the command

Status: Decided, amends D173.

A template of a chart of Helm is a template of Go with YAML around the
actions. The grammar `gotemplate` has the query `injections-yaml.scm` for it,
and D173 says that the command does not use that query.

The maintainer decided on 2026-12-26 that the command has a language `helm`:

1. `helm` takes the grammar `gotemplate` with the query `injections-yaml.scm`.
   The language `gotemplate` keeps the query `injections.scm`, which gives the
   text to `htmllite`. The grammar has two languages, as `embeddedtemplate`
   has `erb` and `ejs`, and its `tree-sitter.json` names both queries.
2. The words `helm`, `helm-chart` and `helm-template` name the language, for
   `--lang` and for a code block of Markdown. Linguist has no language for
   Helm.
3. The file `_helpers.tpl` moves from `gotemplate` to `helm`.
4. The other templates of a chart have names such as `deployment.yaml`, so
   their name gives `yaml`. Use `--lang helm` for such a file.

The command has 198 languages. No grammar package is new.
