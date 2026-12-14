//! The Rust oracle of D71. It reads the languages, the name of the root
//! language, a text, the length of its chunks and whether to parse a tree
//! first as JSON on stdin. It highlights the text with the highlighter of
//! upstream, and it prints each layer that the highlighter builds as JSON on
//! stdout, in the order of D72.

use std::{
    cell::RefCell,
    io::{self, Read, Write},
    ops, process,
};

use serde::{Deserialize, Serialize};

/// The highlighter of upstream, which build.rs patches to call record_layer.
#[allow(dead_code, unused_imports, unused_variables, clippy::all)]
mod highlight {
    include!(concat!(env!("OUT_DIR"), "/highlight.rs"));
}

use highlight::{HighlightConfiguration, HighlightSource, Highlighter};

/// A language of the input.
#[derive(Deserialize)]
struct LanguageInput {
    name: String,
    library: String,
    symbol: String,
    injections: String,
}

/// The input on stdin.
#[derive(Deserialize)]
struct Input {
    languages: Vec<LanguageInput>,
    root: String,
    source: String,
    /// The least length of a chunk of the source, or 0 to give the source
    /// as one slice.
    #[serde(default)]
    chunk_len: usize,
    /// Whether to parse the source with the root language first, and give
    /// the tree to the highlighter.
    #[serde(default)]
    tree: bool,
    /// The included ranges of the parse of the tree, or none for the whole
    /// source.
    #[serde(default)]
    included_ranges: Vec<RangeInput>,
}

/// An included range of the input.
#[derive(Deserialize)]
struct RangeInput {
    start_byte: usize,
    end_byte: usize,
    start_point: [usize; 2],
    end_point: [usize; 2],
}

/// A range of a layer.
#[derive(Serialize)]
struct RangeOutput {
    start_byte: u64,
    end_byte: u64,
    start_point: [u64; 2],
    end_point: [u64; 2],
}

/// A layer that HighlightIterLayer::new pushed.
#[derive(Serialize)]
struct LayerOutput {
    name: String,
    depth: u64,
    ranges: Vec<RangeOutput>,
    tree: String,
}

thread_local! {
    /// The layers that record_layer recorded, in the order of the pushes.
    static LAYERS: RefCell<Vec<LayerOutput>> = const { RefCell::new(Vec::new()) };
}

/// Records a layer. The patched HighlightIterLayer::new calls it before it
/// pushes the layer.
fn record_layer(name: &str, depth: usize, ranges: &[tree_sitter::Range], tree: &tree_sitter::Tree) {
    let ranges = ranges
        .iter()
        .map(|r| RangeOutput {
            start_byte: r.start_byte as u64,
            end_byte: r.end_byte as u64,
            start_point: [r.start_point.row as u64, r.start_point.column as u64],
            end_point: [r.end_point.row as u64, r.end_point.column as u64],
        })
        .collect();
    let layer = LayerOutput {
        name: name.to_string(),
        depth: depth as u64,
        ranges,
        tree: tree.root_node().to_sexp(),
    };
    LAYERS.with(|l| l.borrow_mut().push(layer));
}

/// Text split into chunks like a rope's, each ending at a character
/// boundary. It is ChunkedSource of crates/cli/src/tests/highlight_test.rs.
#[derive(Clone, Copy)]
struct ChunkedSource<'a> {
    bytes: &'a [u8],
    // The start of each chunk, then the end of the text.
    bounds: &'a [usize],
}

impl<'a> HighlightSource for ChunkedSource<'a> {
    type Chunk = &'a [u8];
    type Chunks = std::vec::IntoIter<&'a [u8]>;

    fn len(&self) -> usize {
        self.bytes.len()
    }

    fn chunk_at(&self, byte_offset: usize) -> &'a [u8] {
        if byte_offset >= self.bytes.len() {
            return &[];
        }
        let i = self.bounds.partition_point(|&bound| bound <= byte_offset);
        &self.bytes[byte_offset..self.bounds[i]]
    }

    fn chunks(&self, range: ops::Range<usize>) -> Self::Chunks {
        let mut chunks = Vec::new();
        let mut start = range.start;
        while start < range.end {
            let end = (start + self.chunk_at(start).len()).min(range.end);
            chunks.push(&self.bytes[start..end]);
            start = end;
        }
        chunks.into_iter()
    }
}

/// Chunk boundaries for `text`, at least `chunk_len` bytes apart, in UTF-8.
/// It is chunk_bounds of crates/cli/src/tests/highlight_test.rs.
fn chunk_bounds(text: &str, chunk_len: usize) -> Vec<usize> {
    let mut bounds = vec![0];
    let mut end = 0;
    for c in text.chars() {
        end += c.len_utf8();
        if end - bounds.last().unwrap() >= chunk_len {
            bounds.push(end);
        }
    }
    if *bounds.last().unwrap() < end {
        bounds.push(end);
    }
    bounds
}

