import 'server-only';
import { cache } from 'react';
import { z } from 'zod';
import { supabaseConfigured } from '@/lib/env';
import { RESSOURCES_TAG } from '@/lib/cache-tags';
import { PUBLIC_TIMEOUT_MS, publicClient } from '@/lib/supabase/public';
import { RESSOURCE_COLUMNS, type RessourceRow } from './model';

/**
 * Lectures publiques des ressources : clé publique, sans session, RLS → seulement published = true.
 * Mises en cache sous RESSOURCES_TAG (vidé par l'admin à chaque enregistrement).
 * En cas d'échec : au build et en développement → liste vide ; en production → l'erreur remonte
 * et Next garde la dernière version en cache (même règle que lib/content.ts).
 */

const row = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  title_accent: z.string().nullable(),
  description: z.string(),
  tag: z.string(),
  quand: z.string().nullable(),
  ou: z.string().nullable(),
  anime_par: z.string().nullable(),
  logos: z.array(z.string()),
  content_md: z.string(),
  pdf_path: z.string().nullable(),
  published: z.boolean(),
  published_at: z.string().nullable(),
  updated_at: z.string(),
});

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`délai de ${ms} ms dépassé`)), ms);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
}

async function guarded<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  if (!supabaseConfigured) return fallback;
  try {
    return await withTimeout(load(), PUBLIC_TIMEOUT_MS);
  } catch (error) {
    const building = process.env.NEXT_PHASE === 'phase-production-build';
    if (building || process.env.NODE_ENV !== 'production') {
      console.warn(`[ressources] Supabase indisponible : ${String(error)}`);
      return fallback;
    }
    throw error;
  }
}

/** Ressources publiées, la plus récente en premier. */
export const listPublished = cache(() =>
  guarded(async (): Promise<RessourceRow[]> => {
    const { data, error } = await publicClient(RESSOURCES_TAG)
      .from('freelance_ressources')
      .select(RESSOURCE_COLUMNS)
      .eq('published', true)
      .order('published_at', { ascending: false });
    if (error) throw new Error(`${error.code ?? ''} ${error.message}`);
    return z.array(row).parse(data);
  }, []),
);

/** Une ressource publiée, ou null. */
export const getPublished = cache((slug: string) =>
  guarded(async (): Promise<RessourceRow | null> => {
    const { data, error } = await publicClient(RESSOURCES_TAG)
      .from('freelance_ressources')
      .select(RESSOURCE_COLUMNS)
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle();
    if (error) throw new Error(`${error.code ?? ''} ${error.message}`);
    return data ? row.parse(data) : null;
  }, null),
);
