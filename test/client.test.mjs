import assert from "node:assert/strict";
import test from "node:test";
import { TruecallerClient, normalizePhone } from "../dist/esm/index.js";

test("normalizes local and international numbers", () => {
  assert.equal(normalizePhone("0712 345 678", "KE").e164, "+254712345678");
  assert.equal(normalizePhone("+91 99123 45678").countryCode, "IN");
  assert.throws(() => normalizePhone("123", "KE"));
});

test("search uses auth, cache and typed result", async () => {
  let calls = 0;
  const fetchMock = async (url, init) => {
    calls++;
    assert.match(String(url), /search5-noneu/);
    assert.equal(init.headers.authorization, "Bearer test-id");
    return new Response(JSON.stringify({ data: [{ name: "Test User", phones: [{ e164Format: "+254712345678" }] }] }), { status: 200 });
  };
  const client = new TruecallerClient({ installationId: "test-id", fetch: fetchMock });
  const first = await client.search("0712345678", "KE");
  const second = await client.search("0712345678", "KE");
  assert.equal(first.getName(), "Test User");
  assert.equal(second.getName(), "Test User");
  assert.equal(calls, 1);
});

test("bulk search chunks and dedupes", async () => {
  const fetchMock = async () => new Response(JSON.stringify({ data: [{ name: "A" }] }), { status: 200 });
  const client = new TruecallerClient({ installationId: "x", fetch: fetchMock, cacheTtlMs: 0 });
  const result = await client.bulkSearch(["0712345678", "+254712345678"], "KE", 0);
  assert.equal(result.data.length, 1);
});

test("login and OTP flow with mocks", async () => {
  const fetchMock = async (url) => String(url).includes("sendOnboardingOtp")
    ? new Response(JSON.stringify({ requestId: "req-1" }), { status: 200 })
    : new Response(JSON.stringify({ installationId: "abc123" }), { status: 200 });
  const client = new TruecallerClient({ fetch: fetchMock });
  const start = await client.login("+254712345678");
  const result = await client.verifyOtp("+254712345678", start, "123456");
  assert.equal(result.installationId, "abc123");
});