/// Highlights source with root, reads every event, and returns the first
/// error.
fn highlight_all<'a, S: HighlightSource + 'a>(
    root: &'a HighlightConfiguration,
    configs: &'a [HighlightConfiguration],
    source: S,
    tree: Option<&tree_sitter::Tree>,
) -> Result<(), String> {
    let mut highlighter = Highlighter::new();
    let events = highlighter
        .highlight(root, source, tree, None, |name| {
            configs.iter().find(|c| c.language_name == name)
        })
        .map_err(|e| format!("highlighting: {e}"))?;
    for event in events {
        event.map_err(|e| format!("highlighting: {e}"))?;
    }
    Ok(())
}

/// Loads the language that the function symbol of the shared library path
/// returns, as the loader of upstream does.
fn load_language(path: &str, symbol: &str) -> Result<tree_sitter::Language, String> {
    // SAFETY: the library is a grammar that the test module built, and the
    // function has the type of tree_sitter_<name> of a generated parser.
    unsafe {
        let lib = libloading::Library::new(path).map_err(|e| format!("loading {path}: {e}"))?;
        let func = lib
            .get::<libloading::Symbol<unsafe extern "C" fn() -> tree_sitter::Language>>(
                symbol.as_bytes(),
            )
            .map_err(|e| format!("finding {symbol} in {path}: {e}"))?;
        let language = func();
        // The language points into the library, so the library stays loaded
        // until the program ends.
        std::mem::forget(lib);
        Ok(language)
    }
}

/// Runs the oracle on the input text, and returns the output text.
fn run(input: &str) -> Result<String, String> {
    let input: Input =
        serde_json::from_str(input).map_err(|e| format!("reading the input: {e}"))?;
    let mut configs = Vec::with_capacity(input.languages.len());
    for l in &input.languages {
        let language = load_language(&l.library, &l.symbol)?;
        let config = HighlightConfiguration::new(language, l.name.as_str(), "", &l.injections, "")
            .map_err(|e| format!("making the configuration of {}: {e}", l.name))?;
        configs.push(config);
    }
    let root = configs
        .iter()
        .find(|c| c.language_name == input.root)
        .ok_or_else(|| format!("finding the root language {}", input.root))?;
    let tree = if input.tree {
        let ranges: Vec<tree_sitter::Range> = input
            .included_ranges
            .iter()
            .map(|r| tree_sitter::Range {
                start_byte: r.start_byte,
                end_byte: r.end_byte,
                start_point: tree_sitter::Point::new(r.start_point[0], r.start_point[1]),
                end_point: tree_sitter::Point::new(r.end_point[0], r.end_point[1]),
            })
            .collect();
        let mut parser = tree_sitter::Parser::new();
        parser
            .set_language(&root.language)
            .map_err(|e| format!("setting the language of the tree: {e}"))?;
        parser
            .set_included_ranges(&ranges)
            .map_err(|e| format!("setting the included ranges of the tree: {e}"))?;
        Some(
            parser
                .parse(&input.source, None)
                .ok_or("parsing the tree")?,
        )
    } else {
        None
    };
    if input.chunk_len == 0 {
        highlight_all(root, &configs, input.source.as_bytes(), tree.as_ref())?;
    } else {
        let bounds = chunk_bounds(&input.source, input.chunk_len);
        let source = ChunkedSource {
            bytes: input.source.as_bytes(),
            bounds: &bounds,
        };
        highlight_all(root, &configs, source, tree.as_ref())?;
    }
    let mut layers = LAYERS.with(RefCell::take);
    // The order of D72: the start of the first range, then the depth. The
    // sort is stable, so equal layers keep the order of the pushes.
    layers.sort_by_key(|l| (l.ranges.first().map_or(0, |r| r.start_byte), l.depth));
    serde_json::to_string(&layers).map_err(|e| format!("writing the output: {e}"))
}

fn main() {
    let mut input = String::new();
    if let Err(e) = io::stdin().read_to_string(&mut input) {
        eprintln!("injectoracle: reading stdin: {e}");
        process::exit(1);
    }
    match run(&input) {
        Ok(out) => {
            if let Err(e) = writeln!(io::stdout(), "{out}") {
                eprintln!("injectoracle: writing stdout: {e}");
                process::exit(1);
            }
        }
        Err(e) => {
            eprintln!("injectoracle: {e}");
            process::exit(1);
        }
    }
}
