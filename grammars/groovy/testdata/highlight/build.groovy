package com.example
// <- keyword.import
//      ^ module
import groovy.transform.CompileStatic
// <- keyword.import
//                      ^ property

@CompileStatic
// <- attribute
class Greeter implements Serializable {
// <- keyword.type
//    ^ type
//            ^ keyword
//                       ^ type
    private String name = 'world' // a comment
//  ^ keyword.modifier
//          ^ type
//                 ^ variable
//                      ^ operator
//                        ^ string
//                                ^ comment
    static void main(String[] args) {
//  ^ keyword.modifier
//         ^ type.builtin
//              ^ function.method
//                            ^ variable
        def g = new Greeter(name: "Ken", count: 0x1F)
//      ^ keyword.function
//              ^ keyword.operator
//                  ^ function.call
//                          ^ property
//                                ^ string
//                                              ^ number
        println "Hello, $g.name! ${args.size() + 1}\n"
//      ^ function.call
//               ^ string
//                      ^ punctuation.special
//                       ^ variable
//                               ^ punctuation.special
//                                      ^ function.method.call
//                                                 ^ string.escape
        def ok = text ==~ /[a-z]+/ && total / 2 > 1
//                    ^ operator
//                        ^ string.regexp
//                                          ^ operator
        m.each { k, v -> println "$k=$v" }
//        ^ property
//               ^ variable.parameter
//                  ^ variable.parameter
//                    ^ operator
        if (x == null) return true else throw new Error()
//      ^ keyword.conditional
//               ^ constant.builtin
//                     ^ keyword.return
//                            ^ boolean
//                                      ^ keyword.exception
        for (i in 0..<10) { continue }
//      ^ keyword.repeat
//             ^ keyword.operator
//                 ^ operator
//                          ^ keyword.repeat
    }
}

plugins {
// <- function.call
    id 'org.springframework.boot' version '3.2.0'
//  ^ function.call
//     ^ string
//                                ^ function.call
}
apply plugin: 'idea'
// <- function.call
//    ^ property
dependencies {
// <- function.call
    implementation 'org.slf4j:slf4j-api:2.0.9'
//  ^ function.call
    testImplementation(platform("org.junit:junit-bom:5.10.0"))
//  ^ function.call
//                     ^ function.call
}
