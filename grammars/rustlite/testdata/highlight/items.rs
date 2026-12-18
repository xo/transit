//! The crate.
// <- comment.documentation

/// A point.
// <- comment.documentation

#[derive(Debug, Clone)]
// <- attribute
//^ attribute
//       ^ type
pub struct Point<'a, T> {
    // <- keyword
    //     ^ type
    //           ^ label
    x: i32,
    // ^ type.builtin
    name: &'a str,
    //     ^ label
    //        ^ type.builtin
}

/* a /* nested */ comment */ const MAX: u32 = 0x1F;
// <- comment
//                 ^ comment
//                            ^ keyword
//                                  ^ constant
//                                             ^ constant.builtin

fn area(mut w: f64, h: f64) -> f64 {
// <- keyword
// ^ function
//      ^ keyword
//          ^ variable.parameter
//                  ^ variable.parameter
    w * h
}

impl Point<'_, u8> {
    fn new(s: &str) -> Self {
    // ^ function
    //     ^ variable.parameter
    //                 ^ type
        let c = 'x';
        //      ^ string
        let raw = r#"a "b" c"#;
        //        ^ string
        println!("{}\n", self.name.len());
        // <- function.macro
        //          ^ escape
        //               ^ variable.builtin
        //                    ^ property
        //                         ^ function.method
        let v = vec![1, 2].iter().map(|x| x + 1)?;
        //      ^ function.macro
        //           ^ constant.builtin
        Some(true)
        // <- function
        //   ^ constant.builtin
    }
}
