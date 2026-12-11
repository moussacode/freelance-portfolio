import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Article } from '@/components/ressources/Article';
import { RessourceContact } from '@/components/ressources/RessourceContact';
import { getDict } from '@/content/ui';
import { requireAdmin } from '@/lib/auth';
import { RESSOURCE_COLUMNS, articleFromRow, folderResolver, type RessourceRow } from '@/lib/ressources/model';

/**
 * Aperçu d'une ressource, brouillon compris : la vraie page, avec un bandeau.
 * Ouvert par /ressources/[slug]?preview=1 (src/proxy.ts réécrit l'adresse vers celle-ci).
 * Réservé à l'admin connecté (requireAdmin, et RLS côté base) ; jamais indexé, jamais mis en cache.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Aperçu',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

const t = getDict('fr').ressources;

export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase } = await requireAdmin();
  const { slug } = await params;
  const { data } = await supabase.from('freelance_ressources').select(RESSOURCE_COLUMNS).eq('slug', slug).maybeSingle();
  if (!data) notFound();
  const row = data as RessourceRow;

  return (
    <div className="rs-page">
      <p className="rs-banner" role="status">
        {row.published ? t.previewPublished : t.preview}
        <a href={`/admin/ressources/${row.id}`}>Modifier</a>
      </p>
      <Article data={articleFromRow(row)} resolveFile={folderResolver(row.id)} showMissing footer={<RessourceContact />} />
    </div>
  );
}
