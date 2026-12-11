'use client';

import { Analytics } from '@vercel/analytics/next';

/**
 * Vercel Web Analytics : pages vues anonymes, sans cookie.
 * Les liens imprimés (QR code de l'atelier) portent « ?source=atelier » : Vercel ne suit que les
 * paramètres utm_*, donc `source` est recopié en `utm_source` avant l'envoi. Il apparaît alors dans
 * le panneau « UTM Parameters » du tableau de bord.
 */
export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        try {
          const url = new URL(event.url);
          const source = url.searchParams.get('source');
          if (source && !url.searchParams.has('utm_source')) {
            url.searchParams.set('utm_source', source.slice(0, 60));
            return { ...event, url: url.toString() };
          }
        } catch {
          // Adresse illisible : l'événement part tel quel.
        }
        return event;
      }}
    />
  );
}
