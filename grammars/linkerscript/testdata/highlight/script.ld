/* A script. */
/* <- comment */
#include <asm/x.h>
/* <- keyword.import */
/*       ^ string */
#define SIZE 16
/* <- keyword.directive */
/*      ^ constant */
ENTRY(_start)
/* <- keyword */
/*   ^ punctuation.bracket */
/*    ^ variable */
INCLUDE common.ld
/* <- keyword.import */
OUTPUT_FORMAT("elf32")
/*            ^ string */
MEMORY {
    FLASH (rx) : ORIGIN = 0x0, LENGTH = 4K
    /* <- variable */
    /*     ^ attribute */
    /*         ^ punctuation.delimiter */
    /*           ^ property */
    /*                  ^ operator */
    /*                    ^ number */
    /*                         ^ property */
}
PHDRS { text PT_LOAD; }
/*           ^ constant.builtin */
SECTIONS {
    . = 0x100 + SIZEOF_HEADERS;
    /* <- variable.builtin */
    /*          ^ function.builtin */
    .text : ALIGN(4) {
    /* <- string.special.symbol */
    /*      ^ function.builtin */
        KEEP(*crt0.o(.init.*))
        /* <- keyword.modifier */
        /*   ^ string.special.path */
        /*           ^ string.special.symbol */
        _etext = .;
        /* <- variable */
        /*     ^ operator */
        /*       ^ variable.builtin */
        PROVIDE(end = _x - 1);
        /* <- function.builtin */
        /*      ^ variable */
        /*               ^ operator */
    } > FLASH AT > RAM :text
    /*^ operator */
    /*  ^ constant */
    /*        ^ function.builtin */
    /*             ^ constant */
    /*                  ^ constant */
    /DISCARD/ : { *(.note) }
    /* <- variable.builtin */
}
V1 { global: foo; extern "C" { bar; }; };
/*   ^ keyword.modifier */
/*           ^ variable */
/*                ^ keyword */
