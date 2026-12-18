@echo off
:: <- operator
::^ function.builtin
::    ^ constant.builtin
rem Build the project.
:: <- comment
set "OUT=%~dp0out"
:: <- keyword
::   ^ variable
::       ^ variable.parameter
set /a COUNT=1+2
::  ^ variable.parameter
::     ^ variable
::          ^ operator
if not exist "%OUT%" mkdir "%OUT%"
:: <- keyword.conditional
:: ^ keyword.operator
::     ^ keyword
::           ^ string
::                   ^ function.builtin
if %ERRORLEVEL% neq 0 exit /b 1
::  ^ variable
::              ^ keyword.operator
::                  ^ number
::                    ^ keyword.return
for %%i in (*.c) do (
:: <- keyword.repeat
::  ^ variable.parameter
::      ^ keyword.repeat
::         ^ punctuation.bracket
::               ^ keyword.repeat
    cl /c %%i > nul 2>&1
::  ^ function.call
::     ^ variable.parameter
::            ^ operator
::                  ^ operator
)
call :sub "a b" ^& c
:: <- keyword.function
::   ^ label
::        ^ string
::              ^ string.escape
dir /b | findstr ".txt" && echo found
::^ function.builtin
::     ^ operator
::       ^ function.call
::                      ^ operator
goto :eof
:: <- keyword
::   ^ label
:sub
:: <- label
