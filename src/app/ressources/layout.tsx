import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Shell } from '@/components/Shell';
import { SiteAnalytics } from '@/components/SiteAnalytics';
import { getDict } from '@/content/ui';
import { person } from '@/content/site';
import { bootScript } from '@/lib/boot';
import { getSiteContent } from '@/lib/content';
import { bricolage, inter } from '../fonts';
import '../globals.css';
import '../../styles/ressources.css';

/**
 * Rubrique « Ressources » : en français, hors de [locale] (adresse courte pour le QR code de l'atelier).
 * Même barre, même pied de page et mêmes boutons de contact que l'accueil.
 */
const dict = getDict('fr');

export const metadata: Metadata = {
  metadataBase: new URL(person.site),
  title: { default: dict.ressources.metaTitle, template: `%s | ${person.handle}` },
  description: dict.ressources.metaDescription,
  authors: [{ name: person.name, url: person.site }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f2ec' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1f2a' },
  ],
};

export default async function RessourcesLayout({ children }: { children: ReactNode }) {
  const content = await getSiteContent();
  return (
    <html lang="fr" className={`${bricolage.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <Shell locale="fr" content={content}>
          {children}
        </Shell>
        <SiteAnalytics />
      </body>
    </html>
  );
}
