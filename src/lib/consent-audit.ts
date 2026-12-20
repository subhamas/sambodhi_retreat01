import crypto from 'node:crypto';
import type { ConsentLanguage } from '@/lib/booking-types';
import { CONSENT_NOTICES, CONSENT_NOTICE_VERSION } from '@/lib/cookie-config';

export function computeNoticeHash(language: ConsentLanguage): string {
  const payload = JSON.stringify({
    version: CONSENT_NOTICE_VERSION,
    language,
    notice: CONSENT_NOTICES[language],
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export function getLiveNoticeHashes(): {
  version: string;
  en: string;
  hi: string;
} {
  return {
    version: CONSENT_NOTICE_VERSION,
    en: computeNoticeHash('en'),
    hi: computeNoticeHash('hi'),
  };
}

export function maskClientIp(rawIp: string | null | undefined): string {
  const cleaned = (rawIp ?? '').split(',')[0]?.trim() ?? '';
  if (!cleaned) return '0.0.0.0';

  if (cleaned.includes(':')) {
    const parts = cleaned.split(':').filter(Boolean);
    if (parts.length >= 3) {
      return `${parts[0]}:${parts[1]}:${parts[2]}::`;
    }
    return `${parts[0] ?? '::'}::`;
  }

  const octets = cleaned.split('.');
  if (octets.length === 4) {
    return `${octets[0]}.${octets[1]}.${octets[2]}.0`;
  }

  return '0.0.0.0';
}
