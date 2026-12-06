import { describe, expect, it, vi } from 'vitest';
import { cloudflareTurnstile, handleContact, maxBodyBytes, type ContactDeps, type Mailer } from './contactHandler';

const origin = 'https://gaia.example';
const fields = { name: 'Ali', email: 'ali@example.com', phone: '', message: 'Hello', lang: 'en', elapsed: '5000', 'cf-turnstile-response': 'tok' };

function post(body: Record<string, string> | string, headers: Record<string, string> = {}) {
  return new Request(`${origin}/api/contact`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/x-www-form-urlencoded', ...headers },
    body: typeof body === 'string' ? body : new URLSearchParams(body).toString(),
  });
}

function deps(over: Partial<ContactDeps> = {}): ContactDeps & { mailer: ReturnType<typeof vi.fn> } {
  const mailer = vi.fn<Mailer>(async () => ({ status: 200 }));
  return {
    allowedOrigin: origin,
    recipient: 'hotel@example.com',
    mailer,
    verifyTurnstile: async () => 'ok',
    now: () => new Date('2026-12-06T10:00:00Z'),
    mailTimeoutMs: 50,
    ...over,
  } as ContactDeps & { mailer: ReturnType<typeof vi.fn> };
}

const body = async (r: Response) => (await r.json()) as Record<string, unknown>;

describe('handleContact', () => {
  it('sends a valid message to the configured recipient with the visitor only in Reply-To', async () => {
    const d = deps();
    const res = await handleContact(post(fields), d);
    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({ ok: true });
    const mail = d.mailer.mock.calls[0]?.[0];
    expect(mail).toMatchObject({ to: 'hotel@example.com', replyTo: 'ali@example.com' });
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });
  it('405 with Allow for other methods', async () => {
    const res = await handleContact(new Request(`${origin}/api/contact`), deps());
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('POST');
  });
  it('403 when Origin is missing or foreign', async () => {
    const noOrigin = new Request(`${origin}/api/contact`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields).toString(),
    });
    expect((await handleContact(noOrigin, deps())).status).toBe(403);
    expect((await handleContact(post(fields, { origin: 'https://evil.example' }), deps())).status).toBe(403);
  });
  it('415 for anything but urlencoded', async () => {
    expect((await handleContact(post(fields, { 'content-type': 'application/json' }), deps())).status).toBe(415);
  });
  it('413 for a body over the cap, whether or not Content-Length says so', async () => {
    const big = new URLSearchParams({ ...fields, message: 'x'.repeat(maxBodyBytes) }).toString();
    expect((await handleContact(post(big), deps())).status).toBe(413);
    expect((await handleContact(post(big, { 'content-length': '10' }), deps())).status).toBe(413);
  });
  it('silently drops honeypot, fast or missing-elapsed submissions without sending', async () => {
    for (const extra of [{ website: 'http://spam' }, { elapsed: '500' }, { elapsed: 'abc' }]) {
      const d = deps();
      const res = await handleContact(post({ ...fields, ...extra }), d);
      expect(res.status).toBe(200);
      expect(d.mailer).not.toHaveBeenCalled();
    }
    const d = deps();
    const { elapsed: _e, ...noElapsed } = fields;
    expect((await handleContact(post(noElapsed), d)).status).toBe(200);
    expect(d.mailer).not.toHaveBeenCalled();
  });
  it('422 with field errors, and validates before spending the Turnstile token', async () => {
    const verify = vi.fn(async () => 'ok' as const);
    const res = await handleContact(post({ ...fields, email: 'bad' }), deps({ verifyTurnstile: verify }));
    expect(res.status).toBe(422);
    expect(await body(res)).toEqual({ ok: false, error: 'fields', errors: { email: 'invalidEmail' } });
    expect(verify).not.toHaveBeenCalled();
  });
  it('400 verify when Turnstile rejects; 503 send when it is unreachable or unconfigured', async () => {
    expect((await handleContact(post(fields), deps({ verifyTurnstile: async () => 'rejected' }))).status).toBe(400);
    expect(await body(await handleContact(post(fields), deps({ verifyTurnstile: async () => 'unavailable' })))).toEqual({ ok: false, error: 'send' });
    const d = deps({ verifyTurnstile: null });
    expect((await handleContact(post(fields), d)).status).toBe(503);
    expect(d.mailer).not.toHaveBeenCalled();
  });
  it('passes the visitor IP from CF-Connecting-IP to Turnstile', async () => {
    const verify = vi.fn(async () => 'ok' as const);
    await handleContact(post(fields, { 'cf-connecting-ip': '203.0.113.7' }), deps({ verifyTurnstile: verify }));
    expect(verify).toHaveBeenCalledWith('tok', '203.0.113.7');
  });
  it('fails closed with 503 when no mailer or no recipient is configured', async () => {
    expect((await handleContact(post(fields), deps({ mailer: null }))).status).toBe(503);
    expect((await handleContact(post(fields), deps({ recipient: null }))).status).toBe(503);
  });
  it('retries once on 5xx, network error or timeout, never on 4xx', async () => {
    const flaky = vi.fn<Mailer>().mockResolvedValueOnce({ status: 502 }).mockResolvedValueOnce({ status: 202 });
    expect((await handleContact(post(fields), deps({ mailer: flaky }))).status).toBe(200);
    expect(flaky).toHaveBeenCalledTimes(2);

    const down = vi.fn<Mailer>().mockRejectedValue(new Error('network'));
    expect((await handleContact(post(fields), deps({ mailer: down }))).status).toBe(503);
    expect(down).toHaveBeenCalledTimes(2);

    const slow = vi.fn<Mailer>((_m, signal) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('timeout')))));
    expect((await handleContact(post(fields), deps({ mailer: slow }))).status).toBe(503);
    expect(slow).toHaveBeenCalledTimes(2);

    const refused = vi.fn<Mailer>().mockResolvedValue({ status: 401 });
    expect((await handleContact(post(fields), deps({ mailer: refused }))).status).toBe(503);
    expect(refused).toHaveBeenCalledTimes(1);
  });
  it('accepts a 5000-character message in a non-Latin script (the body cap is not the field cap)', async () => {
    const d = deps();
    const res = await handleContact(post({ ...fields, message: '日'.repeat(5000) }), d);
    expect(res.status).toBe(200);
    expect(d.mailer).toHaveBeenCalledTimes(1);
  });
  it('503 send, not 400 verify, when no token was sent at all', async () => {
    const verify = vi.fn(async () => 'rejected' as const);
    const { 'cf-turnstile-response': _t, ...noToken } = fields;
    expect(await body(await handleContact(post(noToken), deps({ verifyTurnstile: verify })))).toEqual({ ok: false, error: 'send' });
    expect(verify).not.toHaveBeenCalled();
  });
  it('answers 503 JSON, with headers and nothing echoed, if anything throws', async () => {
    const res = await handleContact(post(fields), deps({ verifyTurnstile: async () => { throw new Error('secret detail'); } }));
    expect(res.status).toBe(503);
    expect(await res.text()).toBe('{"ok":false,"error":"send"}');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
  });
  it('times out a mailer that ignores its abort signal', async () => {
    const deaf = vi.fn<Mailer>(() => new Promise(() => {}));
    expect((await handleContact(post(fields), deps({ mailer: deaf }))).status).toBe(503);
    expect(deaf).toHaveBeenCalledTimes(2);
  });
  it('uses the page language from the form, English if unknown', async () => {
    const d = deps();
    await handleContact(post({ ...fields, lang: 'xx' }), d);
    expect(d.mailer.mock.calls[0]?.[0].text).toContain('Page language: EN');
  });
});

