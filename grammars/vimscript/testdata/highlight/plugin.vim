" A plugin that greets.
" <- comment
if exists('g:loaded_greet') | finish | endif
" <- keyword.conditional
"  ^ function.builtin
"         ^ string
"                             ^ keyword.return
let g:loaded_greet = 1
" <- keyword.storage
"   ^ variable
"                    ^ number

function! s:Greet(name, count) abort
" <- keyword.function
"         ^ function
"                 ^ variable.parameter
"                       ^ variable.parameter
  let l:msg = "Hello, " . a:name
  "           ^ string
  "                     ^ operator
  "                       ^ variable.parameter
  for i in range(a:count)
  " <- keyword.repeat
  "     ^ keyword
    echo l:msg " says hello
    "          ^ comment
  endfor
  " <- keyword.repeat
  return v:true
  " <- keyword.return
  "      ^ variable.builtin
endfunction
" <- keyword.function

let &tabstop = 4
"   ^ variable.builtin
nnoremap <silent> <leader>g :call <SID>Greet('you', 2)<CR>
" <- keyword
"        ^ constant.builtin
command! Greet call s:Greet('all', 1)
"                   ^ function.call
Greet
" <- function.call
call greet#util#Run()
"    ^ function.call
