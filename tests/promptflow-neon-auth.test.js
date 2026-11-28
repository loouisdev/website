'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign } = require('node:crypto');
const { verifyNeonToken, AUTH_ISSUER } = require('../lib/neon-auth');

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'promptflow-test-key' };
const userId = 'ab12cd34-ef56-4789-8123-456789abcdef';
const now = 1800000000;

function base64url(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function makeToken(payload = {}, key = privateKey) {
  const header = base64url({ alg: 'EdDSA', kid: 'promptflow-test-key', typ: 'JWT' });
  const body = base64url({
    sub: userId,
    iss: AUTH_ISSUER,
    exp: now + 900,
    ...payload
  });
  const unsigned = header + '.' + body;
  return unsigned + '.' + sign(null, Buffer.from(unsigned), key).toString('base64url');
}

test('accepts a valid Neon JWT without an aud claim', () => {
  assert.equal(verifyNeonToken(makeToken(), [publicJwk], now).id, userId);
});

test('rejects a token from another issuer', () => {
  assert.throws(() => verifyNeonToken(makeToken({ iss: 'https://attacker.example' }), [publicJwk], now));
});

test('rejects expired tokens', () => {
  assert.throws(() => verifyNeonToken(makeToken({ exp: now }), [publicJwk], now));
});

test('rejects tokens that are not valid yet', () => {
  assert.throws(() => verifyNeonToken(makeToken({ nbf: now + 1 }), [publicJwk], now));
});

test('rejects non-UUID subjects', () => {
  assert.throws(() => verifyNeonToken(makeToken({ sub: 'not-a-user-id' }), [publicJwk], now));
});

test('rejects invalid signatures', () => {
  const other = generateKeyPairSync('ed25519');
  assert.throws(() => verifyNeonToken(makeToken({}, other.privateKey), [publicJwk], now));
});

test('rejects unknown signing keys', () => {
  assert.throws(
    () => verifyNeonToken(makeToken(), [{ ...publicJwk, kid: 'different-key' }], now),
    error => error.code === 'UNKNOWN_JWT_KID'
  );
});
