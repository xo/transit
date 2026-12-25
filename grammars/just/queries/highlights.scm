; The highlights of the small Just grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A node keyword holds an anonymous node with the name of the keyword, so a
; pattern such as (keyword "set") finds one keyword. When two patterns
; capture one node, the last one counts, so a pattern for a place comes after
; the pattern for the node.

(comment) @comment

(string) @string

(command) @string.special

(backtick
  [
    "`"
    "```"
  ] @punctuation.special)

(escape_sequence) @string.escape

(interpolation
  [
    "{{"
    "}}"
  ] @punctuation.special)

(boolean) @boolean

[
  (operator)
  ":="
  "="
  "*"
  "+"
  "&&"
  "?"
  "@"
  "$"
  (line_prefix)
] @operator

[
  ","
  ":"
  "::"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(identifier) @variable

(keyword) @keyword

(keyword
  [
    "if"
    "else"
  ]) @keyword.conditional

(keyword
  [
    "glob"
    "import"
    "mod"
  ]) @keyword.import

(keyword
  [
    "eager"
    "export"
    "lazy"
    "unexport"
  ]) @keyword.modifier

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "absolute_path" "append" "arch" "assert" "blake3" "blake3_file"
    "canonicalize" "capitalize" "choose" "clean" "datetime" "datetime_utc"
    "encode_uri_component" "env" "env_var" "env_var_or_default" "error"
    "extension" "file_name" "file_stem" "invocation_directory"
    "invocation_directory_native" "is_dependency" "join" "just_executable"
    "just_pid" "justfile" "justfile_directory" "kebabcase" "lowercamelcase"
    "lowercase" "module_directory" "module_file" "num_cpus" "os" "os_family"
    "parent_directory" "path_exists" "prepend" "quote" "read" "replace"
    "replace_regex" "require" "semver_matches" "sha256" "sha256_file" "shell"
    "shoutykebabcase" "shoutysnakecase" "snakecase" "source_directory"
    "source_file" "style" "titlecase" "trim" "trim_end" "trim_end_match"
    "trim_end_matches" "trim_start" "trim_start_match" "trim_start_matches"
    "uppercamelcase" "uppercase" "uuid" "which" "without_extension"))

(function_definition
  name: (identifier) @function)

(function_definition
  (parameter
    (identifier) @variable.parameter))

(parameter
  name: (identifier) @variable.parameter)

(setting
  name: (identifier) @property)

(alias
  name: (identifier) @function)

(module
  name: (identifier) @module)

(import
  path: (string) @string.special.path)

(module
  path: (string) @string.special.path)

(attribute
  name: (identifier) @attribute)

; A recipe and its dependencies, as in test: build tools::lint.
(recipe
  name: (identifier) @function)

(dependency
  (identifier) @function.call)

(shebang) @keyword.directive
