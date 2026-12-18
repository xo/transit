package cgrammar

/*
#include <stdint.h>
#include <stdlib.h>
#include "bridge.h"

typedef void (*decode_all_fn)(int encoding, const uint8_t *in, uint32_t length, uint32_t count, int32_t *code_points, uint32_t *sizes);

static void call_decode_all(void *fn, int encoding, const uint8_t *in, uint32_t length, uint32_t count, int32_t *code_points, uint32_t *sizes) {
  ((decode_all_fn)fn)(encoding, in, length, count, code_points, sizes);
}
*/
import "C"

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"unsafe"
)

// Encoding is an encoding of the C decoders of lib/src/unicode.h.
type Encoding int

// The encodings of the C decoders, in the order of the switch of
// decodeSource.
const (
	EncodingUTF8 Encoding = iota
	EncodingUTF16LE
	EncodingUTF16BE
)

// decodeSource is the C source of the library of the decoders. The decoders
// of lib/src/unicode.h are static inline functions, so the library of the C
// runtime does not export them. decode_all decodes count sequences of length
// bytes each, which follow one another in the array in, with the decoder of
// encoding. It copies each sequence to a buffer of its own first, because
// the UTF-16 decoders read the sequence as an array of uint16_t, which must
// be aligned.
const decodeSource = `#include <string.h>
#include "unicode.h"

void decode_all(int encoding, const uint8_t *in, uint32_t length, uint32_t count, int32_t *code_points, uint32_t *sizes) {
  uint16_t buf[4];
  for (uint32_t k = 0; k < count; k++) {
    memcpy(buf, in + (size_t)k * length, length);
    const uint8_t *s = (const uint8_t *)buf;
    int32_t c = 0;
    uint32_t n = 0;
    switch (encoding) {
      case 0: n = ts_decode_utf8(s, length, &c); break;
      case 1: n = ts_decode_utf16_le(s, length, &c); break;
      case 2: n = ts_decode_utf16_be(s, length, &c); break;
    }
    code_points[k] = c;
    sizes[k] = n;
  }
}
`

// BuildDecoders builds the shared library of the C decoders of
// lib/src/unicode.h of the checkout of upstream in the root of the
// repository, in the cache, and returns its path. A library of the same
// sources in the cache is used again.
func BuildDecoders(ctx context.Context, root, cache string) (string, error) {
	src := filepath.Join(root, "tree-sitter", "lib", "src")
	if _, err := os.Stat(filepath.Join(src, "unicode.h")); err != nil {
		return "", fmt.Errorf("finding the checkout of upstream: %w", ErrMissing)
	}
	files := []string{filepath.Join(src, "unicode.h"), filepath.Join(src, "portable", "endian.h")}
	for _, name := range []string{"ptypes.h", "umachine.h", "urename.h", "utf.h", "utf8.h", "utf16.h"} {
		files = append(files, filepath.Join(src, "unicode", name))
	}
	key, err := hashFiles(files...)
	if err != nil {
		return "", err
	}
	dir := filepath.Join(cache, testBuild.folder, "decode-"+key)
	out := filepath.Join(dir, "decode.so")
	defer lockBuild(out)()
	if _, err := os.Stat(out); err == nil {
		return out, nil
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", fmt.Errorf("making the folder of the decoders: %w", err)
	}
	if err := os.WriteFile(filepath.Join(dir, "decode.c"), []byte(decodeSource), 0o644); err != nil {
		return "", fmt.Errorf("writing the source of the decoders: %w", err)
	}
	tmp := out + ".tmp"
	args := sharedArgs(testBuild)
	args = append(args, "-I", src, "decode.c", "-o", tmp)
	if err := cc(ctx, dir, args...); err != nil {
		return "", err
	}
	if err := os.Rename(tmp, out); err != nil {
		return "", fmt.Errorf("renaming the library of the decoders: %w", err)
	}
	return out, nil
}

// Decoders are the C decoders of a library that BuildDecoders built.
type Decoders struct {
	fn unsafe.Pointer
}

// LoadDecoders opens the library of the C decoders.
func LoadDecoders(path string) (*Decoders, error) {
	lib, err := dlopen(path)
	if err != nil {
		return nil, err
	}
	name := C.CString("decode_all")
	defer C.free(unsafe.Pointer(name))
	fn := C.bridge_dlsym(lib, name)
	if fn == nil {
		return nil, fmt.Errorf("finding decode_all in %s: %s", path, C.GoString(C.bridge_dlerror()))
	}
	return &Decoders{fn: fn}, nil
}

// DecodeBuffer holds the memory of a call of Decode. It is C memory, because
// the C decoders read the sequences and write the results there. One
// goroutine at a time uses a buffer.
type DecodeBuffer struct {
	// In holds the sequences, one after the other.
	In []byte
	// CodePoints and Sizes hold the result of each sequence.
	CodePoints []int32
	Sizes      []uint32

	in    *C.uint8_t
	cps   *C.int32_t
	sizes *C.uint32_t
}

// NewDecodeBuffer returns a buffer for count sequences of length bytes.
// Free frees it.
func NewDecodeBuffer(count, length int) *DecodeBuffer {
	b := &DecodeBuffer{
		in:    (*C.uint8_t)(C.calloc(C.size_t(max(count*length, 1)), 1)),
		cps:   (*C.int32_t)(C.calloc(C.size_t(count), 4)),
		sizes: (*C.uint32_t)(C.calloc(C.size_t(count), 4)),
	}
	b.In = unsafe.Slice((*byte)(unsafe.Pointer(b.in)), count*length)
	b.CodePoints = unsafe.Slice((*int32)(unsafe.Pointer(b.cps)), count)
	b.Sizes = unsafe.Slice((*uint32)(unsafe.Pointer(b.sizes)), count)
	return b
}

// Free frees the memory of the buffer.
func (b *DecodeBuffer) Free() {
	C.free(unsafe.Pointer(b.in))
	C.free(unsafe.Pointer(b.cps))
	C.free(unsafe.Pointer(b.sizes))
	*b = DecodeBuffer{}
}

// Decode decodes each sequence of length bytes of b.In with the C decoder
// of enc, and writes the code points and the sizes to b. A sequence must
// have from 1 to 8 bytes. ts_decode_utf8 reads the first byte of an empty
// sequence, so Decode does not take one.
func (d *Decoders) Decode(enc Encoding, b *DecodeBuffer, length int) {
	if length < 1 || length > 8 {
		panic(fmt.Sprintf("cgrammar: a sequence of %d bytes", length))
	}
	count := len(b.CodePoints)
	C.call_decode_all(d.fn, C.int(enc), b.in, C.uint32_t(length), C.uint32_t(count), b.cps, b.sizes)
}
