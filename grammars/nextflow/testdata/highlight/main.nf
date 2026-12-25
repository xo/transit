#!/usr/bin/env nextflow
// <- comment
import groovy.json.JsonSlurper
// <- keyword.import
//     ^ module
//            ^ property
include { ALIGN; SORT as S } from './align'
// <- keyword.import
//        ^ function
//                    ^ keyword.operator
//                           ^ keyword.import
//                                ^ string
params.reads = 'a\n' // a comment
// <- variable.builtin
//     ^ property
//           ^ operator
//              ^ string
//               ^ string.escape
//                   ^ comment
process ALIGN {
// <- keyword.function
//      ^ function
//            ^ punctuation.bracket
    cpus 4
//  ^ function.builtin
//       ^ number
    input:
//  ^ label
    tuple val(meta), path(reads)
//  ^ function.builtin
//        ^ function.builtin
//            ^ variable
//                 ^ punctuation.delimiter
    output:
    path "x", emit: bam
//            ^ label
//                  ^ variable
    script:
    def x = true ?: null
//  ^ keyword.function
//          ^ boolean
//               ^ operator
//                  ^ constant.builtin
    """
    echo ${task.cpus}
//       ^ punctuation.special
//         ^ variable.builtin
//                  ^ punctuation.special
    """
}
workflow MAIN {
// <- keyword.function
//       ^ function
    ALIGN(ch, name: 1)
//  ^ function.call
//            ^ property
    ch.map { a, b -> [a: b, output: 1] }
//     ^ function.method.call
//           ^ variable.parameter
//              ^ variable.parameter
//                ^ operator
//                    ^ property
//                          ^ property
    ch.join(x)
//     ^ function.method.call
    println "a $x"
//  ^ function.call
//          ^ string
//              ^ variable
}
@Field
// <- attribute
class Foo {
// <- keyword.type
//    ^ type
    private int x = A_B
//  ^ keyword.modifier
//          ^ type.builtin
//                  ^ constant
    void run() { return this }
//       ^ function.method
//               ^ keyword.return
//                      ^ variable.builtin
}
if (x ==~ /a.b/) for (i in y) throw z
// <- keyword.conditional
//        ^ string.regexp
//               ^ keyword.repeat
//                            ^ keyword.exception
cache enabled: true
// <- function.call
//    ^ property
f([a: 1])
// ^ property
def g = (b: 1)
//       ^ property
process B { script: 'echo' }
//          ^ label
//                  ^ string
def s = """a"""
//      ^ string
f(output: 1)
//^ property
