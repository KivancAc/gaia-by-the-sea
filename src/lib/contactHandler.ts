/**
 * Server side of the contact form (CLAUDE.md, Contact form). Server-only: never import it
 * from a component script. Everything environment-specific comes in through `deps`, so the
 * whole flow is unit-tested; src/pages/api/contact.ts only wires the real dependencies.
 *
 * Order matters: cheap checks first, and Turnstile only after validation, because a
 * Turnstile token is single-use and a validation error would otherwise burn it.
 */
import {
  buildMessage,
  contactFields,
  elapsedField,
  hasErrors,
  honeypotField,
  minFillMs,
  validateContact,
  type ContactResult,
} from './contact';
import { securityHeaders } from './securityHeaders';
import { isLang } from '../i18n';

/** Room for a 5000-character message in any script: urlencoded, one character can take 9 bytes. */
export const maxBodyBytes = 64 * 1024;
export const turnstileTokenField = 'cf-turnstile-response';

export type OutgoingMail = { to: string; subject: string; text: string; replyTo: string };
/** Sends one mail. Resolves on success; rejects (or returns a 5xx status) on failure. */
export type Mailer = (mail: OutgoingMail, signal: AbortSignal) => Promise<{ status: number }>;
/** Returns 'ok', 'rejected' (token invalid) or 'unavailable' (could not ask Cloudflare). */
export type TurnstileVerifier = (token: string, ip: string | null) => Promise<'ok' | 'rejected' | 'unavailable'>;

export type ContactDeps = {
  /** The only origin allowed to post (the site's canonical origin when known). */
  allowedOrigin: string;
  /** null = no recipient configured: the form fails closed with the phone fallback. */
  recipient: string | null;
  /** null = no e-mail provider configured yet (docs/spec.md: provider is Open). */
  mailer: Mailer | null;
  /** null = no Turnstile secret: fails closed. */
  verifyTurnstile: TurnstileVerifier | null;
  now: () => Date;
  mailTimeoutMs?: number;
};

function json(status: number, body: ContactResult, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...securityHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extra,
    },
  });
}

export function methodNotAllowed(): Response {
  return json(405, { ok: false, error: 'invalid' }, { Allow: 'POST' });
}

/** Reads at most `limit` bytes; returns null if the body is larger, whatever Content-Length says. */
async function readCapped(request: Request, limit: number): Promise<string | null> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** Rejects when `signal` aborts, so a mailer that ignores its signal still cannot hang the request. */
function untilAborted(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('timeout')), { once: true }));
}

/**
 * One attempt plus one retry, only on network error, timeout or 5xx (never 4xx, including 429).
 * When a provider is wired, give it an idempotency key so a retry after a slow success
 * cannot deliver twice.
 */
async function sendWithRetry(mailer: Mailer, mail: OutgoingMail, timeoutMs: number): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const signal = AbortSignal.timeout(timeoutMs);
      const { status } = await Promise.race([mailer(mail, signal), untilAborted(signal)]);
      if (status >= 200 && status < 300) return true;
      if (status < 500) return false; // a 4xx will not get better by retrying
    } catch {
      // network error or timeout: retry once
    }
  }
  return false;
}

export async function handleContact(request: Request, deps: ContactDeps): Promise<Response> {
  try {
    return await handle(request, deps);
  } catch {
    // Never echo or log the error: it may carry the body or a provider's reply.
    return json(503, { ok: false, error: 'send' });
  }
}

async function handle(request: Request, deps: ContactDeps): Promise<Response> {
  if (request.method !== 'POST') return methodNotAllowed();

  // Astro's own origin check lets requests without Origin through; this one does not.
  if (request.headers.get('origin') !== deps.allowedOrigin) return json(403, { ok: false, error: 'invalid' });

  const type = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/x-www-form-urlencoded') return json(415, { ok: false, error: 'invalid' });

  const body = await readCapped(request, maxBodyBytes);
  if (body === null) return json(413, { ok: false, error: 'invalid' });
  const form = new URLSearchParams(body);

  // Bots: answer like a success so they learn nothing, and send nothing.
  const elapsed = Number(form.get(elapsedField));
  if (form.get(honeypotField) || !Number.isFinite(elapsed) || elapsed < minFillMs) return json(200, { ok: true });

  const input: Record<string, string> = {};
  for (const f of contactFields) input[f] = form.get(f) ?? '';
  const { values, errors } = validateContact(input);
  if (hasErrors(errors)) return json(422, { ok: false, error: 'fields', errors });

  // No verifier, or no token at all (the widget never ran): the visitor gets the phone fallback,
  // not an endless "try again". A token Cloudflare rejects is a 400 'verify'.
  const token = form.get(turnstileTokenField) ?? '';
  if (!deps.verifyTurnstile || !token) return json(503, { ok: false, error: 'send' });
  const verdict = await deps.verifyTurnstile(token, request.headers.get('cf-connecting-ip'));
  if (verdict === 'rejected') return json(400, { ok: false, error: 'verify' });
  if (verdict !== 'ok') return json(503, { ok: false, error: 'send' });

  if (!deps.mailer || !deps.recipient) return json(503, { ok: false, error: 'send' });
  const lang = form.get('lang');
  const msg = buildMessage(values, isLang(lang) ? lang : 'en', deps.now());
  const sent = await sendWithRetry(deps.mailer, { to: deps.recipient, ...msg }, deps.mailTimeoutMs ?? 8000);
  // Nothing is logged (no body, no provider reply; Workers logging is off). Form failures are
  // therefore not monitored: docs/status.md lists this as an open decision for the owner.
  return sent ? json(200, { ok: true }) : json(503, { ok: false, error: 'send' });
}

/**
 * Real Turnstile check (https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
 * `expectedHostname` is checked when the site's host is known.
 */
export function cloudflareTurnstile(
  secret: string,
  expectedHostname: string | null,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): TurnstileVerifier {
  return async (token, ip) => {
    if (!token || token.length > 2048) return 'rejected';
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    try {
      const res = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) return 'unavailable';
      const data = (await res.json()) as { success?: unknown; hostname?: unknown };
      if (data.success !== true) return 'rejected';
      if (expectedHostname && data.hostname !== expectedHostname) return 'rejected';
      return 'ok';
    } catch {
      return 'unavailable';
    }
  };
}
