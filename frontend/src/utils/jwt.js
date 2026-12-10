/**
 * Decode JWT payload safely in the browser without external libraries.
 * Note: Signature verification is always enforced by the Spring Boot backend.
 */
export function decodeJwt(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// Checks whether a JWT is malformed or past its exp claim (in seconds).
export function isTokenExpired(token) {
  const claims = decodeJwt(token);
  if (!claims || !claims.exp) {
    return true;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  return claims.exp <= nowSeconds;
}
