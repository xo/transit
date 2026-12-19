module shapes
! <- keyword.type
!      ^ module
  use iso_fortran_env, only: dp => real64
  ! <- keyword.import
  !   ^ module
  !                    ^ keyword.import
  implicit none
  type :: circle
  ! <- keyword.type
  !       ^ type
    real(dp) :: radius = 0.0_dp
    ! <- type.builtin
    !                    ^ number
  end type circle
contains
  pure function area(c) result(a)
  ! <- keyword.modifier
  !    ^ keyword.function
  !             ^ function
  !                  ^ variable.parameter
  !                     ^ keyword
    type(circle), intent(in) :: c
    !    ^ type
    !             ^ keyword.modifier
    !                    ^ keyword.modifier
    real(dp) :: a
    a = 3.14159_dp * c%radius**2 ! the area
    !                  ^ variable.member
    !                            ^ comment
  end function area
  !            ^ function

  subroutine report(shapes)
  ! <- keyword.function
    type(circle), intent(in) :: shapes(:)
    integer :: i
    do i = 1, size(shapes)
    ! <- keyword.repeat
    !         ^ function.builtin
      if (area(shapes(i)) > 1.0 .and. .not. .false.) then
      ! <- keyword.conditional
      !    ^ function.call
      !                         ^ operator
      !                                     ^ boolean
        print '(A, F0.2)', 'area: ', area(shapes(i))
        ! <- keyword
        !     ^ string
      else
        call warn
        ! <- keyword
        !    ^ function.call
      end if
    end do
    return
    ! <- keyword.return
  end subroutine report
end module shapes
