import { test } from "node:test";
import assert from "node:assert/strict";
import { isPublicAddress, parseRemoteUrl } from "./remote-url";

test("blocks private, loopback, metadata, multicast, and mapped addresses", () => {
  for (const address of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.2", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::ffff:127.0.0.1", "fc00::1", "fe80::1", "2001:db8::1", "2002:7f00:1::"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});

test("rejects URL credentials, non-HTTPS protocols, and normalized private IPs", () => {
  for (const url of ["http://example.com", "https://user:pass@example.com", "https://localhost/mcp", "https://127.1/mcp", "https://0x7f000001", "https://[::1]", "https://example.com/#secret"]) {
    assert.throws(() => parseRemoteUrl(url), Error, url);
  }
  assert.equal(parseRemoteUrl("https://example.com/mcp").hostname, "example.com");
});
