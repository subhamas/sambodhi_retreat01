'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  ConsentChoice,
  ConsentLanguage,
  VisitorConsentPayload,
} from '@/lib/booking-types';
import {
  CONSENT_NOTICES,
  DEFAULT_COOKIE_CONFIG,
  type CookieConfig,
} from '@/lib/cookie-config';
import styles from './CookieConsentBanner.module.css';

const STORAGE_KEY = 'sambodhi_cookie_consent_v2';
export const OPEN_COOKIE_PREFERENCES_EVENT = 'sambodhi:open-cookie-preferences';

interface StoredConsent {
  choice: ConsentChoice;
  analyticsEnabled: boolean;
  marketingEnabled: boolean;
  videosMapsEnabled: boolean;
  personalizationEnabled: boolean;
  language: ConsentLanguage;
  preferredProperty: 'bodhgaya' | 'dhanbad' | null;
  configVersion?: number;
  updatedAt: string;
}

interface NetworkInfoLike {
  effectiveType?: string;
  saveData?: boolean;
}

function inferPropertyFromPath(pathname: string | null): 'bodhgaya' | 'dhanbad' | null {
  if (!pathname) return null;
  if (pathname.startsWith('/bodhgaya')) return 'bodhgaya';
  if (pathname.startsWith('/dhanbad')) return 'dhanbad';
  return null;
}

