/**
 * Contact form rules (docs/spec.md feature 4), shared by the browser script and the server.
 * Pure: no I/O, no secrets. The server-only part is lib/contactHandler.ts.
 */

/** The endpoint (trailing slash: the site uses trailingSlash 'always'). */
export const contactEndpoint = '/api/contact/';

export const contactFields = ['name', 'email', 'phone', 'message'] as const;
export type ContactField = (typeof contactFields)[number];
export type ContactValues = Record<ContactField, string>;

export const contactLimits: Record<ContactField, number> = {
  name: 100,
  email: 254,
  phone: 30,
  message: 5000,
};

/** Name of the hidden field bots fill in; people never see it. */
export const honeypotField = 'website';
/** Name of the field carrying how long the form was open, in ms. */
export const elapsedField = 'elapsed';
/** Submissions faster than this are treated as bots and silently dropped. */
export const minFillMs = 3000;

export type ContactError = 'required' | 'tooLong' | 'invalidEmail' | 'invalidPhone';
export type ContactErrors = Partial<Record<ContactField, ContactError>>;

/** The endpoint's JSON answer, shared by server and browser. */
export type ContactResult =
  | { ok: true }
  | { ok: false; error: 'verify' | 'send' | 'invalid' }
  | { ok: false; error: 'fields'; errors: ContactErrors };

// Control characters, line/paragraph separators, zero-width and bidi-override characters:
// none belongs in a name, phone or message the hotel reads.
const INVISIBLE = '\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u2064\\u2066-\\u2069\\ufeff';
const CONTROL = new RegExp(`[\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029${INVISIBLE}]`, 'g');
const CONTROL_KEEP_LINES = new RegExp(`[\\u0000-\\u0008\\u000b-\\u001f\\u007f-\\u009f\\u2028\\u2029${INVISIBLE}]`, 'g');
// A conservative ASCII allowlist: the e-mail is the only visitor value in a mail header (Reply-To),
// so nothing header-significant (" < > ( ) , ; : \\) or invisible can pass. Internationalised
// addresses are not accepted; the visitor can still call.
const EMAIL =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;
const PHONE = /^[0-9+()\-./ ]*$/;

/** Single-line fields: every control character becomes a space, runs of spaces collapse. */
function singleLine(value: string): string {
  return value.replace(CONTROL, ' ').replace(/ {2,}/g, ' ').trim();
}

/** Message: CRLF / CR become \n, other control characters (tab aside) are removed. */
function multiLine(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(CONTROL_KEEP_LINES, '')
    .trim();
}

export function validateContact(input: Partial<Record<string, unknown>>): {
  values: ContactValues;
  errors: ContactErrors;
} {
  const raw = (key: ContactField) => {
    const value = input[key];
    return typeof value === 'string' ? value : '';
  };
  const values: ContactValues = {
    name: singleLine(raw('name')),
    // The e-mail is the only visitor value that reaches a mail header (Reply-To):
    // it is trimmed but never cleaned up; anything outside the allowlist is rejected.
    email: raw('email').trim(),
    phone: singleLine(raw('phone')),
    message: multiLine(raw('message')),
  };
  const errors: ContactErrors = {};
  for (const field of contactFields) {
    if (values[field].length > contactLimits[field]) errors[field] = 'tooLong';
  }
  if (!values.name) errors.name = 'required';
  if (!values.message) errors.message = 'required';
  if (!values.email) errors.email = 'required';
  else if (!errors.email && !EMAIL.test(values.email)) errors.email = 'invalidEmail';
  if (values.phone && !errors.phone && !PHONE.test(values.phone)) errors.phone = 'invalidPhone';
  return { values, errors };
}

export function hasErrors(errors: ContactErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * The e-mail the hotel receives. Plain text only. The subject is fixed apart from a
 * reference made from the time (UTC, YYYYMMDDhhmmss), so mail apps don't thread every enquiry together;
 * no visitor input reaches any header except the validated e-mail as Reply-To.
 */
export function buildMessage(values: ContactValues, lang: 'tr' | 'en', now: Date): {
  subject: string;
  text: string;
  replyTo: string;
} {
  const ref = now.toISOString().replace(/\D/g, '').slice(0, 14);
  const text = [
    `Name: ${values.name}`,
    `E-mail: ${values.email}`,
    `Phone: ${values.phone || '—'}`,
    `Page language: ${lang.toUpperCase()}`,
    '',
    values.message,
  ].join('\n');
  return { subject: `Website message ${ref}`, text, replyTo: values.email };
}
