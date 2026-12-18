param(
# <- keyword
    [Parameter(Mandatory)]
#    ^ attribute
    [string]$Name,
#   ^ type
#           ^ variable
    [int]$Size = 1kb
#                ^ number
)

function Get-Greeting {
# <- keyword.function
#        ^ function
    return "Hello, $Name! $(Get-Date)`n"
#   ^ keyword.return
#          ^ string
#                  ^ variable
#                         ^ punctuation.special
#                           ^ function.call
#                                    ^ string.escape
}

$env:PATH += ';C:\tools'
# <- variable.builtin
#         ^ operator
#            ^ string
$table = @{ Name = 'x'; Size = 3 }
#        ^ punctuation.bracket
#           ^ property
#                     ^ punctuation.delimiter
Get-ChildItem -Path .\src -Recurse | Where-Object { $_.Length -gt 1mb }
# <- function.call
#             ^ variable.parameter
#                   ^ string.special.path
#                                  ^ operator
#                                    ^ function.call
#                                                   ^ variable.builtin
#                                                      ^ variable.member
#                                                             ^ keyword.operator
if ($Name -eq 'x' -and $true) {
# <- keyword.conditional
#         ^ keyword.operator
#                      ^ boolean
    [Math]::Max(1, 2)
#   ^ type
#         ^ operator
#           ^ function.method.call
} elseif ($null) {
# ^ keyword.conditional
#         ^ constant.builtin
}
$x = Get-Item foo.txt
#    ^ function.call
$y = hostname
#    ^ function.call
$text = @"
Hello $Name
"@
# <- string
try { throw 'bad' } catch { Write-Error $_ }
# <- keyword.exception
#     ^ keyword.exception
#                   ^ keyword.exception
foreach ($i in 1..10) { $i++ }
# <- keyword.repeat
#           ^ keyword
#               ^ operator
class Point { [int]$X }
#     ^ type
