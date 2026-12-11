MATCH (a:Person {name: 'Ann'})-[r:KNOWS*1..3]->(b) WHERE a.age > $min RETURN a.name AS n;
// <- keyword.statement
//     ^ variable
//       ^ type
//               ^ property
//                     ^ string
//                            ^ operator
//                              ^ variable
//                                ^ type
//                                      ^ number
//                                       ^ operator
//                                           ^ operator
//                                                 ^ keyword
//                                                       ^ variable
//                                                         ^ property
//                                                             ^ operator
//                                                               ^ variable.parameter
//                                                                    ^ keyword.statement
//                                                                             ^ property
//                                                                                  ^ keyword
//                                                                                     ^ variable
OPTIONAL MATCH (n)<-[:LIKES]-(m:A|B) WHERE n.x IS NOT NULL AND m:Admin
// <- keyword.statement
//                ^ operator
//                    ^ type
//                              ^ type
//                                ^ type
//                                             ^ keyword.operator
//                                                ^ keyword.operator
//                                                    ^ constant.builtin
//                                                         ^ keyword.operator
//                                                               ^ type
RETURN count(n), toUpper(n.name), my.fn(1), CASE WHEN true THEN 1 ELSE 2 END;
//     ^ function.builtin
//               ^ function.builtin
//                                ^ variable
//                                   ^ function.call
//                                          ^ keyword.conditional
//                                                    ^ boolean
//                                                                       ^ keyword.conditional
CALL db.labels() YIELD label; // a comment
// <- keyword.statement
//   ^ module
//      ^ function.call
//               ^ keyword.statement
//                            ^ comment
UNWIND [1, 2] AS x MERGE (n {id: x}) ON CREATE SET n.c = 1;
// <- keyword.statement
//     ^ punctuation.bracket
//            ^ keyword
//               ^ variable
//                 ^ keyword.statement
//                           ^ property
//                               ^ variable
//                                   ^ keyword
//                                             ^ keyword.statement
//                                                   ^ property
