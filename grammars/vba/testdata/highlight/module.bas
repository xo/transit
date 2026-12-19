Attribute VB_Name = "Report"
' <- keyword
'                   ^ string
Option Explicit
' <- keyword

Private Type Point
'       ^ keyword.type
'            ^ type
    X As Long
    '    ^ type.builtin
End Type

#If VBA7 Then
' <- keyword.directive
Private Declare PtrSafe Function GetTickCount Lib "kernel32" () As Long
'       ^ keyword.function
'               ^ keyword.modifier
'                                             ^ keyword
#End If

Public Function Total(ByVal rng As Range, Optional ByRef count As Long = 0) As Double
' <- keyword.modifier
'               ^ function
'                     ^ keyword.modifier
'                           ^ variable.parameter
'                                  ^ type
'                                                         ^ variable.parameter
    On Error GoTo Handler
    '  ^ keyword.exception
    '             ^ label
    Dim cell As Range, sum As Double
    For Each cell In rng.Cells
    ' <- keyword.repeat
    '             ^ keyword
    '                    ^ variable.member
        If Not IsEmpty(cell.Value) And cell.Value <> 0 Then
        ' <- keyword.conditional
        '  ^ keyword.operator
        '      ^ function.builtin
            sum = sum + CDbl(cell.Value) * 1.5#
            '           ^ function.builtin
            '                              ^ number
        End If
    Next cell
    Total = sum
    Debug.Print "Total: " & Format(sum, "0.00"); Now
    ' <- variable.builtin
    '                       ^ function.builtin
    Set rng = Nothing
    '         ^ constant.builtin
    MsgBox "Done", vbInformation
    ' <- function.builtin
    Exit Function
Handler:
    Total = CVErr(xlErrValue) ' an error
    '                         ^ comment
    Resume Next
End Function

Property Get Name() As String
'            ^ property
    Name = ws.Range("A1").Value
    '         ^ function.method.call
End Property

Rem the end
' <- comment
