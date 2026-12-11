import { fileNameOf, type RessourceRow } from '@/lib/ressources/model';
import type { RessourceForm } from '@/lib/ressources/schema';

/** Ligne de la base → valeurs du formulaire (fichiers désignés par leur nom dans le dossier). */
export const formFromRow = (r: RessourceRow): RessourceForm => ({
  slug: r.slug,
  title: r.title,
  title_accent: r.title_accent ?? '',
  description: r.description,
  tag: r.tag,
  quand: r.quand ?? '',
  ou: r.ou ?? '',
  anime_par: r.anime_par ?? '',
  logos: r.logos.map(fileNameOf),
  content_md: r.content_md,
  pdf: r.pdf_path ? fileNameOf(r.pdf_path) : null,
  published: r.published,
});

export const emptyForm: RessourceForm = {
  slug: '',
  title: '',
  title_accent: '',
  description: '',
  tag: 'Atelier pratique',
  quand: '',
  ou: '',
  anime_par: '',
  logos: [],
  content_md: '## Étape 1 · Premier pas (5 min)\n\nÉcrivez ici.\n',
  pdf: null,
  published: false,
};