function getDeviceType(width: number): 'mobile' | 'tablet' | 'desktop' {
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function applySiteOptimizations(consent: StoredConsent, config: CookieConfig) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const nav = navigator as Navigator & { connection?: NetworkInfoLike };
  const effectiveType = nav.connection?.effectiveType;
  const saveData = Boolean(nav.connection?.saveData);
  const lowBandwidth =
    saveData ||
    effectiveType === 'slow-2g' ||
    effectiveType === '2g' ||
    effectiveType === '3g';

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (consent.videosMapsEnabled && consent.preferredProperty) {
    root.setAttribute('data-preferred-property', consent.preferredProperty);
  } else {
    root.removeAttribute('data-preferred-property');
  }

  if (lowBandwidth) {
    root.setAttribute('data-optimize-bandwidth', 'true');
  } else {
    root.removeAttribute('data-optimize-bandwidth');
  }

  if (prefersReducedMotion || lowBandwidth) {
    root.setAttribute('data-reduced-motion', 'true');
  } else {
    root.removeAttribute('data-reduced-motion');
  }

  const maxAgeSeconds = Math.max(1, config.cookieMaxAgeDays) * 86400;
  document.cookie = `sambodhi_prefs=${encodeURIComponent(
    JSON.stringify({
      c: consent.choice,
      p: consent.preferredProperty,
      a: consent.analyticsEnabled ? 1 : 0,
      m: consent.marketingEnabled ? 1 : 0,
      vm: consent.videosMapsEnabled ? 1 : 0,
      l: consent.language,
      v: config.version,
    })
  )}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
}

function buildTelemetryPayload(
  choice: ConsentChoice,
  analytics: boolean,
  marketing: boolean,
  videosMaps: boolean,
  language: ConsentLanguage,
  resolvedProperty: 'bodhgaya' | 'dhanbad' | null,
  collectDeviceInfo: boolean,
  pathname: string | null
): VisitorConsentPayload {
  const nav = navigator as Navigator & { connection?: NetworkInfoLike };
  const width = window.innerWidth;
  const shareDevice = analytics && collectDeviceInfo;
  return {
    consentChoice: choice,
    analyticsEnabled: analytics,
    marketingEnabled: marketing,
    videosMapsEnabled: videosMaps,
    personalizationEnabled: videosMaps,
    language,
    preferredProperty: videosMaps ? resolvedProperty : null,
    deviceType: shareDevice ? getDeviceType(width) : undefined,
    viewportWidth: shareDevice ? width : undefined,
    connectionType: shareDevice ? nav.connection?.effectiveType : undefined,
    reducedMotion:
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    timezone: shareDevice
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : undefined,
    landingPath: shareDevice ? pathname || '/' : undefined,
  };
}

function ToggleSwitch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange?: (next: boolean) => void;
}) {
  return (
    <label
      className={`${styles.switchWrap} ${disabled ? styles.switchWrapDisabled : ''}`}
    >
      <input
        type="checkbox"
        className={styles.switchInput}
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <span className={styles.switchTrack} aria-hidden="true">
        <span className={styles.switchThumb} />
      </span>
    </label>
  );
}

export function CookieConsentBanner() {
  const pathname = usePathname();
  const [config, setConfig] = useState<CookieConfig>(DEFAULT_COOKIE_CONFIG);
  const [isVisible, setIsVisible] = useState(false);
  const [language, setLanguage] = useState<ConsentLanguage>('en');
  const [videosMapsEnabled, setVideosMapsEnabled] = useState(true);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(true);

  useEffect(() => {
    const handleOpenPreferences = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as StoredConsent;
          setVideosMapsEnabled(parsed.videosMapsEnabled);
          setAnalyticsEnabled(parsed.analyticsEnabled);
          setMarketingEnabled(parsed.marketingEnabled);
          setLanguage(parsed.language || 'en');
        } else {
          setVideosMapsEnabled(true);
          setAnalyticsEnabled(true);
          setMarketingEnabled(true);
        }
      } catch {
        setVideosMapsEnabled(true);
        setAnalyticsEnabled(true);
        setMarketingEnabled(true);
      }
      setIsVisible(true);
    };

    window.addEventListener(OPEN_COOKIE_PREFERENCES_EVENT, handleOpenPreferences);
    return () => {
      window.removeEventListener(OPEN_COOKIE_PREFERENCES_EVENT, handleOpenPreferences);
    };
  }, []);

  useEffect(() => {
    if (pathname?.startsWith('/admin')) return;
    let active = true;

    const syncBannerAndCookies = async () => {
      let liveConfig = DEFAULT_COOKIE_CONFIG;
      try {
        const res = await fetch('/api/cookie-config', { cache: 'no-store' });
        const payload = (await res.json().catch(() => null)) as {
          ok?: boolean;
          config?: CookieConfig;
        } | null;
        if (res.ok && payload?.ok && payload.config) {
          liveConfig = payload.config;
        }
      } catch {
        // Fallback to default cookie config
      }
      if (!active) return;

      setConfig(liveConfig);

      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as StoredConsent;
          setVideosMapsEnabled(parsed.videosMapsEnabled);
          setAnalyticsEnabled(parsed.analyticsEnabled);
          setMarketingEnabled(parsed.marketingEnabled);
          setLanguage(parsed.language || 'en');
          applySiteOptimizations(parsed, liveConfig);
          return;
        }
      } catch {
        // Ignore storage errors
      }

      // Auto-enable all cookie options by default on first visit
      const defaultConsent: StoredConsent = {
        choice: 'all',
        analyticsEnabled: true,
        marketingEnabled: true,
        videosMapsEnabled: true,
        personalizationEnabled: true,
        language: 'en',
        preferredProperty: inferPropertyFromPath(pathname),
        configVersion: liveConfig.version,
        updatedAt: new Date().toISOString(),
      };
      setVideosMapsEnabled(true);
      setAnalyticsEnabled(true);
      setMarketingEnabled(true);
      applySiteOptimizations(defaultConsent, liveConfig);

      if (liveConfig.bannerEnabled) {
        setIsVisible(true);
      }
    };

    void syncBannerAndCookies();
    return () => {
      active = false;
    };
  }, [pathname]);

  if (!isVisible || pathname?.startsWith('/admin')) {
    return null;
  }

  const copy = CONSENT_NOTICES[language];

  const submitConsent = async (
    choice: ConsentChoice,
    analytics: boolean,
    marketing: boolean,
    videosMaps: boolean
  ) => {
    const resolvedProperty = inferPropertyFromPath(pathname);
    const record: StoredConsent = {
      choice,
      analyticsEnabled: analytics,
      marketingEnabled: marketing,
      videosMapsEnabled: videosMaps,
      personalizationEnabled: videosMaps,
      language,
      preferredProperty: resolvedProperty,
      configVersion: config.version,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota issues
    }

    applySiteOptimizations(record, config);
    setIsVisible(false);

    const payload = buildTelemetryPayload(
      choice,
      analytics,
      marketing,
      videosMaps,
      language,
      resolvedProperty,
      config.collectDeviceInfo,
      pathname
    );

    try {
      await fetch('/api/telemetry/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      });
    } catch {
      // Non-blocking telemetry
    }
  };

  return (
    <aside
      className={styles.wrapper}
      role="dialog"
      aria-label="Your Privacy & Cookie Choices"
    >
      <div className={styles.header}>
        <h2 className={styles.title}>{copy.title}</h2>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close and reject optional cookies"
          onClick={() => void submitConsent('essential', false, false, false)}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <p className={styles.description}>{copy.intro}</p>

      <div className={styles.langRow} role="group" aria-label="Language">
        <button
          type="button"
          className={`${styles.langBtn} ${
            language === 'en' ? styles.langBtnActive : ''
          }`}
          onClick={() => setLanguage('en')}
        >
          English
        </button>
        <button
          type="button"
          className={`${styles.langBtn} ${
            language === 'hi' ? styles.langBtnActive : ''
          }`}
          onClick={() => setLanguage('hi')}
        >
          हिन्दी
        </button>
      </div>

      <div className={styles.categoriesList}>
        <div className={styles.categoryRow}>
          <div>
            <div className={styles.categoryHead}>
              <span className={styles.categoryTitle}>{copy.necessaryTitle}</span>
              <span className={styles.badgeRequired}>{copy.necessaryBadge}</span>
            </div>
            <p className={styles.categoryDesc}>{copy.necessaryDesc}</p>
          </div>
          <ToggleSwitch checked disabled label={copy.necessaryTitle} />
        </div>

        <div className={styles.categoryRow}>
          <div>
            <div className={styles.categoryHead}>
              <span className={styles.categoryTitle}>{copy.videosMapsTitle}</span>
              <span className={styles.badgeOptional}>{copy.videosMapsBadge}</span>
            </div>
            <p className={styles.categoryDesc}>{copy.videosMapsDesc}</p>
          </div>
          <ToggleSwitch
            checked={videosMapsEnabled}
            label={copy.videosMapsTitle}
            onChange={setVideosMapsEnabled}
          />
        </div>

        <div className={styles.categoryRow}>
          <div>
            <div className={styles.categoryHead}>
              <span className={styles.categoryTitle}>{copy.analyticsTitle}</span>
              <span className={styles.badgeOptional}>{copy.analyticsBadge}</span>
            </div>
            <p className={styles.categoryDesc}>{copy.analyticsDesc}</p>
          </div>
          <ToggleSwitch
            checked={analyticsEnabled}
            label={copy.analyticsTitle}
            onChange={setAnalyticsEnabled}
          />
        </div>

        <div className={styles.categoryRow}>
          <div>
            <div className={styles.categoryHead}>
              <span className={styles.categoryTitle}>{copy.marketingTitle}</span>
              <span className={styles.badgeOptional}>{copy.marketingBadge}</span>
            </div>
            <p className={styles.categoryDesc}>{copy.marketingDesc}</p>
          </div>
          <ToggleSwitch
            checked={marketingEnabled}
            label={copy.marketingTitle}
            onChange={setMarketingEnabled}
          />
        </div>
      </div>

      <Link href={config.privacyPolicyUrl} className={styles.policyLink}>
        {copy.policyLink}
      </Link>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() => void submitConsent('essential', false, false, false)}
        >
          {copy.rejectOptional}
        </button>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() =>
            void submitConsent(
              'custom',
              analyticsEnabled,
              marketingEnabled,
              videosMapsEnabled
            )
          }
        >
          {copy.savePreferences}
        </button>
        <button
          type="button"
          className={styles.btnPrimary}
          onClick={() => void submitConsent('all', true, true, true)}
        >
          {copy.acceptAll}
        </button>
      </div>
    </aside>
  );
}
