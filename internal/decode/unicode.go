// Package decode holds the decoders of the runtime: UTF-8 with the ICU
// macro U8_NEXT, and UTF-16 with U16_NEXT, in each byte order. The root
// package uses them in its lexer and in its query parser. The test module
// compares them with the C macros (D12). The package is internal, so that
// the test module can call the decoders and the root module exports no new
// API.
//
// This file ports lib/src/unicode.h and the parts of lib/src/unicode/utf8.h
// and lib/src/unicode/utf16.h that U8_NEXT and U16_NEXT use.
package decode

import "encoding/binary"

// Error is TS_DECODE_ERROR, the code point that a decoder returns for a
// sequence that is not valid.
const Error int32 = -1

// lead3T1Bits is U8_LEAD3_T1_BITS of ICU: for each lead byte of a 3-byte
// sequence, a bit for each valid top three bits of the first trail byte.
var lead3T1Bits = [16]byte{
	0x20, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30,
	0x30, 0x30, 0x30, 0x30, 0x30, 0x10, 0x30, 0x30,
}

// lead4T1Bits is U8_LEAD4_T1_BITS of ICU: for each top four bits of the
// first trail byte of a 4-byte sequence, a bit for each valid lead byte.
var lead4T1Bits = [16]byte{
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x1E, 0x0F, 0x0F, 0x0F, 0x00, 0x00, 0x00, 0x00,
}

// UTF8 decodes the first character of s. It returns the number of bytes
// that it read and the code point, or Error for a sequence that is not
// valid. It returns what the ICU macro U8_NEXT returns, and not what
// unicode/utf8 returns, as docs/UPSTREAM.md says.
//
// UTF8 is ts_decode_utf8, with U8_NEXT of ICU. U8_NEXT reads the first
// byte before it looks at the length, so C reads past an empty string. Go
// returns Error for it.
func UTF8(s []byte) (uint32, int32) {
	length := uint32(len(s))
	if length == 0 {
		return 0, Error
	}
	i := uint32(0)
	c := int32(s[i])
	i++
	if c&0x80 == 0 {
		return i, c
	}
	var t byte
	// valid is true when the bytes before the last trail byte are valid.
	valid := false
	if i != length {
		if c >= 0xe0 {
			// fetch/validate/assemble all but last trail byte
			ok := false
			if c < 0xf0 {
				// U+0800..U+FFFF except surrogates
				c &= 0xf
				t = s[i]
				if lead3T1Bits[c]&(1<<(t>>5)) != 0 {
					t &= 0x3f
					ok = true
				}
			} else {
				// U+10000..U+10FFFF
				c -= 0xf0
				if c <= 4 {
					t = s[i]
					if lead4T1Bits[t>>4]&(1<<c) != 0 {
						c = c<<6 | int32(t&0x3f)
						i++
						if i != length {
							t = s[i] - 0x80
							ok = t <= 0x3f
						}
					}
				}
			}
			// valid second-to-last trail byte
			if ok {
				c = c<<6 | int32(t)
				i++
				valid = i != length
			}
		} else if c >= 0xc2 {
			// U+0080..U+07FF
			c &= 0x1f
			valid = true
		}
	}
	// last trail byte
	if valid {
		t = s[i] - 0x80
		if t <= 0x3f {
			c = c<<6 | int32(t)
			i++
			return i, c
		}
	}
	// ill-formed
	return i, Error
}

// u16SurrogateOffset is U16_SURROGATE_OFFSET of ICU.
const u16SurrogateOffset = (0xd800 << 10) + 0xdc00 - 0x10000

// utf16 decodes the first character of s, with the byte order of
// unit. It returns what U16_NEXT of ICU returns: a surrogate that has no
// pair is a code point of its own, and not an error.
//
// utf16 is U16_NEXT_LE and U16_NEXT_BE.
func utf16(s []byte, unit func([]byte) uint16) (uint32, int32) {
	length := uint32(len(s))
	if length < 2 {
		return length, Error
	}
	i := uint32(0)
	// length is in bytes; U16_NEXT indexes into uint16_t*, so its length
	// parameter must be in code units (length / 2), not bytes.
	units := length / 2
	// U16_IS_LEAD and U16_IS_TRAIL mask a code unit with 0xfffffc00, and a
	// code unit has 16 bits, so the Go form masks it with 0xfc00.
	lead := unit(s[2*i:])
	c := int32(lead)
	i++
	if lead&0xfc00 == 0xd800 {
		if i != units {
			if c2 := unit(s[2*i:]); c2&0xfc00 == 0xdc00 {
				i++
				c = (c << 10) + int32(c2) - u16SurrogateOffset
			}
		}
	}
	return i * 2, c
}

// UTF16LE decodes the first character of s, in UTF-16 with the low byte
// first, as utf16 does.
//
// UTF16LE is ts_decode_utf16_le, with U16_NEXT_LE.
func UTF16LE(s []byte) (uint32, int32) {
	return utf16(s, binary.LittleEndian.Uint16)
}

// UTF16BE decodes the first character of s, in UTF-16 with the high byte
// first, as utf16 does.
//
// UTF16BE is ts_decode_utf16_be, with U16_NEXT_BE.
func UTF16BE(s []byte) (uint32, int32) {
	return utf16(s, binary.BigEndian.Uint16)
}
