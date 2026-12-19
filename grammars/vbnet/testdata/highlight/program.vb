Imports System.Collections.Generic
' <- keyword.import
'       ^ module

Namespace Shapes
'         ^ module
    Public Class Circle
    ' <- keyword.modifier
    '      ^ keyword.type
    '            ^ type
        Inherits Shape
        '        ^ type
        Private ReadOnly _radius As Double
        '                ^ variable
        '                        ^ keyword
        '                           ^ type.builtin

        Public Sub New(radius As Double)
        '          ^ constructor
        '              ^ variable.parameter
            _radius = radius
        End Sub

        Public Property Name As String
        '               ^ property

        Public Overrides Function Area(ByVal scale As Integer) As Double
        '                ^ keyword.function
        '                         ^ function
        '                                    ^ variable.parameter
            Return Math.PI * _radius ^ 2
            ' <- keyword.return
            '           ^ variable.member
        End Function

        Async Function LoadAsync() As Task(Of List(Of String))
        ' <- keyword.coroutine
        '                             ^ type
        '                                     ^ type
            Dim items As New List(Of String) From {"a", "b"}
            '                ^ type
            '                                      ^ string
            Await Task.Delay(100)
            '          ^ function.method.call
            For Each item In items
            ' <- keyword.repeat
                If item IsNot Nothing AndAlso item.Length > 0 Then
                ' <- keyword.conditional
                '       ^ keyword.operator
                '             ^ constant.builtin
                    Console.WriteLine($"Item: {item,-10:N2}")
                    '                 ^ string
                    '                         ^ punctuation.special
                    '                                  ^ string.special
                End If
            Next
            Me.Process(CInt(3.5), #1/2/2024#, True)
            ' <- variable.builtin
            '          ^ function.builtin
            '                ^ number
            '                     ^ string.special
            '                                 ^ boolean
            Return items
        End Function
    End Class
End Namespace

#Region "Helpers"
' <- keyword.directive
Try
' <- keyword.exception
    Dim f = Function(x) x * 2
    '                ^ variable.parameter
    Process(f) : Total += 1 _
    ' <- function.call
    '                       ^ punctuation.special
        + 2
Catch ex As Exception
'           ^ type
End Try
#End Region
REM done
' <- comment
