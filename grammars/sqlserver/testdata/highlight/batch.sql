SELECT 1
-- <- keyword.statement
GO 2
-- <- keyword.directive
-- ^ number
select 2
-- <- keyword.statement
--     ^ number
go
-- <- keyword.directive
select 3;
-- <- keyword.statement
--     ^ number
