const JWT_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function readJwt(value) {
  if (typeof value === "string") return JWT_PATTERN.test(value) ? value : null;
  if (!value || typeof value !== "object") return null;

  const candidates = [
    value.token,
    value.access_token,
    value.accessToken,
    value.data?.token,
    value.data?.access_token,
    value.data?.accessToken,
    value.data?.data?.token,
    value.data?.data?.access_token
  ];
  return candidates.find(item => typeof item === "string" && JWT_PATTERN.test(item)) || null;
}

function authError(result) {
  const error = result?.error || result?.data?.error || null;
  if (!error) return null;
  const status = Number(error.status || error.statusCode || error.code);
  if (status === 401 || status === 403 || error.code === "UNAUTHORIZED") return null;
  const failure = new Error(error.message || "Neon Auth n’a pas pu fournir un jeton.");
  failure.status = Number.isFinite(status) ? status : 0;
  return failure;
}

/**
 * Return a signed Neon Auth JWT, never the opaque Better Auth session token.
 * Neon documents authClient.token() for client-side requests to protected APIs.
 */
export async function getNeonAccessToken(client) {
  if (!client) return null;
  let lastError = null;

  if (typeof client.token === "function") {
    try {
      const result = await client.token();
      const error = authError(result);
      if (error) lastError = error;
      else if (result?.error || result?.data?.error) return null;
      const token = readJwt(result?.data ?? result);
      if (token) return token;
    } catch (error) {
      lastError = error;
      if (Number(error?.status) === 401 || Number(error?.status) === 403) return null;
    }
  }

  if (typeof client.getJWTToken === "function") {
    try {
      const token = readJwt(await client.getJWTToken());
      if (token) return token;
    } catch (error) {
      lastError = error;
      if (Number(error?.status) === 401 || Number(error?.status) === 403) return null;
    }
  }

  if (typeof client.getSession === "function") {
    try {
      const result = await client.getSession();
      const error = authError(result);
      if (error) lastError = error;
      else if (result?.error || result?.data?.error) return null;

      const data = result?.data ?? result;
      const session = data?.session ?? data?.data?.session ?? null;
      const token = readJwt(session?.access_token || session?.accessToken || data?.access_token);
      if (token) return token;
    } catch (error) {
      lastError = error;
      if (Number(error?.status) === 401 || Number(error?.status) === 403) return null;
    }
  }

  if (lastError) throw lastError;
  return null;
}
