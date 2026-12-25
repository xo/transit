; The highlights of the small Meson grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; The grammar reads a list of items, so the patterns find the parts of the
; code from the order of the items. A node keyword holds an anonymous node
; with the name of the keyword, so a pattern such as (keyword "for") finds
; one keyword. When two patterns capture one node, the last one counts, so a
; pattern for a place comes after the pattern for the node.

(comment) @comment

(string) @string

(escape_sequence) @string.escape

; A text that a function replaces, as in '@0@' or '@INPUT@'.
(placeholder) @string.special

(number) @number

[
  (true)
  (false)
] @boolean

[
  (operator)
  "="
  "+="
  "?"
] @operator

[
  ","
  ":"
  "."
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

; The objects that Meson gives to each file.
((identifier) @variable.builtin
  (#any-of? @variable.builtin
    "build_machine" "host_machine" "meson" "target_machine"))

(keyword) @keyword

(keyword
  [
    "elif"
    "else"
    "endif"
    "if"
  ]) @keyword.conditional

(keyword
  [
    "break"
    "continue"
    "endforeach"
    "foreach"
  ]) @keyword.repeat

(keyword
  [
    "and"
    "in"
    "not"
    "or"
  ]) @keyword.operator

(call
  name: (identifier) @function.call)

((call
  name: (identifier) @function.builtin)
  (#any-of? @function.builtin
    "add_global_arguments" "add_global_link_arguments" "add_languages"
    "add_project_arguments" "add_project_dependencies"
    "add_project_link_arguments" "add_test_setup" "alias_target" "assert"
    "benchmark" "both_libraries" "build_target" "configuration_data"
    "configure_file" "custom_target" "debug" "declare_dependency"
    "dependency" "disabler" "environment" "error" "executable" "files"
    "find_program" "generator" "get_option" "get_variable" "gettext"
    "import" "include_directories" "install_data" "install_emptydir"
    "install_headers" "install_man" "install_subdir" "install_symlink"
    "is_disabler" "is_variable" "jar" "join_paths" "library" "local_program"
    "message" "option" "project" "range" "run_command" "run_target"
    "set_variable" "shared_library" "shared_module" "static_library"
    "structured_sources" "subdir_done" "subproject" "summary" "test"
    "unset_variable" "vcs_tag" "warning"))

; A call that reads another file, as in subdir('src').
(call
  name: (identifier) @keyword.import
  (#eq? @keyword.import "subdir"))

(attribute
  (identifier) @variable.member)

(attribute
  (call
    name: (identifier) @function.method.call))

; An argument by name, as in executable('a', install: true).
(call
  (element
    .
    (identifier) @variable.parameter
    .
    ":"))

; A key of a dictionary, as in { 'name': 1 }.
(object
  (element
    .
    [
      (identifier)
      (string)
    ] @property
    .
    ":"))
