package decode

import (
	"testing"
	"unicode/utf8"
)

func TestDecodeUTF8Cases(t *testing.T) {
	tests := []struct {
		in   string
		n    uint32
		want int32
	}{
		{"a", 1, 'a'},
		{"\x00", 1, 0},
		{"éx", 2, 0xe9},
		{"€", 3, 0x20ac},
		{"\U0001d11e", 4, 0x1d11e},
		{"\U0010ffff", 4, 0x10ffff},
		// a trail byte, an overlong form and a byte that is never valid
		{"\x80", 1, Error},
		{"\xc0\x80", 1, Error},
		{"\xc1\xbf", 1, Error},
		{"\xff", 1, Error},
		// a surrogate
		{"\xed\xa0\x80", 1, Error},
		// past U+10FFFF
		{"\xf4\x90\x80\x80", 1, Error},
		{"\xf5\x80\x80\x80", 1, Error},
		// ICU consumes the maximal subpart of a sequence that ends early
		{"\xe2\x82", 2, Error},
		{"\xe2\x82x", 2, Error},
		{"\xf0\x9d\x84", 3, Error},
		{"\xf0\x9dx", 2, Error},
		{"\xc3", 1, Error},
		{"\xc3x", 1, Error},
		{"", 0, Error},
	}
	for _, test := range tests {
		n, got := UTF8([]byte(test.in))
		if n != test.n || got != test.want {
			t.Errorf("UTF8(%q) = %d, %d, want %d, %d", test.in, n, got, test.n, test.want)
		}
	}
}

// maximalSubpart decodes the first character of s by the table of
// well-formed UTF-8 in section 3.9 of the Unicode standard. For a sequence
// that is not well formed, it returns the length of its maximal subpart and
// Error, as ICU does.
func maximalSubpart(s []byte) (uint32, int32) {
	lead := s[0]
	if lead < 0x80 {
		return 1, int32(lead)
	}
	var n int
	lo, hi := byte(0x80), byte(0xbf)
	switch {
	case 0xc2 <= lead && lead <= 0xdf:
		n = 2
	case lead == 0xe0:
		n, lo = 3, 0xa0
	case 0xe1 <= lead && lead <= 0xec, lead == 0xee, lead == 0xef:
		n = 3
	case lead == 0xed:
		n, hi = 3, 0x9f
	case lead == 0xf0:
		n, lo = 4, 0x90
	case 0xf1 <= lead && lead <= 0xf3:
		n = 4
	case lead == 0xf4:
		n, hi = 4, 0x8f
	default:
		return 1, Error
	}
	for i := 1; i < n; i++ {
		if i >= len(s) || s[i] < lo || s[i] > hi {
			return uint32(i), Error
		}
		lo, hi = 0x80, 0xbf
	}
	r, _ := utf8.DecodeRune(s[:n])
	return uint32(n), r
}

func TestDecodeUTF8IsTheMaximalSubpart(t *testing.T) {
	check := func(s []byte) {
		n, got := UTF8(s)
		wantN, want := maximalSubpart(s)
		if n != wantN || got != want {
			t.Fatalf("UTF8(% x) = %d, %d, want %d, %d", s, n, got, wantN, want)
		}
	}
	buf := make([]byte, 4)
	for a := range 256 {
		buf[0] = byte(a)
		check(buf[:1])
		for b := range 256 {
			buf[1] = byte(b)
			check(buf[:2])
			for c := range 256 {
				buf[2] = byte(c)
				check(buf[:3])
			}
		}
	}
	// every lead byte of four bytes, with every second and third byte, and
	// the edges of the ranges for the last byte
	for a := 0xf0; a <= 0xf4; a++ {
		buf[0] = byte(a)
		for b := range 256 {
			buf[1] = byte(b)
			for c := range 256 {
				buf[2] = byte(c)
				for _, d := range []byte{0x00, 0x7f, 0x80, 0xbf, 0xc0, 0xff} {
					buf[3] = d
					check(buf)
				}
			}
		}
	}
}

func TestDecodeUTF8OfEveryCodePoint(t *testing.T) {
	buf := make([]byte, 8)
	for r := rune(0); r <= utf8.MaxRune; r++ {
		if 0xd800 <= r && r <= 0xdfff {
			continue
		}
		n := utf8.EncodeRune(buf, r)
		buf[n] = 'x'
		gotN, got := UTF8(buf[:n+1])
		if gotN != uint32(n) || got != r {
			t.Fatalf("decodeUTF8 of U+%04X = %d, %d, want %d, %d", r, gotN, got, n, r)
		}
	}
}

func TestDecodeUTF16(t *testing.T) {
	tests := []struct {
		le   string
		n    uint32
		want int32
	}{
		{"a\x00", 2, 'a'},
		{"a\x00b\x00", 2, 'a'},
		{"\xac\x20", 2, 0x20ac},
		// a surrogate pair
		{"\x34\xd8\x1e\xdd", 4, 0x1d11e},
		// a lead surrogate with no trail is a code point of its own
		{"\x34\xd8", 2, 0xd834},
		{"\x34\xd8a\x00", 2, 0xd834},
		{"\x34\xd8\x1e", 2, 0xd834},
		// a trail surrogate alone
		{"\x1e\xdd", 2, 0xdd1e},
		// fewer than two bytes
		{"a", 1, Error},
		{"", 0, Error},
	}
	for _, test := range tests {
		n, got := UTF16LE([]byte(test.le))
		if n != test.n || got != test.want {
			t.Errorf("UTF16LE(%q) = %d, %d, want %d, %d", test.le, n, got, test.n, test.want)
		}
		be := []byte(test.le)
		for i := 0; i+1 < len(be); i += 2 {
			be[i], be[i+1] = be[i+1], be[i]
		}
		n, got = UTF16BE(be)
		if n != test.n || got != test.want {
			t.Errorf("UTF16BE(%q) = %d, %d, want %d, %d", be, n, got, test.n, test.want)
		}
	}
}
