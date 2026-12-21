export type SiteSeason = 'spring' | 'summer' | 'autumn' | 'rain' | 'winter';
export type SiteEffectIntensity = 'subtle' | 'balanced' | 'rich';

export interface SiteEffectsConfig {
  enabled: boolean;
  season: SiteSeason;
  intensity: SiteEffectIntensity;
}

export const DEFAULT_SITE_EFFECTS: SiteEffectsConfig = {
  enabled: true,
  season: 'autumn',
  intensity: 'subtle',
};

export function resolveSiteEffectsConfig(
  config?: Partial<SiteEffectsConfig> | null
): SiteEffectsConfig {
  return {
    enabled: typeof config?.enabled === 'boolean' ? config.enabled : DEFAULT_SITE_EFFECTS.enabled,
    season:
      config?.season === 'spring' ||
      config?.season === 'summer' ||
      config?.season === 'autumn' ||
      config?.season === 'rain' ||
      config?.season === 'winter'
        ? config.season
        : DEFAULT_SITE_EFFECTS.season,
    intensity:
      config?.intensity === 'balanced' || config?.intensity === 'rich' || config?.intensity === 'subtle'
        ? config.intensity
        : DEFAULT_SITE_EFFECTS.intensity,
  };
}
