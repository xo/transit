Object subclass: #Counter
" <- type"
"      ^ function.method.call"
"                ^ type.definition"
	instanceVariableNames: 'count' !
"                       ^ string"
"                               ^ punctuation.special"

!Counter methodsFor: 'counting'!
increment
" <- function"
	"Adds one."
" ^ comment"
	count := count + 1!

at: i put: x
" <- function"
"   ^ variable.parameter"
"     ^ function.method.call"
	<primitive: 61>
" ^ attribute"
"              ^ punctuation.bracket"
	^self size! !

Counter class >> named: aString [
"       ^ keyword"
"             ^ operator"
"                ^ function"
"                       ^ variable.parameter"
  <script>
" ^ punctuation.bracket"
"  ^ attribute"
  x:=OrderedCollection new.
" ^ variable"
"                      ^ function.method.call"
  y := #(1 $a) , {2.5}; yourself.
" ^ variable"
"   ^ operator"
"      ^ punctuation.bracket"
"        ^ number"
"          ^ character"
"              ^ operator"
"                 ^ number.float"
"                     ^ punctuation.delimiter"
"                       ^ function.method.call"
  z _ x isNil ifTrue: [^nil] ifFalse: [true].
"   ^ operator"
"             ^ keyword.conditional"
"                      ^ keyword.return"
"                       ^ constant.builtin"
"                                      ^ boolean"
  x do: [:each | each foo: #bar].
"   ^ keyword.repeat"
"        ^ variable.parameter"
"                     ^ function.method.call"
"                          ^ string.special.symbol"
  [x] whileTrue; ensure: [super foo]
"     ^ keyword.repeat"
"                ^ keyword.exception"
"                         ^ variable.builtin"
"                               ^ function.method.call"
]

Counter >> total [ ^total ]
"          ^ function"
"                   ^ variable"
Counter >> + x [ ]
"          ^ function"
