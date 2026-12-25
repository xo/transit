/**
 * @file A small grammar of PlantUML
 * @license MIT
 */

// xo writes this grammar from the language reference guide of PlantUML, for
// the code blocks of Markdown (D145). It copies no grammar of another
// project.
//
// The grammar is small and lenient, because it serves a highlighter. Each
// kind of diagram of PlantUML has a language of its own, so the grammar does
// not read the form of a diagram. A diagram is a list of lines, and a line is
// a list of items: keywords, names, arrows, labels, messages, strings,
// numbers, colors and stereotypes. A brace is an item, and the grammar does
// not match it with the other brace. A character that no other token reads
// is an item other, so that bad input does not stop the highlighting.
//
// Most keywords are keywords only at the start of a line, such as class and
// participant. The words that come later in a line, such as as and of, are a
// list of their own. Each keyword is a node keyword, which holds an
// anonymous node with the name of the keyword, such as "class".
//
// Some tokens also depend on the place in the line. At the start of a line,
// ' starts a comment, :text; is an activity, |name| is a swimlane, and a
// character such as + or * is a bullet or the visibility of a member. Later
// in a line, a colon and the text after it are a message, as in
// A -> B : Hello.
//
// A note, a legend, a title, a header, a footer or a ref with no text on its
// own line is a text block. It runs to its end, such as end note. The
// content of @startjson, @startyaml, @startdot and @startlatex is one node,
// so that the injection query can give it to another grammar.
//
// The grammar needs no external scanner.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The keywords that declare an element of a diagram.
const KINDS = [
  'class', 'interface', 'enum', 'annotation', 'entity', 'struct',
  'exception', 'protocol', 'metaclass', 'stereotype', 'circle', 'diamond',
  'object', 'map', 'json', 'actor', 'participant', 'boundary', 'control',
  'database', 'collections', 'queue', 'usecase', 'component', 'node',
  'artifact', 'folder', 'frame', 'cloud', 'rectangle', 'card', 'file',
  'storage', 'package', 'namespace', 'state', 'agent', 'hexagon', 'person',
  'process', 'port', 'portin', 'portout', 'stack', 'action', 'together',
  'partition', 'box', 'clock', 'concise', 'robust', 'binary', 'analog',
];

// The keywords that a keyword of KINDS can follow, as in abstract class.
const PREFIXES = ['abstract', 'create', 'hide', 'show', 'remove', 'restore'];

// The other keywords at the start of a line.
const STATEMENTS = [
  'activate', 'deactivate', 'destroy', 'return', 'autonumber',
  'autoactivate', 'newpage', 'skinparam', 'scale', 'start', 'stop', 'end',
  'if', 'elseif', 'endif', 'while', 'endwhile', 'repeat', 'backward', 'fork',
  'endfork', 'split', 'switch', 'case', 'endswitch', 'detach', 'kill',
  'left', 'right', 'top', 'bottom', 'center', 'allowmixing', 'allow_mixing',
  'set', 'sprite', 'also', 'floating',
];

// The keywords that take the rest of the line as a text.
const LABELED = [
  'alt', 'else', 'opt', 'loop', 'par', 'par2', 'break', 'critical', 'group',
  'caption', 'mainframe',
];

// The keywords that can come after the first item of a line.
const MODIFIERS = [
  'as', 'of', 'over', 'left', 'right', 'top', 'bottom', 'to', 'direction',
  'extends', 'implements', 'then', 'is', 'not', 'on', 'link', 'order',
  'again', 'note', 'if', 'while', 'fork', 'split', 'merge', 'box', 'header',
  'footer',
];

// The parts of an arrow: the head on the left, the line, the direction or
// the style in the middle, and the head on the right.
const LEFT = String.raw`(<\||<<|<|\*|\+|\^|#|o|x|[}|][|o]|\\\\?|\/\/?)`;
const LINE = '[-.=~]';
const STYLE = String.raw`\[[^\]\n]*\]`;
const TURN = '(up|down|left|right|do|le|ri|u|d|l|r)';
const RIGHT = String.raw`(\|>|>>?([ox][ \t])?|\*|\+|\^|#|[o|][{|]|[ox][ \t]|\\\\?|\/\/?)`;

/**
 * Returns the rules of a diagram whose text is in another language, such as
 * @startjson.
 *
 * @param {string} name
 */
function embedded(name) {
  return {
    [`${name}_block`]: $ => prec.right(seq(
      alias(`@start${name}`, $.directive),
      optional($.text),
      optional(seq(
        $._newline,
        optional($.content),
        optional(alias(token(prec(3, `@end${name}`)), $.directive)),
      )),
    )),
  };
}

