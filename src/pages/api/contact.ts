import type { APIRoute } from 'astro';
import { CONTACT_TO, TURNSTILE_SECRET_KEY } from 'astro:env/server';
import { hotel } from '../../data/hotel';
import { cloudflareTurnstile, handleContact, methodNotAllowed, type Mailer, type TurnstileVerifier } from '../../lib/contactHandler';

// The only server endpoint (CLAUDE.md, Contact form). All logic is in lib/contactHandler.ts.
export const prerender = false;

function verifier(hostname: string): TurnstileVerifier | null {
  if (TURNSTILE_SECRET_KEY) return cloudflareTurnstile(TURNSTILE_SECRET_KEY, hostname);
  // Local dev and e2e only (dead code in a production build): no secret, no call to Cloudflare.
  if (import.meta.env.DEV) return async () => 'ok';
  return null; // production without a secret fails closed
}

/**
 * No e-mail provider is chosen yet (docs/spec.md feature 4), so production cannot send and the
 * visitor gets the phone fallback. When a provider is wired here, the requirements are in
 * docs/status.md (Task 1.3). It stays switched off until the privacy notice is approved
 * (hotel.privacyNoticeDate), because the form must not collect personal data without one
 * (docs/spec.md, Sensitive data).
 */
const productionMailer: Mailer | null = null;

function mailer(): Mailer | null {
  // In dev the message is discarded unread, so the form can be tried end to end.
  if (import.meta.env.DEV) return async () => ({ status: 200 });
  return hotel.privacyNoticeDate ? productionMailer : null;
}

export const POST: APIRoute = ({ request, site, url }) => {
  const base = site ?? url;
  return handleContact(request, {
    allowedOrigin: base.origin,
    recipient: CONTACT_TO || (import.meta.env.DEV ? 'dev@localhost' : null),
    mailer: mailer(),
    verifyTurnstile: verifier(base.hostname),
    now: () => new Date(),
  });
};

export const ALL: APIRoute = () => methodNotAllowed();
