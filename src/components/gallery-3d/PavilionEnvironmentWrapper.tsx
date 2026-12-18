'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import styles from './PavilionEnvironment.module.css';

function PavilionLoading() {
  return (
    <div className={styles.wrapper}>
      <div className={styles.skeleton}>Loading 3D Pavilion…</div>
    </div>
  );
}

const PavilionEnvironment = dynamic(() => import('./PavilionEnvironment'), {
  ssr: false,
  loading: PavilionLoading,
});

export function PavilionEnvironmentWrapper() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(
      '(max-width: 767px), (hover: none) and (pointer: coarse)'
    );
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  if (isMobile === null) return <PavilionLoading />;
  return <PavilionEnvironment isMobile={isMobile} />;
}
