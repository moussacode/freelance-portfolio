import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { FILE_NAME, MAX_IMAGE_BYTES, MAX_PDF_BYTES, detectFile } from './files';
import { RESSOURCE_BUCKET } from './model';

export type StoredFile = { name: string; size: number };

/** Fichiers du dossier d'une ressource (« <id>/… »), par nom. */
export async function listFolder(supabase: SupabaseClient, id: string): Promise<StoredFile[]> {
  const { data, error } = await supabase.storage
    .from(RESSOURCE_BUCKET)
    .list(id, { limit: 500, sortBy: { column: 'name', order: 'asc' } });
  if (error) throw new Error(error.message);
  return (data ?? [])
    .filter((f) => FILE_NAME.test(f.name))
    .map((f) => ({ name: f.name, size: Number((f.metadata as { size?: number } | null)?.size ?? 0) }));
}

/**
 * Vérifie un fichier tout juste envoyé par le navigateur : type réel (premiers octets) conforme
 * à son extension, taille dans les limites. Un fichier refusé est supprimé aussitôt.
 */
export async function verifyUpload(supabase: SupabaseClient, id: string, name: string): Promise<string | null> {
  const path = `${id}/${name}`;
  const { data, error } = await supabase.storage.from(RESSOURCE_BUCKET).download(path);
  if (error || !data) return `« ${name} » n’a pas été reçu. Réessayez.`;
  const bytes = new Uint8Array(await data.arrayBuffer());
  const kind = detectFile(bytes.subarray(0, 16));
  const ext = name.slice(name.lastIndexOf('.') + 1);
  const max = kind?.image ? MAX_IMAGE_BYTES : MAX_PDF_BYTES;
  if (!kind || kind.ext !== ext || bytes.byteLength > max) {
    await supabase.storage.from(RESSOURCE_BUCKET).remove([path]);
    return `« ${name} » refusé : PNG, JPEG, WebP (3 Mo) ou PDF (10 Mo) uniquement.`;
  }
  return null;
}

/** Supprime des fichiers du dossier (sans échouer s'ils n'existent plus). */
export async function removeFiles(supabase: SupabaseClient, id: string, names: string[]) {
  if (names.length) await supabase.storage.from(RESSOURCE_BUCKET).remove(names.map((n) => `${id}/${n}`));
}
