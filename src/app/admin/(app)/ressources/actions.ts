'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { RESSOURCES_TAG } from '@/lib/cache-tags';
import { FILE_NAME } from '@/lib/ressources/files';
import { RESSOURCE_COLUMNS, type RessourceRow } from '@/lib/ressources/model';
import { ressourceFormSchema, type RessourceForm } from '@/lib/ressources/schema';
import { listFolder, removeFiles, verifyUpload, type StoredFile } from '@/lib/ressources/storage';

export type SaveRessourceResult =
  | { ok: true; row: RessourceRow; files: StoredFile[] }
  | { ok: false; error: string; fields?: Record<string, string> };

const payload = z.object({
  id: z.uuid(),
  isNew: z.boolean(),
  values: ressourceFormSchema,
  /** Fichiers que le navigateur vient d'envoyer dans « <id>/ », à vérifier. */
  newFiles: z.array(z.string().regex(FILE_NAME)).max(20),
  /** Fichiers à supprimer, seulement si l'enregistrement réussit. */
  removedFiles: z.array(z.string().regex(FILE_NAME)).max(100),
});

const missingTable = (code?: string) => code === '42P01' || code === 'PGRST205' || code === 'PGRST204';

/**
 * Enregistre une ressource, uniquement au clic sur « Enregistrer ».
 * Ordre sûr : 1. le navigateur a envoyé les nouveaux fichiers (session admin, policies is_admin) ;
 * 2. ici, leur type réel est revérifié ; 3. la ligne est écrite (RLS is_admin) ;
 * 4. seulement si tout a réussi, les fichiers retirés sont supprimés et le cache du site est vidé.
 * En cas d'échec, le navigateur retire les fichiers qu'il vient d'envoyer : rien ne change.
 */
export async function saveRessource(input: unknown): Promise<SaveRessourceResult> {
  const { supabase } = await requireAdmin();

  const parsed = payload.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === 'values') fields[issue.path.slice(1).join('.')] ??= issue.message;
    }
    return { ok: false, error: 'Certains champs sont à corriger.', fields };
  }
  const { id, isNew, values, newFiles, removedFiles } = parsed.data;

  for (const name of newFiles) {
    const problem = await verifyUpload(supabase, id, name);
    if (problem) return { ok: false, error: problem };
  }

  let files: StoredFile[];
  try {
    files = await listFolder(supabase, id);
  } catch {
    return { ok: false, error: 'Fichiers introuvables. Vérifiez que supabase/freelance-ressources.sql a été exécuté.' };
  }
  const kept = new Set(files.map((f) => f.name).filter((n) => !removedFiles.includes(n)));
  const missing = [...values.logos, ...(values.pdf ? [values.pdf] : [])].filter((n) => !kept.has(n));
  if (missing.length) return { ok: false, error: `Fichier introuvable : « ${missing[0]} ». Ajoutez-le de nouveau.` };

  const row = toRow(id, values);
  const query = isNew
    ? supabase.from('freelance_ressources').insert({ id, ...row })
    : supabase.from('freelance_ressources').update(row).eq('id', id);
  const { data, error } = await query.select(RESSOURCE_COLUMNS).single();
  if (error || !data) {
    if (error?.code === '23505') {
      return { ok: false, error: 'Cette adresse est déjà prise.', fields: { slug: 'Cette adresse est déjà prise par une autre ressource.' } };
    }
    if (missingTable(error?.code)) {
      return { ok: false, error: 'La base n’est pas à jour : exécutez supabase/freelance-ressources.sql dans Supabase.' };
    }
    return { ok: false, error: 'Enregistrement impossible. Rien n’a été modifié sur le site.' };
  }

  // Réussi : les fichiers retirés sont supprimés (sauf s'ils servent encore comme logo ou PDF).
  const used = new Set([...values.logos, values.pdf]);
  await removeFiles(supabase, id, removedFiles.filter((n) => !used.has(n)));

  updateTag(RESSOURCES_TAG);
  revalidatePath('/admin', 'layout');
  return { ok: true, row: data as RessourceRow, files: await listFolder(supabase, id).catch(() => files) };
}

/** Supprime une ressource et tous ses fichiers. */
export async function deleteRessource(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabase } = await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: 'Ressource introuvable.' };

  const { error } = await supabase.from('freelance_ressources').delete().eq('id', id);
  if (error) return { ok: false, error: 'Suppression impossible. Rien n’a été modifié.' };
  try {
    const files = await listFolder(supabase, id);
    await removeFiles(supabase, id, files.map((f) => f.name));
  } catch {
    // La ligne est supprimée ; des fichiers orphelins éventuels ne sont plus affichés nulle part.
  }
  updateTag(RESSOURCES_TAG);
  revalidatePath('/admin', 'layout');
  return { ok: true };
}

function toRow(id: string, v: RessourceForm) {
  const opt = (s: string) => s.trim() || null;
  return {
    slug: v.slug,
    title: v.title.trim(),
    title_accent: opt(v.title_accent),
    description: v.description.trim(),
    tag: v.tag.trim(),
    quand: opt(v.quand),
    ou: opt(v.ou),
    anime_par: opt(v.anime_par),
    logos: v.logos.map((n) => `${id}/${n}`),
    content_md: v.content_md,
    pdf_path: v.pdf ? `${id}/${v.pdf}` : null,
    published: v.published,
  };
}
