import { z } from 'zod';
import { IMAGE_NAME, PDF_NAME } from './files';

/** Valeurs du formulaire d'une ressource (les fichiers sont désignés par leur nom dans le dossier de la ressource). */
export const ressourceFormSchema = z
  .object({
    slug: z
      .string()
      .min(1, 'L’adresse est obligatoire.')
      .max(80, '80 caractères au plus.')
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Minuscules, chiffres et tirets uniquement (ex. premier-saas-ia).')
      .refine((s) => s !== 'apercu', 'Cette adresse est réservée.'),
    title: z.string().trim().min(1, 'Le titre est obligatoire.').max(140, '140 caractères au plus.'),
    title_accent: z.string().trim().max(140, '140 caractères au plus.'),
    description: z.string().trim().min(1, 'La description est obligatoire.').max(300, '300 caractères au plus.'),
    tag: z.string().trim().min(1, 'La pastille est obligatoire.').max(40, '40 caractères au plus.'),
    quand: z.string().trim().max(160, '160 caractères au plus.'),
    ou: z.string().trim().max(160, '160 caractères au plus.'),
    anime_par: z.string().trim().max(160, '160 caractères au plus.'),
    logos: z.array(z.string().regex(IMAGE_NAME)).max(8, '8 logos au plus.'),
    content_md: z.string().max(200_000, 'Texte trop long.'),
    pdf: z.string().regex(PDF_NAME).nullable(),
    published: z.boolean(),
  })
  .refine((v) => !v.title_accent || v.title.includes(v.title_accent), {
    path: ['title_accent'],
    message: 'Ce passage doit apparaître tel quel dans le titre.',
  });

export type RessourceForm = z.infer<typeof ressourceFormSchema>;
