<%@ page import="java.util.List" %>
<%-- <- punctuation.special --%>
    <%-- <- keyword.directive --%>
<%--     ^ attribute --%>
<%--           ^ operator --%>
<%--            ^ string --%>
<%--                             ^ punctuation.special --%>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
    <%-- <- keyword.import --%>
<%--                  ^ attribute --%>
<%! int count = 0; %>
<%-- <- punctuation.special --%>
<%--               ^ punctuation.special --%>
<p><%= count %><% count++; %></p>
   <%-- <- punctuation.special --%>
<%--           ^ punctuation.special --%>
<p>${user.name} ${fn:trim(param["a\"b"])}</p>
   <%-- <- punctuation.special --%>
<%-- ^ variable --%>
<%--     ^ punctuation.delimiter --%>
<%--      ^ variable.member --%>
<%--          ^ punctuation.special --%>
<%--              ^ module --%>
<%--                ^ punctuation.delimiter --%>
<%--                 ^ function.call --%>
<%--                     ^ punctuation.bracket --%>
<%--                      ^ variable.builtin --%>
<%--                           ^ punctuation.bracket --%>
<%--                            ^ string --%>
<%--                              ^ string.escape --%>
<p>${not empty a.b() ? true : null}</p>
<%-- ^ keyword.operator --%>
<%--     ^ keyword.operator --%>
<%--             ^ function.method.call --%>
<%--                 ^ operator --%>
<%--                   ^ boolean --%>
<%--                        ^ punctuation.delimiter --%>
<%--                          ^ constant.builtin --%>
<p>#{ {"a": 1.5}; x -> x }</p>
   <%-- <- punctuation.special --%>
<%--  ^ punctuation.bracket --%>
<%--   ^ string --%>
<%--        ^ number --%>
<%--           ^ punctuation.bracket --%>
<%--            ^ punctuation.delimiter --%>
<%--                ^ operator --%>
<%-- a comment --%>
<%-- <- comment --%>
