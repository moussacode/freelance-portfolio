import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Article } from '@/components/ressources/Article';
import { RessourceContact } from '@/components/ressources/RessourceContact';
import { person } from '@/content/site';
import { articleFromRow, folderResolver } from '@/lib/ressources/model';
import { getPublished, listPublished } from '@/lib/ressources/read';

/**
 * Article publié : rendu côté serveur, statique (ISR), revalidé quand l'admin enregistre la ressource
 * (tag freelance-ressources). Un brouillon n'est jamais lu ici (RLS : published = true).
 * L'aperçu d'un brouillon (?preview=1) est redirigé par src/proxy.ts vers /ressources/apercu/[slug].
 */
export const revalidate = 3600;
export const dynamicParams = true;

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await listPublished()).map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const row = await getPublished(slug);
  if (!row) return {};
  const url = `/ressources/${row.slug}`;
  return {
    title: row.title,
    description: row.description,
    // L'adresse canonique n'a pas de paramètre : « ?source=atelier » ne crée pas de doublon.
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      siteName: person.handle,
      title: row.title,
      description: row.description,
      url,
      locale: 'fr_FR',
      publishedTime: row.published_at ?? undefined,
      modifiedTime: row.updated_at,
      authors: [person.name],
      images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: row.title }],
    },
    twitter: { card: 'summary_large_image', title: row.title, description: row.description, images: ['/twitter-image.png'] },
  };
}

export default async function RessourcePage({ params }: { params: Params }) {
  const { slug } = await params;
  const row = await getPublished(slug);
  if (!row) notFound();
  return (
    <div className="rs-page">
      <Article data={articleFromRow(row)} resolveFile={folderResolver(row.id)} footer={<RessourceContact />} />
    </div>
  );
}
