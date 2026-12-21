export interface CookieConfig {
  bannerEnabled: boolean;
  bannerTitle: string;
  bannerMessage: string;
  cookieMaxAgeDays: number;
  defaultAnalytics: boolean;
  defaultPersonalization: boolean;
  collectDeviceInfo: boolean;
  privacyPolicyUrl: string;
  version: number;
}

export const CONSENT_NOTICE_VERSION = '2026-12-v1';

export const CONSENT_NOTICES = {
  en: {
    title: 'Your Privacy & Cookie Choices',
    intro:
      'All cookies and third-party services are enabled by default for the best experience. You can adjust your preferences below anytime.',
    necessaryTitle: 'Strictly Necessary',
    necessaryBadge: 'REQUIRED',
    necessaryDesc:
      'Remembers your preferences and keeps staff signed in. Always on.',
    videosMapsTitle: 'Third-Party Videos & Maps',
    videosMapsBadge: 'OPTIONAL',
    videosMapsDesc:
      'YouTube, Vimeo and Google Maps. These services may set cookies to display interactive media.',
    analyticsTitle: 'Analytics',
    analyticsBadge: 'OPTIONAL',
    analyticsDesc:
      'Counts visits and shows how pages are used, so we can improve the site. It is not used to identify you.',
    marketingTitle: 'Advertising & Remarketing',
    marketingBadge: 'OPTIONAL',
    marketingDesc:
      'Google Ads help measure campaigns and show relevant adverts. Personal form details are never shared.',
    policyLink: 'Read Privacy Policy',
    rejectOptional: 'Reject Optional',
    savePreferences: 'Save Preferences',
    acceptAll: 'Accept All',
  },
  hi: {
    title: 'आपकी गोपनीयता और कुकी विकल्प',
    intro:
      'बेहतर अनुभव के लिए सभी कुकीज़ और तृतीय-पक्ष सेवाएँ डिफ़ॉल्ट रूप से सक्रिय हैं। आप नीचे अपनी प्राथमिकताएँ कभी भी बदल सकते हैं।',
    necessaryTitle: 'अत्यंत आवश्यक',
    necessaryBadge: 'आवश्यक',
    necessaryDesc:
      'आपकी प्राथमिकताएँ याद रखता है और स्टाफ को साइन इन रखता है। हमेशा सक्रिय।',
    videosMapsTitle: 'तृतीय-पक्ष वीडियो और मानचित्र',
    videosMapsBadge: 'वैकल्पिक',
    videosMapsDesc:
      'YouTube, Vimeo और Google Maps। ये सेवाएँ इंटरैक्टिव मीडिया दिखाने के लिए कुकीज़ सेट कर सकती हैं।',
    analyticsTitle: 'एनालिटिक्स',
    analyticsBadge: 'वैकल्पिक',
    analyticsDesc:
      'विज़िट की गिनती करता है और दिखाता है कि पेजों का उपयोग कैसे होता है। इसका उपयोग आपकी पहचान के लिए नहीं किया जाता।',
    marketingTitle: 'विज्ञापन और रीमार्केटिंग',
    marketingBadge: 'वैकल्पिक',
    marketingDesc:
      'Google Ads अभियानों को मापने और प्रासंगिक विज्ञापन दिखाने में मदद करते हैं। व्यक्तिगत फ़ॉर्म विवरण कभी साझा नहीं किए जाते।',
    policyLink: 'गोपनीयता नीति पढ़ें',
    rejectOptional: 'वैकल्पिक अस्वीकार करें',
    savePreferences: 'प्राथमिकताएँ सहेजें',
    acceptAll: 'सभी स्वीकार करें',
  },
} as const;

export const DEFAULT_COOKIE_CONFIG: CookieConfig = {
  bannerEnabled: true,
  bannerTitle: CONSENT_NOTICES.en.title,
  bannerMessage: CONSENT_NOTICES.en.intro,
  cookieMaxAgeDays: 180,
  defaultAnalytics: true,
  defaultPersonalization: true,
  collectDeviceInfo: true,
  privacyPolicyUrl: '/privacy-policy',
  version: 2,
};

export function resolveCookieConfig(
  override?: Partial<CookieConfig> | null
): CookieConfig {
  return {
    ...DEFAULT_COOKIE_CONFIG,
    ...(override ?? {}),
  };
}
