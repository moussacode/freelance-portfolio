/**
 * Rubrique « Ressources » : modèle partagé par le site public, l'admin et l'aperçu.
 * Aucun import serveur ici : ce fichier est aussi chargé dans le navigateur (aperçu en direct).
 */

/** Bucket des fichiers des ressources (voir supabase/freelance-ressources.sql). Un dossier par ressource : « <id>/<fichier> ». */
export const RESSOURCE_BUCKET = 'freelance-ressources';

/** Colonnes lues par le site et l'admin. */
export const RESSOURCE_COLUMNS =
  'id,slug,title,title_accent,description,tag,quand,ou,anime_par,logos,content_md,pdf_path,published,published_at,updated_at';

/** Ligne de la table freelance_ressources. */
export type RessourceRow = {
  id: string;
  slug: string;
  title: string;
  title_accent: string | null;
  description: string;
  tag: string;
  quand: string | null;
  ou: string | null;
  anime_par: string | null;
  /** Chemins dans le bucket, dans l'ordre d'affichage. */
  logos: string[];
  content_md: string;
  pdf_path: string | null;
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

/** Ce qu'il faut pour afficher un article (page publique, aperçu admin, aperçu dans l'éditeur). */
export type ArticleData = {
  slug: string;
  title: string;
  titleAccent: string | null;
  description: string;
  tag: string;
  quand: string | null;
  ou: string | null;
  animePar: string | null;
  logos: { src: string; alt: string }[];
  contentMd: string;
  pdfUrl: string | null;
};

/** Trouve l'adresse d'un fichier cité dans le Markdown (« guide.png ») : null s'il n'existe pas. */
export type FileResolver = (name: string) => string | null;

/** Adresse publique d'un fichier du bucket (utilisable côté navigateur et serveur). */
export const ressourceFileUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${RESSOURCE_BUCKET}/${path}`;

/** Nom du fichier dans son dossier : « <id>/logo-simplon.png » → « logo-simplon.png ». */
export const fileNameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

/** Texte de remplacement d'un logo, déduit de son nom : « logo-simplon-senegal.png » → « Simplon senegal ». */
export function altFromFileName(name: string): string {
  const words = name
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/^logo-/, '')
    .replace(/-/g, ' ')
    .trim();
  return words ? words[0].toUpperCase() + words.slice(1) : 'Logo partenaire';
}

/** Ligne de la base → données d'affichage. */
export function articleFromRow(row: RessourceRow): ArticleData {
  return {
    slug: row.slug,
    title: row.title,
    titleAccent: row.title_accent,
    description: row.description,
    tag: row.tag,
    quand: row.quand,
    ou: row.ou,
    animePar: row.anime_par,
    logos: row.logos.map((p) => ({ src: ressourceFileUrl(p), alt: altFromFileName(fileNameOf(p)) })),
    contentMd: row.content_md,
    pdfUrl: row.pdf_path ? ressourceFileUrl(row.pdf_path) : null,
  };
}

/** Résolveur des fichiers d'une ressource enregistrée : « guide.png » → adresse publique de « <id>/guide.png ». */
export const folderResolver =
  (id: string): FileResolver =>
  (name) =>
    /^[a-z0-9]+(-[a-z0-9]+)*\.(png|jpg|webp|pdf)$/.test(name) ? ressourceFileUrl(`${id}/${name}`) : null;

/** « 2026-12-11T… » → « 11 décembre 2026 ». */
export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Dakar' }).format(
    new Date(iso),
  );
