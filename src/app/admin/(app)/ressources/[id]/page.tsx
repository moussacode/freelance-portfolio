import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { RESSOURCE_COLUMNS, type RessourceRow } from '@/lib/ressources/model';
import { listFolder } from '@/lib/ressources/storage';
import { RessourceEditor } from '../RessourceEditor';
import { formFromRow } from '../shared';

export const metadata: Metadata = { title: 'Modifier une ressource' };

export default async function EditRessourcePage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const { data } = await supabase.from('freelance_ressources').select(RESSOURCE_COLUMNS).eq('id', id).maybeSingle();
  if (!data) notFound();
  const row = data as RessourceRow;
  const files = await listFolder(supabase, id).catch(() => []);

  return (
    <RessourceEditor
      key={row.updated_at}
      id={id}
      isNew={false}
      initial={formFromRow(row)}
      initialFiles={files}
      publishedAt={row.published_at}
    />
  );
}
