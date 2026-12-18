/**
 * @file A small grammar of the output of diff and of patch files
 * @license MIT
 */

// xo writes this grammar for the code blocks of Markdown (D145). It reads the
// unified diff of diff -u and the extended headers of git diff. It copies no
// grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. It reads
// one line at a time, and it does not count the lines of a hunk. So a line
// that starts with --- or +++ is always the name of a file, also inside a
// hunk. A line that the grammar does not know is a node comment, so that bad
// input does not stop the highlighting of the lines after it.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

/**
 * Returns a token for the words at the start of a line, with the space after
 * them. The precedence makes it win over the token of a line of text.
 *
 * @param {string} words
 */
function start(words) {
  return token(prec(2, words + ' '));
}

module.exports = grammar({
  name: 'diff',

  extras: _ => [],

  rules: {
    source_file: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      $.command,
      $.index,
      $.mode,
      $.similarity,
      $.rename,
      $.copy,
      $.binary,
      $.old_file,
      $.new_file,
      $.hunk_header,
      $.addition,
      $.deletion,
      $.context,
      $.no_newline,
      $.comment,
    ),

    // A command, such as diff --git a/f b/f or diff -u old new.
    command: $ => seq(
      start('diff'),
      optional($._space),
      choice($.option, $.argument),
      repeat(seq($._space, choice($.option, $.argument))),
      optional($._space),
    ),

    // The index line of git, such as index 1a2b3c4..5d6e7f8 100644.
    index: $ => seq(
      start('index'),
      $.commit,
      optional(seq($._space, $.file_mode)),
      optional($._space),
    ),

    commit: _ => /[0-9a-fA-F]+(,[0-9a-fA-F]+)*\.\.[0-9a-fA-F]+/,

    // A line that gives the mode of a file, such as new file mode 100644.
    mode: $ => seq(
      choice(
        start('old mode'),
        start('new mode'),
        start('deleted file mode'),
        start('new file mode'),
      ),
      $.file_mode,
      optional($._space),
    ),

    file_mode: _ => /[0-7]+/,

    // A line that gives how much a renamed or copied file changed.
    similarity: $ => seq(
      choice(
        start('similarity index'),
        start('dissimilarity index'),
      ),
      $.score,
      optional($._space),
    ),

    score: _ => /[0-9]+%/,

    rename: $ => seq(
      choice(start('rename from'), start('rename to')),
      $.filename,
    ),

    copy: $ => seq(
      choice(start('copy from'), start('copy to')),
      $.filename,
    ),

    // Binary files a/f and b/f differ, and GIT binary patch.
    binary: _ => token(prec(2, choice(
      /Binary files [^\r\n]*/,
      /GIT binary patch[^\r\n]*/,
    ))),

    // The name of the old file, as in --- a/f. A line --- with no space
    // after it is a deleted line.
    old_file: $ => seq(start('---'), optional($._space), optional($.filename)),

    // The name of the new file, as in +++ b/f.
    new_file: $ => seq(start('+++'), optional($._space), optional($.filename)),

    // The name of a file, with the date after it if diff -u gives one.
    filename: _ => /[^\s][^\r\n]*/,

    // A hunk header, such as @@ -1,4 +1,5 @@ func main() {. A combined
    // diff of a merge has @@@ and three ranges.
    hunk_header: $ => seq(
      token(prec(2, /@@@?/)),
      repeat1(seq($._space, $.range)),
      $._space,
      token(prec(2, /@@@?/)),
      optional($.section),
    ),

    range: _ => /[-+][0-9]+(,[0-9]+)?/,

    // The text after a hunk header, which is often the line of the function
    // that holds the hunk.
    section: _ => /[^\r\n]+/,

    addition: _ => token(prec(1, /\+[^\r\n]*/)),

    deletion: _ => token(prec(1, /-[^\r\n]*/)),

    context: _ => token(prec(1, / [^\r\n]*/)),

    // \ No newline at end of file.
    no_newline: _ => token(prec(1, /\\[^\r\n]*/)),

    option: _ => /-[^\s]*/,

    argument: _ => /[^\s-][^\s]*/,

    // Any other line, such as the message of a commit that git
    // format-patch writes. patch skips such a line, so it is a comment.
    comment: _ => token(prec(-1, /[^\r\n]+/)),

    _space: _ => /[ \t]+/,

    _newline: _ => /\r?\n/,
  },
});
