package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"strconv"
	"strings"
	"sync"
)

// Verify the exact bytes sent by Next.js and accept each nonce only once.
type verifier struct {
	secret    []byte
	mu        sync.Mutex
	seen      map[string]int64
	lastSweep int64
}

func (v *verifier) accept(header string, body []byte, now int64) bool {
	parts := strings.Split(header, ".")
	if len(parts) != 3 || len(parts[1]) != 32 || len(v.secret) < 32 {
		return false
	}
	issued, err := strconv.ParseInt(parts[0], 10, 64)
	if err != nil || issued < now-30 || issued > now+5 {
		return false
	}
	sig, err := hex.DecodeString(parts[2])
	if err != nil {
		return false
	}
	mac := hmac.New(sha256.New, v.secret)
	mac.Write([]byte("POST /mcp\n" + parts[0] + "." + parts[1] + "\n"))
	mac.Write(body)
	if !hmac.Equal(sig, mac.Sum(nil)) {
		return false
	}
	v.mu.Lock()
	defer v.mu.Unlock()
	if v.seen == nil {
		v.seen = map[string]int64{}
	}
	if v.lastSweep != now {
		for k, expiry := range v.seen {
			if expiry < now {
				delete(v.seen, k)
			}
		}
		v.lastSweep = now
	}
	if _, used := v.seen[parts[1]]; used {
		return false
	}
	v.seen[parts[1]] = issued + 30
	return true
}
