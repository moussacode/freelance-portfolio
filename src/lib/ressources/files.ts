/**
 * Fichiers des ressources : type réel, nom, limites. Partagé par l'éditeur (navigateur) et l'action serveur.
 * Le type est lu dans les premiers octets, jamais dans l'extension ni dans le type annoncé.
 */
import { slugify } from '@/lib/slug';

export type FileKind = { ext: 'png' | 'jpg' | 'webp' | 'pdf'; mime: string; image: boolean };

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

/** Nom accepté dans un dossier de ressource (et dans le Markdown). */
export const FILE_NAME = /^[a-z0-9]+(-[a-z0-9]+)*\.(png|jpg|webp|pdf)$/;
export const IMAGE_NAME = /^[a-z0-9]+(-[a-z0-9]+)*\.(png|jpg|webp)$/;
export const PDF_NAME = /^[a-z0-9]+(-[a-z0-9]+)*\.pdf$/;

export const isImageName = (name: string) => IMAGE_NAME.test(name);

/** PNG, JPEG, WebP ou PDF ; null pour tout le reste (SVG, HTML, exécutable…). */
export function detectFile(bytes: Uint8Array): FileKind | null {
  const at = (i: number, ...sig: number[]) => sig.every((b, k) => bytes[i + k] === b);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { ext: 'png', mime: 'image/png', image: true };
  if (at(0, 0xff, 0xd8, 0xff)) return { ext: 'jpg', mime: 'image/jpeg', image: true };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { ext: 'webp', mime: 'image/webp', image: true };
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return { ext: 'pdf', mime: 'application/pdf', image: false }; // %PDF-
  return null;
}

/** « Logo Simplon (2).PNG » + png → « logo-simplon-2.png », unique parmi `taken`. */
export function fileNameFor(original: string, ext: FileKind['ext'], taken: Iterable<string>): string {
  const base = slugify(original.replace(/\.[^.]+$/, '')).slice(0, 60).replace(/-+$/, '') || 'fichier';
  const used = new Set(taken);
  let name = `${base}.${ext}`;
  for (let i = 2; used.has(name); i++) name = `${base}-${i}.${ext}`;
  return name;
}
