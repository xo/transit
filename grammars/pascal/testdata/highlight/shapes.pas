unit Shapes;
// <- keyword.import
//   ^ module

{$mode objfpc}
// <- keyword.directive

interface

uses SysUtils, Classes;
//   ^ module

type
  TShape = class(TObject)
  // <- type
  //       ^ keyword.type
  //             ^ type
  private
  // <- keyword.modifier
    FName: string;
    //     ^ type.builtin
  public
    constructor Create(const AName: string);
    // <- keyword.function
    //          ^ function
    //                 ^ keyword.modifier
    //                       ^ variable.parameter
    function Area: Double; virtual; abstract;
    //       ^ function
    //             ^ type
    //                     ^ keyword.modifier
    property Name: string read FName write FName;
    //       ^ property
  end;

implementation

constructor TShape.Create(const AName: string);
//          ^ type
//                 ^ function.method
//                              ^ variable.parameter
begin
  inherited Create;
  FName := AName; { a comment }
  //    ^ operator
  //              ^ comment
end;

function TShape.Area: Double;
var
  I: Integer;
begin
  Result := 0;
  // <- variable.builtin
  for I := 1 to 10 do
  // <- keyword.repeat
  //         ^ keyword.repeat
    if (I mod 2 = 0) and not Assigned(Self) then
    // <- keyword.conditional
    //    ^ keyword.operator
    //                       ^ function.builtin
    //                                ^ variable.builtin
      Result := Result + I * 1.5
      //                     ^ number
    else
      WriteLn('odd: ', I, #13#10, nil, True);
      // <- function.builtin
      //      ^ string
      //                  ^ string
      //                          ^ constant.builtin
      //                               ^ boolean
  try
    Self.Free;
    //   ^ variable.member
  except
  // <- keyword.exception
    on E: Exception do raise;
    //    ^ type
  end;
end;

end.
