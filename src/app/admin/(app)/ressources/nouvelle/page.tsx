import type { Metadata } from 'next';
import { randomUUID } from 'node:crypto';
import { requireAdmin } from '@/lib/auth';
import { RessourceEditor } from '../RessourceEditor';
import { emptyForm } from '../shared';

export const metadata: Metadata = { title: 'Nouvelle ressource' };

export default async function NewRessourcePage() {
  await requireAdmin();
  // L'identifiant est choisi dès maintenant : il nomme le dossier des fichiers avant le premier enregistrement.
  return <RessourceEditor id={randomUUID()} isNew initial={emptyForm} initialFiles={[]} />;
}
