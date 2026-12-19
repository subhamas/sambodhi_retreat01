'use client';

import { EXHIBITION_ZONES } from './constants';
import styles from './PavilionEnvironment.module.css';

export function PavilionFallback({
  reason = 'WebGL is unavailable in this browser.',
}: {
  reason?: string;
}) {
  return (
    <div className={styles.fallbackCard} role="region" aria-label="Pavilion overview">
      <p className={styles.fallbackEyebrow}>Sambodhi Retreat · Open-Air Pavilion</p>
      <h2 className={styles.fallbackTitle}>3D Gallery Environment</h2>
      <p className={styles.fallbackBody}>{reason}</p>
      <div className={styles.fallbackZones}>
        {EXHIBITION_ZONES.map((zone) => (
          <div key={zone.id} className={styles.fallbackZonePill}>
            {zone.label}
          </div>
        ))}
      </div>
    </div>
  );
}
