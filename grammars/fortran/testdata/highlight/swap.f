C     SWAP TWO NUMBERS
! <- comment
      SUBROUTINE SWAP(A, B)
!                ^ function
!                     ^ variable.parameter
      REAL A, B, T
!     ^ type.builtin
      T = A
      A = B
     &  + 0.0
!    ^ punctuation.special
      B = T
      IF (A .GT. B) GO TO 10
!           ^ operator
!                         ^ label
   10 CONTINUE
!     ^ keyword.repeat
      END
