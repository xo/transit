/**
 * @file A small grammar of Mermaid
 * @license MIT
 */

// xo writes this grammar from the syntax reference of Mermaid, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. Each
// kind of diagram of Mermaid has a language of its own, so the grammar does
// not read the form of a diagram. A diagram is a list of items: keywords,
// names, nodes with their shapes, arrows, labels, messages, strings,
// numbers, dates, colors and groups in braces. A line break is white space.
// The grammar reads the common diagrams: flowchart, sequenceDiagram,
// classDiagram, stateDiagram, erDiagram, gantt, pie, journey and gitGraph.
//
// Each keyword is a node keyword, which holds an anonymous node with the
// name of the keyword, such as "subgraph". The token identifier is the word
// of the grammar, so a keyword is never a part of a longer name. A name can
// hold - between two letters or digits, as in stateDiagram-v2.
//
// A node is a name with a shape right after it, with no space, such as
// A[Text], B(Text) or C{Text}. The shape is one token, and its text can
// hold spaces. An edge label is text between two |, as in -->|yes|. A
// message is : with a space after it, and the text to the end of the line,
// as in A->>B: Hello. Such text can hold any character.
//
// A character that no other token reads is an item other, so that bad
// input does not stop the highlighting of the rest of the diagram.
//
// The grammar needs no external scanner. A comment is %% to the end of the
// line. A directive is %%{ ... }%%.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  // The kinds of diagram.
  'graph', 'flowchart', 'sequenceDiagram', 'classDiagram', 'stateDiagram',
  'stateDiagram-v2', 'erDiagram', 'gantt', 'pie', 'journey', 'gitGraph',
  'mindmap', 'timeline', 'quadrantChart', 'requirementDiagram',
  'C4Context', 'sankey-beta', 'xychart-beta', 'block-beta',
  // The directions.
  'TB', 'TD', 'BT', 'RL', 'LR', 'direction',
  // Flowcharts.
  'subgraph', 'end', 'style', 'classDef', 'class', 'linkStyle', 'click',
  'call', 'href', 'default',
  // Sequence diagrams.
  'participant', 'actor', 'as', 'loop', 'alt', 'else', 'opt', 'par', 'and',
  'critical', 'break', 'rect', 'note', 'Note', 'over', 'left', 'right', 'of',
  'activate', 'deactivate', 'autonumber', 'create', 'destroy', 'box', 'link',
  'links',
  // State diagrams.
  'state', 'fork', 'join', 'choice',
  // Gantt charts, pie charts and journeys.
  'title', 'dateFormat', 'axisFormat', 'tickInterval', 'excludes',
  'includes', 'todayMarker', 'weekday', 'section', 'showData', 'accTitle',
  'accDescr',
  // Git graphs.
  'commit', 'branch', 'checkout', 'switch', 'merge', 'cherry-pick', 'id',
  'tag', 'type', 'order',
];

module.exports = grammar({
  name: 'mermaid',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  rules: {
    diagram: $ => repeat($._item),

    _item: $ => choice(
      $.directive,
      $.keyword,
      $.identifier,
      $.node,
      $.arrow,
      $.edge_label,
      $.message,
      $.string,
      $.number,
      $.date,
      $.color,
      $.block,
      $.start_end,
      ':',
      ':::',
      ',',
      ';',
      $.other,
    ),

    keyword: _ => choice(...KEYWORDS),

    // A node and its shape, such as A[Text].
    node: $ => seq(
      field('name', $.identifier),
      field('shape', $.shape),
    ),

    // The shape of a node, right after its name, with no space. The text of
    // a shape is on one line.
    shape: _ => token.immediate(prec(1, choice(
      /\[[^\]\n]*\]/,
      /\[\[[^\]\n]*\]\]/,
      /\[\([^)\n]*\)\]/,
      /\[\/[^\]\n]*[\/\\]\]/,
      /\[\\[^\]\n]*[\/\\]\]/,
      /\[\"[^"\n]*\"\]/,
      /\([^)\n]*\)/,
      /\(\[[^\]\n]*\]\)/,
      /\(\([^)\n]*\)\)/,
      /\(\(\([^)\n]*\)\)\)/,
      /\{[^}\n]*\}/,
      /\{\{[^}\n]*\}\}/,
      />[^\]\n]*\]/,
    ))),

    // An arrow or a link of a flowchart, of a sequence diagram, of a class
    // diagram or of an entity relationship diagram.
    arrow: _ => token(prec(1, choice(
      // Flowcharts: -->, ---, -.->, ==>, <-->, --o, --x, ~~~ and the start
      // of a link with text, such as -- or -. or ==.
      /[<ox]?--+[->ox]?/,
      /[<ox]?-\.+-?[>ox]?/,
      /[<ox]?==+[=>ox]?/,
      /\.+->?/,
      /~~~+/,
      // Sequence diagrams: ->, ->>, -->>, -x, -), <<->>.
      /<<--?>>/,
      /--?(>>?|x|\))/,
      // Class diagrams: <|--, --|>, *--, o--, ..>, ..|>, <|.., ...
      /(<\||\*|o|<)?(--|\.\.)(\|>|\*|o|>)?/,
      // Entity relationship diagrams: ||--o{, }|..|{, |o--o|, ...
      /[|}][|o](--|\.\.)[|o][|{]/,
    ))),

    // A label of an edge, such as |yes| in A -->|yes| B.
    edge_label: _ => /\|[^|\n]*\|/,

    // A message: a colon, a space, and the text to the end of the line, as
    // in A->>B: Hello or Animal : +int age. A text that starts with a digit
    // or a quote is not a message, so that the value of a pie chart is a
    // number and the value of an attribute of a git graph is a string.
    message: _ => token(seq(':', /[ \t]+/, /[^\s0-9"][^\n]*/)),

    // A block in braces, such as the body of a class or of an entity.
    block: $ => seq('{', repeat($._item), '}'),

    // The start or the end of a state diagram.
    start_end: _ => '[*]',

    string: _ => /"[^"\n]*"/,

    // A number, with an optional unit, such as 386, 2.5, 30d or 4px.
    number: _ => /[0-9]+(\.[0-9]+)?[a-zA-Z%]*/,

    date: _ => /[0-9]{4}-[0-9]{2}-[0-9]{2}/,

    color: _ => /#[0-9a-fA-F]{3,8}/,

    identifier: _ => /[A-Za-z_À-￿][A-Za-z0-9_À-￿]*(-[A-Za-z0-9_À-￿]+)*/,

    // A directive, such as %%{init: {"theme": "forest"}}%%.
    directive: _ => token(prec(1, /%%\{([^%]|%[^%])*%%/)),

    comment: _ => /%%[^\n]*/,

    // A character that no other token reads.
    other: _ => token(prec(-1, /[^\s]/)),
  },
});
