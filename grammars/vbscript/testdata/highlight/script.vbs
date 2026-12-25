Option Explicit
' <- keyword
Const ForReading = 1
' <- keyword.modifier
'     ^ constant
'                  ^ number

Class Account
' <- keyword.type
'     ^ type
    Private balance_
    ' <- keyword.modifier
    Public Property Get Balance()
    '      ^ keyword.function
    '                   ^ property
        Balance = balance_
    End Property
    ' <- keyword.function
    Public Property Get Owner
    '                   ^ property
    End Property
    Public Property Let Balance(ByVal value)
    '                           ^ keyword.modifier
    '                                 ^ variable.parameter
        Me.Balance = value
        ' <- variable.builtin
        '  ^ variable.member
    End Property
End Class
' <- keyword.type

Function Area(w, ByRef h)
' <- keyword.function
'        ^ function
'             ^ variable.parameter
'                      ^ variable.parameter
    If w < 0 Or IsNull(h) Then Exit Function
    ' <- keyword.conditional
    '    ^ operator
    '        ^ keyword.operator
    '           ^ function.builtin
    '                          ^ keyword.return
    Area = w * h ' the result
    '            ^ comment
End Function
foo = 1
' <- variable

Sub Main
'   ^ function
    On Error Resume Next
    '  ^ keyword.exception
    Dim fso, f, when
    '      ^ punctuation.delimiter
    Set fso = CreateObject("Scripting.FileSystemObject")
    '         ^ function.builtin
    '                     ^ punctuation.bracket
    '                      ^ string
    For Each f In fso.GetFolder(".").Files
    ' <- keyword.repeat
    '                 ^ function.method.call
        WScript.Echo f.Name & vbCrLf & _
        ' <- variable.builtin
        '                     ^ constant.builtin
            Area(1, 2)
            ' <- function.call
        Exit For
        ' <- keyword.repeat
    Next
    s = "a" & _
    '         ^ punctuation.special
        "b"
    when = #1/2/2024#
    '      ^ string.special
    done = True
    '      ^ boolean
    Set fso = Nothing
    '         ^ constant.builtin
    Set a = New Account
    '       ^ keyword.operator
    '           ^ type
    msgbox "Done"
    ' <- function.builtin
End Sub
