import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Footer } from '@/components/layout/footer/Footer';
import { CookieConsentBanner } from '@/components/shared/CookieConsentBanner';
import { computeNoticeHash, maskClientIp } from '@/lib/consent-audit';

vi.mock('next/navigation', () => ({
  usePathname: () => '/gallery',
}));

describe('Consent Audit & Cookie Choices', () => {
  it('masks IPv4 and IPv6 addresses and generates deterministic EN/HI SHA-256 notice hashes', () => {
    expect(maskClientIp('27.116.42.199')).toBe('27.116.42.0');
    expect(maskClientIp('2409:40c2:10c:8812::1')).toBe('2409:40c2:10c::');

    const en1 = computeNoticeHash('en');
    const en2 = computeNoticeHash('en');
    const hi1 = computeNoticeHash('hi');
    expect(en1).toHaveLength(64);
    expect(en1).toBe(en2);
    expect(hi1).toHaveLength(64);
    expect(en1).not.toBe(hi1);
  });

  it('renders Your Privacy & Cookie Choices with 4 categories and EN/HI language toggle', async () => {
    localStorage.clear();
    render(<CookieConsentBanner />);

    expect(
      await screen.findByRole('heading', { name: /Your Privacy & Cookie Choices/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Strictly Necessary')).toBeInTheDocument();
    expect(screen.getByText('Third-Party Videos & Maps')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
    expect(screen.getByText('Advertising & Remarketing')).toBeInTheDocument();

    expect(screen.getByRole('checkbox', { name: 'Strictly Necessary' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Third-Party Videos & Maps' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Analytics' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Advertising & Remarketing' })).toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(
      screen.getByRole('heading', { name: /आपकी गोपनीयता और कुकी विकल्प/i })
    ).toBeInTheDocument();
  });

  it('opens cookie preferences when clicking the footer Cookie Preferences button', async () => {
    localStorage.setItem(
      'sambodhi_cookie_consent_v2',
      JSON.stringify({
        choice: 'essential',
        analyticsEnabled: false,
        marketingEnabled: false,
        videosMapsEnabled: false,
        personalizationEnabled: false,
        language: 'en',
        preferredProperty: null,
        updatedAt: new Date().toISOString(),
      })
    );

    render(
      <>
        <CookieConsentBanner />
        <Footer />
      </>
    );

    expect(
      screen.queryByRole('heading', { name: /Your Privacy & Cookie Choices/i })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cookie Preferences/i }));

    expect(
      await screen.findByRole('heading', { name: /Your Privacy & Cookie Choices/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Analytics' })).not.toBeChecked();
  });
});
