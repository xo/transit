package cgrammar

import (
	"context"
	"errors"
	"fmt"
	"runtime"
	"sync"
	"sync/atomic"
	"testing"

	"github.com/xo/transit/internal/decode"
)

// goDecoders are the Go decoders of the runtime, by the encodings of the C
// decoders.
var goDecoders = []struct {
	enc  Encoding
	name string
	fn   func([]byte) (uint32, int32)
}{
	{EncodingUTF8, "UTF8", decode.UTF8},
	{EncodingUTF16LE, "UTF16LE", decode.UTF16LE},
	{EncodingUTF16BE, "UTF16BE", decode.UTF16BE},
}

// TestDecodersMatchC decodes every sequence of one to four bytes with the
// Go decoders of the runtime and with the C decoders of lib/src/unicode.h,
// U8_NEXT and U16_NEXT of ICU, and compares the code points and the sizes,
// as docs/UPSTREAM.md says. The empty sequence is left out, because
// ts_decode_utf8 reads the first byte of it. Go returns the size 0 and
// decode.Error for it, and the tests of internal/decode check that.
func TestDecodersMatchC(t *testing.T) {
	t.Parallel()
	if testing.Short() {
		t.Skip("the test decodes every sequence of up to four bytes, which takes minutes")
	}
	root, err := Root()
	if err != nil {
		t.Fatal(err)
	}
	cache, err := CacheDir()
	if err != nil {
		t.Fatal(err)
	}
	so, err := BuildDecoders(context.Background(), root, cache)
	if errors.Is(err, ErrMissing) {
		t.Skipf("skipping: %v", err)
	}
	if err != nil {
		t.Fatal(err)
	}
	d, err := LoadDecoders(so)
	if err != nil {
		t.Fatal(err)
	}
	for length := 1; length <= 4; length++ {
		t.Run(fmt.Sprintf("%d bytes", length), func(t *testing.T) {
			t.Parallel()
			compareDecoders(t, d, length)
		})
	}
}

// compareDecoders compares the decoders on every sequence of length bytes.
// It splits the sequences into blocks, which share the bytes before the
// last two, and the workers decode the blocks at the same time.
func compareDecoders(t *testing.T, d *Decoders, length int) {
	t.Helper()
	suffix := min(length, 2)
	count := 1 << (8 * suffix)
	blocks := 1 << (8 * (length - suffix))
	var next atomic.Int64
	var failures atomic.Int64
	var wg sync.WaitGroup
	for range min(runtime.GOMAXPROCS(0), blocks) {
		wg.Go(func() {
			b := NewDecodeBuffer(count, length)
			defer b.Free()
			for {
				block := int(next.Add(1) - 1)
				if block >= blocks || failures.Load() >= 10 {
					return
				}
				for k := range count {
					seq := b.In[k*length : (k+1)*length]
					v := block<<(8*suffix) | k
					for i := length - 1; i >= 0; i-- {
						seq[i] = byte(v)
						v >>= 8
					}
				}
				for _, g := range goDecoders {
					d.Decode(g.enc, b, length)
					for k := range count {
						seq := b.In[k*length : (k+1)*length]
						n, c := g.fn(seq)
						if n == b.Sizes[k] && c == b.CodePoints[k] {
							continue
						}
						if failures.Add(1) > 10 {
							return
						}
						t.Errorf("%s(% x) = %d, %d in Go and %d, %d in C", g.name, seq, n, c, b.Sizes[k], b.CodePoints[k])
					}
				}
			}
		})
	}
	wg.Wait()
}
