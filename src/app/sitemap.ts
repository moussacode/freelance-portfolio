import type { MetadataRoute } from 'next';
import { locales } from '@/content/i18n';
import { person } from '@/content/site';
import { listPublished } from '@/lib/ressources/read';

// Régénéré avec le cache des ressources (au plus toutes les heures, ou à chaque enregistrement).
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ressources = await listPublished();
  return [
    ...locales.map((locale) => ({ url: `${person.site}/${locale}`, priority: 1 })),
    { url: `${person.site}/ressources`, priority: 0.7 },
    // Seules les ressources publiées (RLS) ; jamais les brouillons ni les aperçus.
    ...ressources.map((r) => ({
      url: `${person.site}/ressources/${r.slug}`,
      lastModified: r.updated_at,
      priority: 0.8,
    })),
  ];
}
