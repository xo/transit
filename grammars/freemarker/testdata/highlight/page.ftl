<#import "a.ftl" as a>
<#-- <- punctuation.special -->
  <#-- <- keyword.import -->
<#--     ^ string -->
<#--             ^ keyword -->
<#--                ^ variable -->
<#--                 ^ punctuation.special -->
<#macro menu items title="x">
  <#-- <- keyword.function -->
<#--    ^ function -->
<#--         ^ variable -->
<#--               ^ attribute -->
<#--                    ^ operator -->
<#if x?? && (y gt 1.5)>a<#else>b</#if>
  <#-- <- keyword.conditional -->
<#--  ^ operator -->
<#--        ^ punctuation.bracket -->
<#--           ^ keyword.operator -->
<#--              ^ number -->
<#--                      ^ keyword.conditional -->
<#--                            ^ punctuation.special -->
<#list xs as x>${x.name?upper_case}</#list>
  <#-- <- keyword.repeat -->
<#--           ^ punctuation.special -->
<#--              ^ punctuation.delimiter -->
<#--               ^ variable.member -->
<#--                   ^ punctuation.delimiter -->
<#--                    ^ function.builtin -->
<#--                              ^ punctuation.special -->
<@menu items=[1, true] ; x>${f(x)}</@menu>
<#-- <- punctuation.special -->
  <#-- <- function.call -->
<#--   ^ attribute -->
<#--         ^ punctuation.bracket -->
<#--             ^ boolean -->
<#--                   ^ punctuation.delimiter -->
<#--                         ^ function.call -->
<#--                              ^ punctuation.special -->
<p>${.now?string("a\n${b}")} ${a.b()} ${r"\d"}</p>
<#-- ^ variable.builtin -->
<#--      ^ function.builtin -->
<#--             ^ string -->
<#--               ^ string.escape -->
<#--                 ^ punctuation.special -->
<#--                   ^ variable -->
<#--                             ^ function.method.call -->
<#--                                    ^ string -->
<#assign m = {"a": 1}>
  <#-- <- keyword -->
<#--         ^ punctuation.bracket -->
<#--             ^ punctuation.delimiter -->
<#function f a><#return a></#function>
  <#-- <- keyword.function -->
<#--       ^ function -->
<#--             ^ keyword.return -->
<#attempt>[=x]</#attempt><#noparse>${x}</#noparse>
  <#-- <- keyword.exception -->
<#--      ^ punctuation.special -->
<#--         ^ punctuation.special -->
<#--                     ^ keyword -->
</#macro>
<#-- a comment -->
<#-- <- comment -->
