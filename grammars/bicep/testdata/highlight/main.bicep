targetScope = 'subscription'
// <- keyword.storage
//          ^ operator
//            ^ string
#disable-next-line no-unused-params
// <- keyword.directive
import * as shared from 'shared.bicep'
// <- keyword.import
//     ^ operator
//       ^ keyword.import
//          ^ module
//                 ^ keyword.import
//                      ^ string.special.path
using './main.bicep'
// <- keyword.import
//    ^ string.special.path
@description('The region.')
// <- attribute
//^ attribute
//          ^ punctuation.bracket
//           ^ string
@sys.secure()
//^ module.builtin
//   ^ attribute
param location string = az.resourceGroup().location
// <- keyword.storage
//    ^ variable.parameter
//             ^ type.builtin
//                    ^ operator
//                      ^ module.builtin
//                         ^ function.method.call
//                                         ^ variable.member
param shape config
//          ^ type
type config = { name: string, size: int? }
// <- keyword.type
//   ^ type.definition
//            ^ punctuation.bracket
//              ^ property
//                  ^ punctuation.delimiter
//                    ^ type.builtin
//                                     ^ operator
func greet(name string) string => 'Hi ${name}\n'
// <- keyword.function
//   ^ function
//         ^ variable.parameter
//                             ^ operator
//                                ^ string
//                                    ^ punctuation.special
//                                      ^ variable
//                                          ^ punctuation.special
//                                           ^ string.escape
resource vnet 'Microsoft.Network/virtualNetworks@2023-04-01' existing = if (on) {
// <- keyword.storage
//       ^ variable
//            ^ string.special.path
//                                                           ^ keyword.modifier
//                                                                      ^ keyword.conditional
  type: on ? 'a' : 'b'
  // <- property
  //    ^ variable
  //       ^ operator
  //         ^ string
  //             ^ punctuation.delimiter
  //               ^ string
  'my-name': on ? off : null
  // <- property
  //              ^ variable
  //                    ^ constant.builtin
  for: 1
  // <- property
  resource subnet 'subnets' = {
  // <- keyword.storage
  //       ^ variable
  //              ^ string.special.path
  }
}
var ids = [for x in list: { id: x }]
// <- keyword.storage
//         ^ keyword.repeat
//               ^ keyword.repeat
//                  ^ variable
//                          ^ property
var names = map(ids, y => y.id)
//          ^ function.call
//                   ^ variable.parameter
var sum = reduce(ids, 0, (cur, next) => cur + 1)
//                        ^ variable.parameter
//                             ^ variable.parameter
//                                          ^ operator
//                                            ^ number
output ok bool = true
// <- keyword.storage
//        ^ type.builtin
//               ^ boolean
assert small = 1 < 2
// <- keyword.exception