describe('cloudflareTurnstile', () => {
  const ok = (json: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(json), { status })) as unknown as typeof fetch;
  it('accepts success for the expected hostname and sends secret, token and IP', async () => {
    const f = ok({ success: true, hostname: 'gaia.example' });
    expect(await cloudflareTurnstile('s3cret', 'gaia.example', f)('tok', '203.0.113.7')).toBe('ok');
    const sent = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as RequestInit;
    expect(String(sent.body)).toBe('secret=s3cret&response=tok&remoteip=203.0.113.7');
  });
  it('rejects failure, a wrong hostname, or an empty token', async () => {
    expect(await cloudflareTurnstile('s', null, ok({ success: false }))('tok', null)).toBe('rejected');
    expect(await cloudflareTurnstile('s', 'gaia.example', ok({ success: true, hostname: 'evil.example' }))('tok', null)).toBe('rejected');
    expect(await cloudflareTurnstile('s', null, ok({ success: true }))('', null)).toBe('rejected');
  });
  it('is unavailable on an HTTP error, a network error or a timeout', async () => {
    expect(await cloudflareTurnstile('s', null, ok({}, 500))('tok', null)).toBe('unavailable');
    const broken = vi.fn(async () => { throw new Error('down'); }) as unknown as typeof fetch;
    expect(await cloudflareTurnstile('s', null, broken)('tok', null)).toBe('unavailable');
    const hang = vi.fn((_u: unknown, init: RequestInit) => new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(new Error('t'))))) as unknown as typeof fetch;
    expect(await cloudflareTurnstile('s', null, hang, 20)('tok', null)).toBe('unavailable');
  });
});
