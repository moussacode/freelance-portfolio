import type { Metadata } from 'next';
import Link from 'next/link';
import { Accented } from '@/components/Accented';
import { AccentTitle } from '@/components/ressources/Article';
import { RessourceContact } from '@/components/ressources/RessourceContact';
import { getDict } from '@/content/ui';
import { formatDate } from '@/lib/ressources/model';
import { listPublished } from '@/lib/ressources/read';

// ISR : statique, régénérée au plus toutes les heures ou dès que l'admin enregistre une ressource.
export const revalidate = 3600;

const t = getDict('fr').ressources;

export const metadata: Metadata = {
  title: t.metaTitle,
  description: t.metaDescription,
  alternates: { canonical: '/ressources' },
  openGraph: {
    type: 'website',
    title: t.metaTitle,
    description: t.metaDescription,
    url: '/ressources',
    locale: 'fr_FR',
    images: [{ url: '/opengraph-image.png', width: 1200, height: 630 }],
  },
};

export default async function RessourcesPage() {
  const items = await listPublished();
  return (
    <div className="rs-page">
      <div className="rs-list">
        <header className="rs-list__head">
          <p className="tag">{t.tag}</p>
          <h1>
            <Accented text={t.title} />
          </h1>
          <p>{t.intro}</p>
        </header>

        {items.length === 0 ? (
          <p className="rs-empty">{t.empty}</p>
        ) : (
          <ul className="rs-cards">
            {items.map((r) => (
              <li key={r.id} className="rs-card">
                <p className="tag">{r.tag}</p>
                <h2>
                  <Link href={`/ressources/${r.slug}`}>
                    <AccentTitle title={r.title} accent={r.title_accent} />
                  </Link>
                </h2>
                <p>{r.description}</p>
                {r.published_at && (
                  <p className="rs-card__date">
                    {t.publishedOn} <time dateTime={r.published_at}>{formatDate(r.published_at)}</time>
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}

        <RessourceContact />
      </div>
    </div>
  );
}
