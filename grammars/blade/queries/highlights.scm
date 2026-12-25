; The highlights of the small Blade grammar. xo wrote this file (D145). It
; uses only the capture names of styles/captures.txt.
;
; A node directive_name of a directive of Blade holds an anonymous node with
; the name of the directive, so a pattern such as (directive_name "@if")
; finds one directive. When two patterns capture one node, the last one
; counts.

(comment) @comment

[
  "{{"
  "}}"
  "{!!"
  "!!}"
] @punctuation.special

[
  "("
  ")"
] @punctuation.bracket

(directive_name) @keyword

(directive_name
  [
    "@if"
    "@elseif"
    "@else"
    "@endif"
    "@unless"
    "@endunless"
    "@isset"
    "@endisset"
    "@empty"
    "@endempty"
    "@auth"
    "@elseauth"
    "@endauth"
    "@guest"
    "@elseguest"
    "@endguest"
    "@can"
    "@elsecan"
    "@endcan"
    "@cannot"
    "@elsecannot"
    "@endcannot"
    "@canany"
    "@elsecanany"
    "@endcanany"
    "@env"
    "@endenv"
    "@production"
    "@endproduction"
    "@hasSection"
    "@sectionMissing"
    "@session"
    "@endsession"
    "@switch"
    "@case"
    "@default"
    "@endswitch"
  ] @keyword.conditional)

(directive_name
  [
    "@for"
    "@endfor"
    "@foreach"
    "@endforeach"
    "@forelse"
    "@endforelse"
    "@while"
    "@endwhile"
    "@continue"
    "@break"
  ] @keyword.repeat)

(directive_name
  [
    "@extends"
    "@extendsFirst"
    "@include"
    "@includeIf"
    "@includeWhen"
    "@includeUnless"
    "@includeFirst"
    "@includeIsolated"
    "@each"
    "@use"
  ] @keyword.import)
