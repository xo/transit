package main

import (
	"io"
	"os"
	"syscall"
)

// enableVirtualTerminalProcessing is ENABLE_VIRTUAL_TERMINAL_PROCESSING, the
// mode of a console of Windows that reads the escapes of a terminal.
const enableVirtualTerminalProcessing = 0x0004

// setConsoleMode is SetConsoleMode of kernel32.dll. The package syscall has
// GetConsoleMode, but not SetConsoleMode.
var setConsoleMode = syscall.NewLazyDLL("kernel32.dll").NewProc("SetConsoleMode")

// enableEscapes turns on the escapes of a terminal in the console of w, so
// that a console of Windows draws the colors in place of the escapes. It
// does nothing when w is not a console.
func enableEscapes(w io.Writer) {
	f, ok := w.(*os.File)
	if !ok {
		return
	}
	h := syscall.Handle(f.Fd())
	var mode uint32
	if syscall.GetConsoleMode(h, &mode) != nil {
		return
	}
	_, _, _ = setConsoleMode.Call(uintptr(h), uintptr(mode|enableVirtualTerminalProcessing))
}
