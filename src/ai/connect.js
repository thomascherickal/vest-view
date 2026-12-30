/**
 * "Connect with OpenRouter": OpenRouter's documented OAuth flow with PKCE (openrouter.ai/docs/use-cases/oauth-pkce).
 * The sign-in page comes back to this app's own page with ?code=. The code is useless without the secret kept in
 * sessionStorage, and the two are swapped for a key. Your OpenRouter password is never seen here.
 */
import { exchangeCode } from './openrouter.js';

export const SIGN_IN = 'https://openrouter.ai/auth';
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function challenge(verifier, crypto = globalThis.crypto) {
  return b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
}

/** The sign-in address; the secret is kept for the return trip. */
export async function signInAddress(win, slug, crypto = globalThis.crypto) {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  win.sessionStorage.setItem(`${slug}:ai-verifier`, verifier);
  const back = `${win.location.origin}${win.location.pathname}`;
  const query = new URLSearchParams({ callback_url: back, code_challenge: await challenge(verifier, crypto), code_challenge_method: 'S256' });
  return `${SIGN_IN}?${query}`;
}

/**
 * On the way back: the key, or null when this visit is not a return from OpenRouter. The code always leaves the
 * address bar, so a reload never tries it twice. Throws when OpenRouter refused.
 */
export async function finishSignIn(win, slug, fetch) {
  const params = new URLSearchParams(win.location.search ?? '');
  const code = params.get('code');
  if (!code) return null;
  const storage = win.sessionStorage;
  const verifier = storage?.getItem(`${slug}:ai-verifier`);
  storage?.removeItem(`${slug}:ai-verifier`);
  win.history?.replaceState?.(null, '', `${win.location.pathname}${win.location.hash || '#/ai-settings'}`);
  if (!verifier) return null;
  return exchangeCode(fetch, code, verifier);
}
