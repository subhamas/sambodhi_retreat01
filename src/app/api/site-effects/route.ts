import { NextResponse } from 'next/server';
import { loadCmsOverrides } from '@/lib/cms-overrides';
import { resolveSiteEffectsConfig } from '@/lib/site-effects-config';

export async function GET() {
  const { state } = await loadCmsOverrides();
  return NextResponse.json(
    { siteEffects: resolveSiteEffectsConfig(state.siteEffects) },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
