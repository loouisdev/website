'use strict';

const { createPublicKey, verify } = require('node:crypto');

const AUTH_BASE_URL = (process.env.NEON_AUTH_BASE_URL || 'https://ep-green-mode-zagy4kke.neonauth.c-2.eu-west-2.aws.neon.tech/neondb/auth').replace(/\/+$/, '');
const AUTH_ISSUER = new URL(AUTH_BASE_URL).origin;
const AUTH_JWKS_URL = process.env.NEON_AUTH_JWKS_URL || AUTH_BASE_URL + '/.well-known/jwks.json';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let jwksCache = { keys: [], expiresAt: 0 };

async function getJwks(forceRefresh = false) {
  if (!forceRefresh && jwksCache.keys.length && jwksCache.expiresAt > Date.now()) {
    return jwksCache.keys;
  }

  let response;
  try {
    response = await fetch(AUTH_JWKS_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
  } catch (_) {
    const error = new Error('Le service de vérification Neon Auth est momentanément inaccessible.');
    error.status = 503;
    throw error;
  }

  if (!response.ok) {
    const error = new Error('Le service de vérification Neon Auth est momentanément inaccessible.');
    error.status = 503;
    throw error;
  }

  const data = await response.json();
  if (!Array.isArray(data.keys) || !data.keys.length) {
    const error = new Error('Aucune clé de vérification Neon Auth disponible.');
    error.status = 503;
    throw error;
  }

  jwksCache = { keys: data.keys, expiresAt: Date.now() + 600000 };
  return jwksCache.keys;
}

function verifyNeonToken(token, keys, now = Math.floor(Date.now() / 1000)) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('JWT invalide');

  const decode = value => Buffer.from(value, 'base64url');
  const header = JSON.parse(decode(parts[0]).toString('utf8'));
  const payload = JSON.parse(decode(parts[1]).toString('utf8'));

  if (header.alg !== 'EdDSA' || typeof header.kid !== 'string') {
    throw new Error('Algorithme ou identifiant de clé invalide');
  }

  const jwk = keys.find(key => key.kid === header.kid && key.kty === 'OKP' && key.crv === 'Ed25519');
  if (!jwk) {
    const error = new Error('Clé JWT inconnue');
    error.code = 'UNKNOWN_JWT_KID';
    throw error;
  }

  const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
  const validSignature = verify(
    null,
    Buffer.from(parts[0] + '.' + parts[1]),
    publicKey,
    decode(parts[2])
  );

  if (!validSignature) throw new Error('Signature JWT invalide');
  if (payload.iss !== AUTH_ISSUER) throw new Error('Émetteur JWT invalide');
  if (!Number.isFinite(payload.exp) || payload.exp <= now) throw new Error('JWT expiré');
  if (payload.nbf !== undefined && (!Number.isFinite(payload.nbf) || payload.nbf > now)) {
    throw new Error('JWT pas encore valide');
  }
  if (!UUID.test(String(payload.sub || ''))) throw new Error('Identifiant utilisateur JWT invalide');

  // Neon Managed Auth tokens are verified by issuer, signature and expiry.
  // Do not require an "aud" claim: Neon-issued user tokens do not guarantee one.
  return { id: payload.sub, claims: payload };
}

async function getUser(req) {
  const header = String(req.headers.authorization || '');
  if (!header) return null;

  const match = header.match(/^Bearer\s+([A-Za-z0-9._-]{30,8192})$/i);
  if (!match) {
    const error = new Error('Session invalide ou expirée. Reconnecte-toi.');
    error.status = 401;
    throw error;
  }

  try {
    let keys = await getJwks();
    try {
      return verifyNeonToken(match[1], keys);
    } catch (error) {
      if (error.code !== 'UNKNOWN_JWT_KID') throw error;
      keys = await getJwks(true);
      return verifyNeonToken(match[1], keys);
    }
  } catch (error) {
    if (error.status) throw error;
    const invalid = new Error('Session invalide ou expirée. Reconnecte-toi.');
    invalid.status = 401;
    throw invalid;
  }
}

module.exports = { getUser, verifyNeonToken, AUTH_ISSUER, AUTH_JWKS_URL, UUID };
