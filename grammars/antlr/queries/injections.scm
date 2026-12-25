; The injections of the small ANTLR grammar. xo wrote this file (D145). The
; code of an action goes to the language that the option language of the
; grammar names, as in options { language = Java; }. With no such option, an
; action has no injection. The block and the action have no parent in a
; pattern, because the pattern then compiles in half the time.
; The property injection.include-children keeps the braces inside the code in
; its text.

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?Java['\"]?$")
  (#set! injection.language "javalite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?C['\"]?$")
  (#set! injection.language "clite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?Cpp['\"]?$")
  (#set! injection.language "cpplite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?CSharp[23]?['\"]?$")
  (#set! injection.language "csharp")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?Dart['\"]?$")
  (#set! injection.language "dart")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?Go['\"]?$")
  (#set! injection.language "golite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?JavaScript['\"]?$")
  (#set! injection.language "javascriptlite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?PHP['\"]?$")
  (#set! injection.language "phplite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?Python[23]?['\"]?$")
  (#set! injection.language "pythonlite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?Ruby['\"]?$")
  (#set! injection.language "rubylite")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?Swift['\"]?$")
  (#set! injection.language "swift")
  (#set! injection.include-children))

((block
  (rule_ref) @_key
  .
  (operator
    "=")
  .
  [
    (token_ref)
    (string)
  ] @_language)
  (action
    (action_content) @injection.content)
  (#eq? @_key "language")
  (#match? @_language "^['\"]?TypeScript['\"]?$")
  (#set! injection.language "typescriptlite")
  (#set! injection.include-children))
