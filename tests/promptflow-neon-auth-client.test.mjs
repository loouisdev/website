import test from "node:test";
import assert from "node:assert/strict";
import { getNeonAccessToken } from "../promptflow/neon-auth-client.mjs";

const jwt = "eyJhbGciOiJFZERTQSJ9.eyJzdWIiOiJ1c2VyIn0.c2lnbmF0dXJl";

test("uses Neon Auth token() response", async () => {
  const token = await getNeonAccessToken({ token: async () => ({ data: { token: jwt } }) });
  assert.equal(token, jwt);
});

test("accepts a raw JWT string from token()", async () => {
  const token = await getNeonAccessToken({ token: async () => jwt });
  assert.equal(token, jwt);
});

test("falls back to getJWTToken() when token() is unavailable", async () => {
  const token = await getNeonAccessToken({ getJWTToken: async () => jwt });
  assert.equal(token, jwt);
});

test("uses the documented session.access_token fallback", async () => {
  const token = await getNeonAccessToken({
    getSession: async () => ({ data: { session: { access_token: jwt, token: "opaque-session-cookie" } } })
  });
  assert.equal(token, jwt);
});

test("never mistakes an opaque session token for a JWT", async () => {
  const token = await getNeonAccessToken({
    getSession: async () => ({ data: { session: { token: "opaque-session-cookie" } } })
  });
  assert.equal(token, null);
});

test("prefers token() over a cached session access token", async () => {
  const token = await getNeonAccessToken({
    token: async () => ({ data: { token: jwt } }),
    getSession: async () => ({ data: { session: { access_token: "a.b.c" } } })
  });
  assert.equal(token, jwt);
});

test("returns null for an unauthenticated session", async () => {
  const token = await getNeonAccessToken({
    token: async () => ({ error: { status: 401, message: "Unauthorized" } })
  });
  assert.equal(token, null);
});

test("throws on service failures rather than silently treating them as logout", async () => {
  await assert.rejects(
    getNeonAccessToken({ token: async () => ({ error: { status: 503, message: "Auth unavailable" } }) }),
    /Auth unavailable/
  );
});
