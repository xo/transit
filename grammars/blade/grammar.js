/**
 * @file A small grammar of the Blade templates of Laravel
 * @license MIT
 */

// xo writes this grammar from the documentation of Blade, for the code
// blocks of Markdown (D145). It copies no grammar of another project.
//
// The grammar is small and lenient, because it serves a highlighter. A
// template is a list of text, directives such as @if ($a), echoes in {{ }}
// and {!! !!}, comments in {{-- --}} and blocks of PHP. The grammar does not
// match a directive, such as @if, with its end, such as @endif. The
// injection query gives the text to the grammar htmllite as one document.
//
// The grammar has no extras, so the text keeps its white space, and the
// grammar htmllite sees the space between two attributes.
//
// An @ after a letter, a digit or _ is text, as in me@example.com. A
// directive of Blade is a keyword of the grammar. Another name after @ is a
// directive only when a ( comes right after it, as in @datetime($date).
// Else it is text, as @media in a <style> or @click in a tag.
//
// The arguments of a directive and the content of an echo are PHP. The
// injection query gives them to the grammar phplite.
//
// The grammar needs no external scanner. The text of @php and of @verbatim
// is one token, which ends at the end directive.

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The directives that can have arguments.
const DIRECTIVES = [
  // Conditions.
  '@if', '@elseif', '@unless', '@isset', '@empty', '@auth', '@elseauth',
  '@guest', '@elseguest', '@can', '@cannot', '@canany', '@elsecan',
  '@elsecannot', '@elsecanany', '@env', '@hasSection', '@sectionMissing',
  '@session', '@switch', '@case',
  // Loops.
  '@for', '@foreach', '@forelse', '@while', '@continue', '@break',
  // Imports.
  '@extends', '@extendsFirst', '@include', '@includeIf', '@includeWhen',
  '@includeUnless', '@includeFirst', '@includeIsolated', '@each', '@use',
  // The rest.
  '@section', '@yield', '@stack', '@push', '@pushOnce', '@pushIf',
  '@prepend', '@prependOnce', '@once', '@component', '@componentFirst',
  '@slot', '@props', '@aware', '@inject', '@method', '@error', '@class',
  '@style', '@checked', '@selected', '@disabled', '@readonly', '@required',
  '@json', '@js', '@lang', '@choice', '@vite', '@livewire', '@fragment',
  '@dump', '@dd', '@unset', '@context',
];

// The directives that have no arguments.
const PLAIN_DIRECTIVES = [
  '@else', '@endif', '@endunless', '@endisset', '@endempty', '@endauth',
  '@endguest', '@endcan', '@endcannot', '@endcanany', '@production',
  '@endproduction', '@endenv', '@endsession', '@endswitch', '@default',
  '@endfor', '@endforeach', '@endforelse', '@endwhile',
  '@endsection', '@show', '@stop', '@append', '@overwrite', '@parent',
  '@endpush', '@endPushOnce', '@endPushIf', '@endprepend',
  '@endPrependOnce', '@endonce', '@endcomponent', '@endcomponentFirst',
  '@endslot', '@enderror', '@endlang', '@endfragment', '@endcontext',
  '@csrf', '@viteReactRefresh', '@livewireStyles', '@livewireScripts',
];

/**
 * Returns a token for the text that does not hold the directive @name.
 *
 * @param {string} name
 */
function rawText(name) {
  // The part after @: each letter of name in turn, or a character that
  // differs from it.
  let tail = '';
  for (let i = name.length - 1; i >= 0; i--) {
    const other = `[^${name[i]}@]`;
    tail = i === name.length - 1 ? other : `(${other}|${name[i]}${tail})`;
  }
  return token(new RegExp(`([^@]|@+${tail})+`));
}

module.exports = grammar({
  name: 'blade',

  extras: _ => [],

  word: $ => $._name,

  rules: {
    template: $ => repeat(choice(
      $.text,
      alias($._special_text, $.text),
      alias($._name, $.text),
      $.comment,
      $.echo,
      $.raw_echo,
      $.directive,
      $.php_block,
      $.verbatim_block,
      $.php_tag,
    )),

    // The text between the tags. An @ after a letter, a digit or _ does not
    // start a directive.
    text: _ => token(repeat1(choice(
      /[^{@<]/,
      /[A-Za-z0-9_]@/,
      /\{[^{!@<]/,
      /<[^?{@<]/,
    ))),

    // A character that starts no tag, a directive that a second @ escapes,
    // as in @@if, and an echo that an @ escapes, as in @{{ name }}.
    _special_text: _ => token(choice(
      '@', '{', '<', '<?',
      /@@[A-Za-z0-9_]*/,
      /@\{\{([^}]|\}[^}])*\}\}/,
      /@\{!!([^!]|![^!]|!!+[^!}])*!!+\}/,
    )),

    comment: _ => token(/\{\{--([^-]|-[^-]|--+([^-}]|\}[^}]))*--+\}\}/),

    // An echo, such as {{ $name }}. It ends at the first }}.
    echo: $ => seq(
      '{{',
      optional(alias(/([^}]|\}[^}])+/, $.php_code)),
      '}}',
    ),

    // An echo that does not escape its value, such as {!! $html !!}.
    raw_echo: $ => seq(
      '{!!',
      optional(alias(/([^!]|![^!]|!!+[^!}])+/, $.php_code)),
      '!!}',
    ),

    directive: $ => choice(
      seq(
        alias($._directive, $.directive_name),
        optional(seq(alias($._open_spaced, '('), $._arguments)),
      ),
      alias($._plain_directive, $.directive_name),
      seq(
        alias($._name, $.directive_name),
        alias($._open, '('),
        $._arguments,
      ),
    ),

    _directive: _ => choice(...DIRECTIVES),

    _plain_directive: _ => choice(...PLAIN_DIRECTIVES),

    // The ( wins over the text, because it has a higher precedence. Spaces
    // can come before the ( of a directive of Blade.
    _open: _ => token(prec(1, '(')),

    _open_spaced: _ => token(prec(1, /[ \t]*\(/)),

    _arguments: $ => seq(optional(alias($._balanced, $.php_code)), ')'),

    // The text of the arguments. Each ( in it has its ), but a string can
    // hold a ( or a ) on its own.
    _balanced: $ => repeat1(choice(
      /[^()'"]+/,
      /'([^'\\]|\\[\s\S])*'/,
      /"([^"\\]|\\[\s\S])*"/,
      /['"]/,
      seq('(', optional($._balanced), ')'),
    )),

    // A block @php ... @endphp, or the short form @php($a = 1).
    php_block: $ => seq(
      alias('@php', $.directive_name),
      choice(
        seq(alias($._open_spaced, '('), $._arguments),
        seq(
          optional(alias($._php_text, $.php_code)),
          alias('@endphp', $.directive_name),
        ),
      ),
    ),

    _php_text: _ => rawText('endphp'),

    // A block @verbatim, which holds text that Blade does not read.
    verbatim_block: $ => seq(
      alias('@verbatim', $.directive_name),
      optional(alias($._verbatim_text, $.text)),
      alias('@endverbatim', $.directive_name),
    ),

    _verbatim_text: _ => rawText('endverbatim'),

    // A block of PHP, such as <?php echo 1; ?> or <?= $a ?>.
    php_tag: _ => token(/<\?([pP][hH][pP]|=)([^?]|\?+[^?>])*\?+>/),

    _name: _ => /@[A-Za-z_][A-Za-z0-9_]*/,
  },
});
