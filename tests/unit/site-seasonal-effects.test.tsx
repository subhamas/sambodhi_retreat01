import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteSeasonalEffects } from '@/components/layout/SiteSeasonalEffects';
import {
  DEFAULT_SITE_EFFECTS,
  resolveSiteEffectsConfig,
  type SiteEffectIntensity,
  type SiteSeason,
} from '@/lib/site-effects-config';

let mockPathname = '/';
let mockReducedMotion = false;

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

describe('SiteSeasonalEffects', () => {
  beforeEach(() => {
    mockPathname = '/';
    mockReducedMotion = false;
    vi.restoreAllMocks();

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion') ? mockReducedMotion : false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        ({
          setTransform: vi.fn(),
          clearRect: vi.fn(),
          save: vi.fn(),
          restore: vi.fn(),
          translate: vi.fn(),
          rotate: vi.fn(),
          scale: vi.fn(),
          drawImage: vi.fn(),
        }) as unknown as CanvasRenderingContext2D
    );
  });

  it('resolves defaults and validates season/intensity values', () => {
    expect(resolveSiteEffectsConfig(undefined)).toEqual(DEFAULT_SITE_EFFECTS);
    expect(
      resolveSiteEffectsConfig({ enabled: false, season: 'rain', intensity: 'rich' })
    ).toEqual({ enabled: false, season: 'rain', intensity: 'rich' });
  });

  it.each<SiteSeason>(['spring', 'summer', 'autumn', 'rain', 'winter'])(
    'renders seasonal canvas overlay on public route for %s',
    async (season) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({ siteEffects: { enabled: true, season, intensity: 'balanced' } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

      const { container } = render(<SiteSeasonalEffects />);
      await waitFor(() => {
        expect(container.querySelector('canvas')).not.toBeNull();
      });
      const overlay = container.firstElementChild;
      expect(overlay?.getAttribute('aria-hidden')).toBe('true');
    }
  );

  it.each<SiteEffectIntensity>(['subtle', 'balanced', 'rich'])(
    'supports %s intensity setting',
    async (intensity) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({ siteEffects: { enabled: true, season: 'rain', intensity } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

      const { container } = render(<SiteSeasonalEffects />);
      await waitFor(() => {
        expect(container.querySelector('canvas')).not.toBeNull();
      });
    }
  );

  it('renders nothing when globally disabled', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ siteEffects: { enabled: false, season: 'autumn', intensity: 'subtle' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const { container } = render(<SiteSeasonalEffects />);
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith('/api/site-effects', { cache: 'no-store' });
    });
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('stays hidden on /admin routes', () => {
    mockPathname = '/admin/dashboard';
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { container } = render(<SiteSeasonalEffects />);
    expect(container.querySelector('canvas')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('respects prefers-reduced-motion: reduce', async () => {
    mockReducedMotion = true;
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ siteEffects: { enabled: true, season: 'snow' as unknown as SiteSeason, intensity: 'rich' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const { container } = render(<SiteSeasonalEffects />);
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalled();
    });
    expect(container.querySelector('canvas')).toBeNull();
  });
});
