; The injections of the PlantUML grammar. xo wrote this file (D145).
;
; The content of a diagram such as @startjson is in the language that the
; name of the diagram gives.
(json_block
  (content) @injection.content
  (#set! injection.language "jsonlite"))

(yaml_block
  (content) @injection.content
  (#set! injection.language "yaml"))

(dot_block
  (content) @injection.content
  (#set! injection.language "dot"))

(latex_block
  (content) @injection.content
  (#set! injection.language "tex"))
