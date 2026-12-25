options nodate;
/* <- keyword */
%let year = 2024;
/* <- keyword.directive */
/*   ^ variable */
/*        ^ operator */
/*          ^ number */
/*              ^ punctuation.delimiter */
* A comment that isn't code;
/* <- comment */

data sales;
/* <- keyword */
/*   ^ type */
  set raw end=eof;
  /* <- keyword */
  /*  ^ type */
  /*      ^ variable */
  format sold date9.;
  /*          ^ string.special */
  /*               ^ string.special */
  if first.id and amount > 0 then output;
  /* <- keyword.conditional */
  /* ^ variable.builtin */
  /*          ^ keyword.operator */
  /*                              ^ keyword */
  else delete;
  /* <- keyword.conditional */
  /*   ^ keyword */
  do i = 1 to 3; end;
  /* <- keyword.repeat */
  x = trim(name) || 'a' || "&year";
  /*  ^ function.call */
  /*                 ^ string */
  /*                         ^ constant.macro */
  d = '01jan2024'd + "x"d + 'my name'n;
  /*  ^ string.special */
  /*                    ^ string.special */
  /*                        ^ variable */
  call symputx('n', _n_);
  /*   ^ function.builtin */
  /*                ^ variable.builtin */
  label = "a";
  /* <- variable */
  y = a.b;
  /*  ^ module */
  /*    ^ type */
  if eof then stop;
  /*          ^ keyword.return */
  input x $10.;
  /*      ^ string.special */
  datalines;
  /* <- keyword */
1 a
2 b
;
/* <- punctuation.delimiter */
run;

data work.a (keep=x); run;
/*           ^ property */

data _null_; run;
/*   ^ variable.builtin */

proc means data=sales(obs=10) n;
/*   ^ function.builtin */
/*         ^ property */
/*              ^ type */
/*                    ^ property */
/*                          ^ punctuation.bracket */
  vline year / group=x;
  /* <- keyword */
  /*    ^ variable */
run;

proc sql outobs=5;
/*   ^ function.builtin */
/*       ^ property */
  select * from a;
quit;

%macro report(ds, n=10);
/* <- keyword.directive */
/*     ^ function.macro */
/*            ^ variable.parameter */
/*                ^ variable.parameter */
  %put %upcase(&ds);
  /*   ^ function.builtin */
%mend report;
/*    ^ function.macro */
%report(sales, n=5)
/* <- function.macro */
/*             ^ property */
