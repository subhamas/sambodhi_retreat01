'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './RoomDetailPage.module.css';

export interface RoomAccordionSection {
  id: string;
  title: string;
  items: string[];
}

export function RoomAccordions({ sections }: { sections: RoomAccordionSection[] }) {
  const [openId, setOpenId] = useState<string | null>(sections[0]?.id ?? null);

  return (
    <div className={styles.accordionsList}>
      {sections.map((sec) => {
        const isOpen = openId === sec.id;
        return (
          <div
            key={sec.id}
            className={[styles.accordionItem, isOpen ? styles.accordionItemOpen : '']
              .filter(Boolean)
              .join(' ')}
          >
            <button
              type="button"
              className={styles.accordionTrigger}
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : sec.id)}
            >
              <span className={styles.accordionTitle}>{sec.title}</span>
              <span className={styles.accordionIconBox} aria-hidden="true">
                <ChevronDown size={15} strokeWidth={1.8} />
              </span>
            </button>
            <div className={styles.accordionPanel}>
              <div className={styles.accordionPanelInner}>
                <ul className={styles.accordionBodyList}>
                  {sec.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
