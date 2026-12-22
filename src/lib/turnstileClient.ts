/**
 * Cloudflare Turnstile in the browser, loaded only when the visitor first touches one of the
 * form's fields, so merely viewing the contact page sends nothing to Cloudflare
 * (docs/decisions/2026-12-06-turnstile-on-interaction.md).
 */
type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
};
declare global {
  interface Window { turnstile?: TurnstileApi }
}

export const turnstileScriptUrl = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** How long a waiting submit gives Turnstile before the visitor is shown the phone instead. */
export const turnstileWaitMs = 20000;

export function setUpTurnstile(form: HTMLFormElement, siteKey: string, lang: string) {
  const container = form.querySelector<HTMLElement>('[data-turnstile]');
  let widgetId: string | null = null;
  let token = '';
  let script: HTMLScriptElement | null = null;
  let pending: { ok: () => void; fail: () => void; timer: number } | null = null;

  const settle = (outcome: 'ok' | 'fail') => {
    if (!pending) return;
    const p = pending;
    pending = null;
    window.clearTimeout(p.timer);
    if (outcome === 'ok') p.ok();
    else p.fail();
  };

  const render = () => {
    if (!container || !window.turnstile) return settle('fail');
    if (widgetId !== null) return;
    widgetId = window.turnstile.render(container, {
      sitekey: siteKey,
      language: lang,
      callback: (t: string) => {
        token = t;
        settle('ok');
      },
      'expired-callback': () => { token = ''; },
      'error-callback': () => {
        token = '';
        settle('fail');
      },
    });
  };

  const load = () => {
    if (script || !siteKey) return;
    script = document.createElement('script');
    script.src = turnstileScriptUrl;
    script.async = true;
    script.addEventListener('load', render);
    // Blocked or offline: forget the script so a later submit can try again.
    script.addEventListener('error', () => {
      script?.remove();
      script = null;
      settle('fail');
    });
    document.head.append(script);
  };
  // Bound to the fields, not the form: focusing the privacy link inside the form must not load it.
  for (const el of form.querySelectorAll<HTMLElement>('input:not([type=hidden]), textarea, select')) {
    el.addEventListener('focusin', load, { once: true });
    el.addEventListener('pointerdown', load, { once: true });
  }

  return {
    /** No site key means a misconfigured build: the caller shows the phone fallback. */
    configured: siteKey !== '',
    ready: () => token !== '',
    /** Calls `ok` once a token exists, or `fail` on error or after turnstileWaitMs. */
    whenReady: (ok: () => void, fail: () => void) => {
      if (pending) window.clearTimeout(pending.timer);
      pending = { ok, fail, timer: window.setTimeout(() => settle('fail'), turnstileWaitMs) };
      load();
      if (script && window.turnstile) render();
    },
    reset: () => {
      token = '';
      if (widgetId !== null) window.turnstile?.reset(widgetId);
    },
  };
}
