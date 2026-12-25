= One
// <- punctuation.special
//^ markup.heading.1
== Two
// ^ markup.heading.2
=== Three
//  ^ markup.heading.3
==== Four
//   ^ markup.heading.4
===== Five
//    ^ markup.heading.5
====== Six
//     ^ markup.heading.6
- *bold* _it_ `raw` https://a.org <lab> @ref \# ~
// <- punctuation.special
// ^ markup.strong
//        ^ markup.italic
//             ^ markup.raw
//                  ^ markup.link.url
//                                 ^ markup.link.label
//                                       ^ markup.link
//                                           ^ string.escape
//                                              ^ character.special
#import "a.typ": a
// <- punctuation.special
// ^ keyword
//       ^ string
//             ^ punctuation.delimiter
//               ^ variable
#set page(margin: 1cm, flipped: true)
//   ^ function
//       ^ punctuation.bracket
//        ^ variable.parameter
//                ^ number
//                              ^ constant.builtin
#set text
//   ^ function
#show: it => (a: 1)
//     ^ variable.parameter
//        ^ operator
//            ^ property
#let f(a) = a
//   ^ function
//     ^ variable.parameter
See #x.y and #a.f(1)[b].
//   ^ variable
//     ^ property
//              ^ function
//                  ^ punctuation.bracket
#{
  let g(b) = x.map(c => c)
  //  ^ function
  //    ^ variable.parameter
  //           ^ function
  //               ^ variable.parameter
  show link
  //   ^ function
  d => 1
  // <- variable.parameter
}
$a + pi frac(1)$
// <- punctuation.special
// ^ operator
//   ^ constant
//      ^ function
//          ^ punctuation.bracket
//           ^ number
$b$
// <- punctuation.special
/* a
*/
```rust
x
```
// <- punctuation.delimiter
