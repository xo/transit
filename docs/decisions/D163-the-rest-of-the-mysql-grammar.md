# D163. The rest of the MySQL grammar

Status: Decided, amends D123.

The maintainer asked on 2026-12-19 to finish the backlog item of the MySQL
grammar. Each form costs fewer than 30 large states, so the grammar takes
every one. On 2026-12-19, the grammar went from 3,110 parse states, 106 of
them large, and a `parser.go` of 407,375 bytes, to 3,391 parse states, 107
of them large, and 428,585 bytes.

1. `SOUNDS` and `MEMBER` are one token, `_operator_word`, that comes only
   after an expression. So `a AND b SOUNDS LIKE c` reads as
   `a AND (b SOUNDS LIKE c)`, as MySQL reads it. The rule of `MEMBER` keeps
   an item `identifier` at precedence -1, so that each state after an
   expression keeps the same columns and merges. Without it, the grammar has
   4,766 parse states. The grammar takes each word in the place of the
   other, as in `a MEMBER LIKE b`. A name `sounds` or `member` right after an
   expression is an error, as in MySQL.
2. The 11 interval units that MySQL reserves, such as `DAY_HOUR`, are one
   token, `_reserved_unit`, in the reserved sets `global` and
   `function_name`. `YEAR` moves into the token of the units that MySQL does
   not reserve, which saves 27 large states. `YEAR` as a type still parses.
3. The value of `INTERVAL` is any expression. It costs 166 parse states and
   no large state.
4. The text of `AGAINST` is any expression. The grammar takes more than
   MySQL here, because MySQL takes no `AND`, `OR`, `NOT` or comparison.
5. A character set before a literal is the token `introducer`, an
   underscore and one of the 42 character sets of MySQL 8.4. The node
   `introduced_literal` holds the fields `charset` and `value`. White space
   can come between them. `_latin1 'x'` was a column with an alias, and it
   is an introduced literal now.
6. A system variable whose first part is `DEFAULT`, as in
   `SET GLOBAL default.key_buffer_size = 1`, is a `column_reference`. MySQL
   takes only `DEFAULT` there.