module.exports = grammar({
  name: 'plantuml',

  extras: $ => [
    /[ \t\r]/,
    $.block_comment,
  ],

  word: $ => $.identifier,

  rules: {
    // A line ends at a newline or at the end of the input. A text block
    // holds the newlines in it.
    source_file: $ => seq(
      repeat(seq(optional($._line), $._newline)),
      optional($._line),
    ),

    _line: $ => choice(
      $.comment,
      $.line,
      $.text_block,
      $.json_block,
      $.yaml_block,
      $.dot_block,
      $.latex_block,
    ),

    line: $ => choice(
      seq($._first, repeat($._item)),
      // The lines of the preprocessor.
      seq(alias($._include, $.preprocessor), $.path),
      seq($.preprocessor, repeat($._argument)),
    ),

    // The first item of a line.
    _first: $ => choice(
      alias($._statement, $.keyword),
      alias($._kind, $.keyword),
      $._prefixed_kind,
      $.divider,
      $.activity,
      $.usecase_actor,
      $.swimlane,
      $.bullet,
      $._common,
      $.directive,
      // A text to the end of the line, as in alt successful case.
      alias($._labeled, $.keyword),
      seq(alias($._labeled, $.keyword), $.text),
      seq($.directive, $.text),
      seq(alias($._titled, $.keyword), choice($.text, $.message)),
      // A note with its text on the same line.
      seq($._note, $.message),
      seq(alias($._note_keyword, $.keyword), $.string),
    ),

    // A keyword such as abstract, and the kind of the element after it.
    _prefixed_kind: $ => prec.right(seq(
      alias($._prefix, $.keyword),
      optional(alias($._kind, $.keyword)),
    )),

    // An item that is not the first item of a line.
    _item: $ => choice(
      alias($._modifier, $.keyword),
      $.color,
      $.operator,
      $.message,
      $._common,
    ),

    _common: $ => choice(
      $._atom,
      $.arrow,
      $.label,
      '{',
      '}',
      ')',
    ),

    // The items that can also come in the arguments of a call.
    _atom: $ => choice(
      $.call,
      $.identifier,
      $.variable,
      $.builtin,
      $.string,
      $.number,
      $.date,
      $.stereotype,
      $.link,
      $.component,
      $.start_end,
      $.member_modifier,
      $.style_tag,
      ',',
      ';',
      '::',
      $.other,
    ),

    _statement: _ => choice(...STATEMENTS, /else[ \t]+if/),
    _kind: _ => choice(...KINDS),
    _prefix: _ => choice(...PREFIXES),
    _labeled: _ => choice(...LABELED),
    _titled: _ => choice('title', 'header', 'footer'),
    _note_keyword: _ => choice('note', 'hnote', 'rnote', 'ref'),
    _modifier: _ => choice(...MODIFIERS),

    // A note, a legend, a title, a header or a footer on more than one line.
    text_block: $ => prec.right(seq(
      choice(
        $._note,
        alias($._titled, $.keyword),
        seq(
          alias('legend', $.keyword),
          repeat(choice(alias($._modifier, $.keyword), $.identifier, $.color)),
        ),
      ),
      optional(seq(
        $._newline,
        optional($.content),
        optional(alias($._text_end, $.keyword)),
      )),
    )),

    // The start of a note, as in note left of Alice #aqua.
    _note: $ => prec.right(seq(
      alias($._note_keyword, $.keyword),
      optional(seq(
        $._note_item,
        repeat(choice($._note_item, $.string)),
      )),
    )),

    _note_item: $ => choice(
      alias($._modifier, $.keyword),
      $.identifier,
      $.variable,
      $.color,
      $.stereotype,
      $.component,
      $.label,
      ',',
      '::',
    ),

    _text_end: _ => token(prec(3,
      /end[ \t]*([hr]?note|ref|legend|title|header|footer)/,
    )),

    ...embedded('json'),
    ...embedded('yaml'),
    ...embedded('dot'),
    ...embedded('latex'),

    // The lines of a text block or of a diagram in another language. The
    // precedence of a line is the highest, so that its text is never a token
    // of PlantUML. The token of an end comes first, because the token that
    // comes first wins when two tokens match the same text.
    content: $ => prec.right(repeat1(choice($._content_line, $._newline))),

    _content_line: _ => token(prec(3, /[^\s][^\n]*/)),

    // The start and the end of a diagram, such as @startuml.
    directive: _ => /@(start|end)[A-Za-z0-9_]*/,

    // The text after a keyword such as title or alt. It does not start with
    // a colon or a parenthesis, so that a member title : String and a
    // branch else (no) keep their forms.
    text: _ => token(prec(1, /[^\s:(][^\n]*/)),

    // A line of the preprocessor that takes the name of a file or a theme.
    _include: _ => /!(include(_many|_once|url|sub|def)?|import|theme|pragma)/,

    path: _ => /[^\s][^\n]*/,

    // A line of the preprocessor, such as !define or !$name = 1.
    preprocessor: _ => /![A-Za-z_]*/,

    // A call or the declaration of a method. The parenthesis comes right
    // after the name. The arguments end at the end of the line, so a call
    // that does not close is not an error.
    call: $ => seq(
      field('name', choice($.identifier, $.variable, $.builtin)),
      $.arguments,
    ),

    arguments: $ => prec.right(seq(
      token.immediate(prec(1, '(')),
      repeat($._argument),
      optional(')'),
    )),

    _argument: $ => choice(
      $._atom,
      $.color,
      $.operator,
      alias($._single_quoted, $.string),
      $.group,
      // The precedence is above the precedence of a message, so that the
      // type of a parameter is not a message.
      alias(token(prec(1, ':')), ':'),
      '{',
      '}',
    ),

    group: $ => prec.right(seq('(', repeat($._argument), optional(')'))),

    // An arrow or a link, such as ->, <|--, -[#red]->, -up-> or ||--o{. A
    // head o or x on the right has a space after it, so that it is not the
    // start of a name.
    arrow: _ => token(choice(
      new RegExp(`${LEFT}?${LINE}+(${STYLE})?${TURN}?(${STYLE})?${LINE}+${RIGHT}?`),
      new RegExp(`${LEFT}?${LINE}+${STYLE}${LINE}*${RIGHT}?`),
      /(<\||<<|<|\\\\?|\/\/?)[-.=~](>>?|\|>)?/,
      /[-.=~](>>?|\|>)([ox][ \t])?/,
      /-([ox][ \t]|\\\\?|\/\/?)/,
    )),

    // A title between two dividers, as in == Start == or -- Names --, or
    // a delay, as in ...5 minutes later....
    divider: _ => token(choice(
      /==+[^=\n]+==+/,
      /--+[^->\n.=\[][^->\n]*--+/,
      /\.\.+[ \t][^\n]*[ \t]\.\.+/,
      /__+[^_\n]+__+/,
      /\.\.\.[^\n]*/,
    )),

    // An activity, as in :Read the file;. It can have a color before it, and
    // it can span lines.
    activity: _ => token(choice(
      /(#[^\s:;]*)?:[^\n]*;/,
      /(#[^\s:;]*)?:[^:;\n]*(\n[^:;\n]*)+;/,
    )),

    // An actor of a use case diagram, as in :Main user:.
    usecase_actor: _ => /:[^:;\n]+:/,

    swimlane: _ => /\|[^|\n]+\|([^|\n]+\|)?/,

    // A bullet of a mind map, or the visibility of a member of a class.
    bullet: _ => /(\*+|\++|-+|#+|~)_?/,

    // A message: a colon and the text to the end of the line.
    message: _ => /:[^:\n][^\n]*/,

    // A text in parentheses: a use case, a condition or an answer.
    label: _ => /\(([^()\n]|\([^()\n]*\))*\)/,

    // A component, as in [Web server].
    component: _ => /\[[^\[\]\n]+\]/,

    // The start or the end of a state diagram.
    start_end: _ => choice('[*]', '[H]', '[H*]'),

    // A stereotype, as in <<service>> or << (S,#FF7700) Singleton >>.
    stereotype: _ => /<<[^<>\n]*>>/,

    member_modifier: _ => /\{(static|abstract|classifier|field|method)\}/,

    style_tag: _ => choice('<style>', '</style>'),

    link: _ => /\[\[[^\]\n]*\]\]/,

    // A color or a style, such as #red, #FF7700 or #white/blue.
    color: _ => /#[A-Za-z0-9]+([|\/\\-][A-Za-z0-9]+)?/,

    string: _ => /"[^"\n]*"/,

    _single_quoted: _ => /'[^'\n]*'/,

    // A number, with an optional unit, such as 10, 2.5 or 50px.
    number: _ => /[0-9]+(\.[0-9]+)*[A-Za-z%]*/,

    date: _ => /[0-9]{4}[-\/][0-9]{2}[-\/][0-9]{2}/,

    operator: _ => /[=!<>]=?|\?=|&&|\|\||[+*\/~-]/,

    // A name, which can hold a dot, as in com.example.Shop.
    identifier: _ => /[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_\u0080-\uFFFF]*([.'][A-Za-z0-9_\u0080-\uFFFF]+)*/,

    variable: _ => /\$[A-Za-z_][A-Za-z0-9_]*/,

    // A function of the preprocessor, as in %date().
    builtin: _ => /%[a-z_][a-z0-9_]*/,

    comment: _ => /'[^\n]*/,

    block_comment: _ => /\/'([^']|'+[^'\/])*'+\//,

    // A character that no other token reads.
    other: _ => token(prec(-1, /[^\s]/)),

    _newline: _ => /\n/,
  },
});
