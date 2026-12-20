import { NextResponse } from 'next/server';
import { z } from 'zod';
import { storeVisitorConsentInCloudflare } from '@/lib/cloudflare-db';
import { computeNoticeHash, maskClientIp } from '@/lib/consent-audit';
import { CONSENT_NOTICE_VERSION } from '@/lib/cookie-config';

const consentSchema = z.object({
  consentChoice: z.enum(['all', 'essential', 'custom']),
  analyticsEnabled: z.boolean(),
  marketingEnabled: z.boolean().optional(),
  videosMapsEnabled: z.boolean().optional(),
  personalizationEnabled: z.boolean().optional(),
  language: z.enum(['en', 'hi']).optional(),
  preferredProperty: z.enum(['bodhgaya', 'dhanbad']).nullable().optional(),
  deviceType: z.enum(['mobile', 'tablet', 'desktop']).optional(),
  viewportWidth: z.number().int().min(100).max(10000).optional(),
  connectionType: z.string().trim().max(32).optional(),
  reducedMotion: z.boolean().optional(),
  timezone: z.string().trim().max(64).optional(),
  landingPath: z.string().trim().max(240).optional(),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = consentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid consent telemetry payload.' },
      { status: 400 }
    );
  }

  const language = parsed.data.language ?? 'en';
  const rawIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip');

  const result = await storeVisitorConsentInCloudflare({
    consentChoice: parsed.data.consentChoice,
    analyticsEnabled: parsed.data.analyticsEnabled,
    marketingEnabled:
      parsed.data.marketingEnabled ?? parsed.data.consentChoice === 'all',
    videosMapsEnabled:
      parsed.data.videosMapsEnabled ?? parsed.data.consentChoice === 'all',
    personalizationEnabled:
      parsed.data.personalizationEnabled ??
      Boolean(parsed.data.videosMapsEnabled ?? parsed.data.consentChoice === 'all'),
    language,
    noticeVersion: CONSENT_NOTICE_VERSION,
    noticeHash: computeNoticeHash(language),
    maskedIp: maskClientIp(rawIp),
    preferredProperty: parsed.data.preferredProperty,
    deviceType: parsed.data.deviceType,
    viewportWidth: parsed.data.viewportWidth,
    connectionType: parsed.data.connectionType,
    reducedMotion: parsed.data.reducedMotion,
    timezone: parsed.data.timezone,
    landingPath: parsed.data.landingPath,
  });

  return NextResponse.json({
    ok: true,
    stored: result.stored,
    mode: result.mode,
    id: result.id,
  });
}
