import { describe, expect, it } from 'vitest';
import { buildMessage, contactLimits, validateContact } from './contact';

const good = { name: 'Ayşe Yılmaz', email: 'ayse@example.com', phone: '+90 532 000 00 00', message: 'Merhaba,\nbir sorum var.' };

describe('validateContact', () => {
  it('accepts a complete message; phone is optional', () => {
    expect(validateContact(good).errors).toEqual({});
    expect(validateContact({ ...good, phone: '' }).errors).toEqual({});
  });
  it('requires name, e-mail and message', () => {
    expect(validateContact({}).errors).toEqual({ name: 'required', email: 'required', message: 'required' });
    expect(validateContact({ ...good, name: '   ', message: '\n\n' }).errors).toEqual({ name: 'required', message: 'required' });
  });
  it('enforces the length caps', () => {
    for (const [field, max] of Object.entries(contactLimits)) {
      const value = field === 'email' ? `${'a'.repeat(max)}@x.co` : field === 'phone' ? '1'.repeat(max + 1) : 'a'.repeat(max + 1);
      expect(validateContact({ ...good, [field]: value }).errors[field as keyof typeof contactLimits], field).toBe('tooLong');
    }
  });
  it('rejects, never repairs, an e-mail with whitespace or control characters (it goes into Reply-To)', () => {
    for (const bad of [
      'a b@example.com', 'a@example.com\r\nBcc: x@evil.test', 'a@exa\tmple.com', 'nope', 'a@b', '@example.com',
      '"Reservations"<x@evil.example>', 'a@b.co>', 'a,b@c.de', 'a;b@c.de', 'a@b.co\u202e', 'a\u0085@b.co', 'a\u200b@b.co',
      'ayşe@example.com', `${'a'.repeat(65)}@b.co`, 'a@-b.co', 'a@b-.co',
    ]) {
      expect(validateContact({ ...good, email: bad }).errors.email, JSON.stringify(bad)).toBe('invalidEmail');
    }
  });
  it('strips control characters from single-line fields', () => {
    const { values } = validateContact({ ...good, name: 'Ali\r\nBcc: x@evil.test\u0000', phone: '0532\t000' });
    expect(values.name).toBe('Ali Bcc: x@evil.test');
    expect(values.phone).toBe('0532 000');
  });
  it('keeps line breaks in the message and normalises them', () => {
    expect(validateContact({ ...good, message: 'a\r\nb\rc\u0007' }).values.message).toBe('a\nb\nc');
  });
  it('accepts ordinary addresses', () => {
    for (const ok of ['a@b.co', 'first.last+tag@sub.example.com.tr', "o'neil@example.ie"]) {
      expect(validateContact({ ...good, email: ok }).errors.email, ok).toBeUndefined();
    }
  });
  it('strips zero-width and bidi-override characters from name and message', () => {
    const { values } = validateContact({ ...good, name: 'A\u200bl\u202ei', message: 'x\u2066y\nz\ufeff' });
    expect(values.name).toBe('A l i');
    expect(values.message).toBe('xy\nz');
  });
  it('rejects a phone with letters', () => {
    expect(validateContact({ ...good, phone: 'call me' }).errors.phone).toBe('invalidPhone');
  });
  it('ignores non-string input', () => {
    expect(validateContact({ name: 42, email: ['x'], message: null }).errors).toEqual({ name: 'required', email: 'required', message: 'required' });
  });
});

describe('buildMessage', () => {
  const now = new Date('2026-12-06T09:30:15.123Z');
  it('uses a fixed subject with a time reference and no visitor input', () => {
    const m = buildMessage(validateContact(good).values, 'tr', now);
    expect(m.subject).toBe('Website message 20261206093015');
    expect(m.subject).not.toContain('Ayşe');
    expect(m.replyTo).toBe('ayse@example.com');
  });
  it('puts every field in the plain-text body', () => {
    const { text } = buildMessage(validateContact({ ...good, phone: '' }).values, 'en', now);
    expect(text).toContain('Name: Ayşe Yılmaz');
    expect(text).toContain('Phone: —');
    expect(text).toContain('Page language: EN');
    expect(text.endsWith('Merhaba,\nbir sorum var.')).toBe(true);
  });
});
