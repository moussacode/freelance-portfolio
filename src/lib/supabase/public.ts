import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { publicEnv } from '@/lib/env';
import { CONTENT_REVALIDATE, CONTENT_TAG } from '@/lib/cache-tags';

/** Délai maximum des lectures du site public. Au-delà : données de repli ou dernière version en cache. */
export const PUBLIC_TIMEOUT_MS = 3000;

/**
 * Les lectures passent par le cache de données de Next, sous le tag CONTENT_TAG :
 * la page reste statique (ISR) et l'admin la rafraîchit avec revalidateTag / updateTag.
 * Pas d'AbortSignal ici : Next le traite à part pendant les revalidations. Le délai est géré
 * par lib/content.ts.
 */
const cachedFetch =
  (tag: string): typeof fetch =>
  (input, init) =>
    fetch(input, { ...init, cache: 'force-cache', next: { revalidate: CONTENT_REVALIDATE, tags: [tag] } });

const clients = new Map<string, SupabaseClient>();

/**
 * Client du site public : clé publique, aucun cookie, aucune session.
 * Les règles RLS ne laissent lire que le contenu visible.
 * `tag` : tag du cache (contenu de l'accueil par défaut, ou ressources).
 */
export function publicClient(tag: string = CONTENT_TAG): SupabaseClient {
  const existing = clients.get(tag);
  if (existing) return existing;
  const { url, publishableKey } = publicEnv();
  const client = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: cachedFetch(tag) },
  });
  clients.set(tag, client);
  return client;
}
