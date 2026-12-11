import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { RessourcesList, type RessourceItem } from './RessourcesList';

export const metadata: Metadata = { title: 'Ressources' };

export default async function RessourcesAdminPage({ searchParams }: { searchParams: Promise<{ nouveau?: string }> }) {
  const { supabase } = await requireAdmin();
  // « Ajouter une ressource » depuis la recherche ⌘K.
  if ((await searchParams).nouveau === '1') redirect('/admin/ressources/nouvelle');

  const { data, error } = await supabase
    .from('freelance_ressources')
    .select('id,slug,title,published,published_at,updated_at')
    .order('updated_at', { ascending: false });
  const missing = error?.code === '42P01' || error?.code === 'PGRST205';
  if (error && !missing) throw new Error('Ressources introuvables.');
  return <RessourcesList initial={(data ?? []) as RessourceItem[]} missingTable={missing} />;
}
