{extends file="layout.tpl"}
{* <- punctuation.special *}
{* ^ keyword.import *}
{*       ^ attribute *}
{*           ^ operator *}
{*             ^ string *}
{block name=content}
{* ^ keyword *}
{foreach $users as $user}
{* ^ keyword.repeat *}
{*       ^ variable *}
{*              ^ keyword *}
  <li>{$user.name|escape:"html"} {$user@index + 1}</li>
{*     ^ variable *}
{*           ^ variable.member *}
{*                ^ function *}
{*                      ^ punctuation.delimiter *}
{*                                              ^ number *}
{/foreach}
{* <- punctuation.special *}
{*  ^ keyword.repeat *}
{if $x eq null && !$y->ok("a\n$b")}{else}{/if}
{* <- punctuation.special *}
{*     ^ keyword.operator *}
{*        ^ constant.builtin *}
{*             ^ operator *}
{*                     ^ function.method.call *}
{*                          ^ string.escape *}
{*                            ^ variable *}
{*                                  ^ keyword.conditional *}
{if $a is true}{count($list)}{Shop::VERSION}{/if}
{*      ^ keyword.operator *}
{*         ^ boolean *}
{*               ^ function.call *}
{*                                   ^ variable.member *}
{$smarty.now} {#title#} {[1, 2]}
{*  ^ variable.builtin *}
{*               ^ constant *}
{*                       ^ punctuation.bracket *}
{html_options options=$list}
{* ^ function *}
{literal}var x = {a: 1};{/literal}
{* <- keyword *}
{* a comment *}
{* <- comment *}
