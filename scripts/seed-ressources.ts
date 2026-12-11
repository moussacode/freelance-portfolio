/**
 * Import de la première ressource : le guide de l'atelier « Crée ton premier SaaS avec l'IA ».
 *
 *   npm run seed:ressources                              → aperçu, n'écrit rien
 *   npm run seed:ressources -- --write                   → crée la ressource (publiée)
 *   npm run seed:ressources -- --write --pdf <fichier>   → et envoie le PDF dans son dossier
 *
 * - Lancé à la main, en local (`node --env-file=.env`), hors du bundle Next. Lit SUPABASE_SECRET_KEY.
 * - Peut être relancé : si la ressource existe déjà (même slug), rien n'est écrasé ; seul un PDF
 *   absent est ajouté. Les modifications faites dans l'admin sont toujours gardées.
 * - Texte : scripts/ressources/premier-saas-ia.md, transcrit du PDF de l'atelier.
 * - Logos partenaires : aucun pour l'instant (le logo MoussaCode s'affiche toujours) ; à ajouter dans l'admin.
 */
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const write = process.argv.includes('--write');
const pdfArg = process.argv.indexOf('--pdf');
const pdfFile = pdfArg > 0 ? process.argv[pdfArg + 1] : null;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error('NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont requis (fichier .env).');
  process.exit(1);
}
if (secret.startsWith('sb_publishable_')) {
  console.error('SUPABASE_SECRET_KEY contient une clé publique : il faut la clé secrète (sb_secret_…).');
  process.exit(1);
}

const BUCKET = 'freelance-ressources';
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const content = readFileSync(new URL('./ressources/premier-saas-ia.md', import.meta.url), 'utf8');

const ressource = {
  slug: 'premier-saas-ia',
  title: 'Crée ton premier SaaS avec l’IA',
  title_accent: 'premier SaaS',
  description:
    'Ce guide te suit pendant tout l’atelier. Garde-le ouvert sur ton téléphone : à chaque étape, tu sais quoi faire, et si tu bloques, la réponse est dans la section « Si tu bloques ».',
  tag: 'Atelier pratique',
  quand: 'Samedi 12 décembre 2026, 10h–13h',
  ou: 'Fabrique Simplon, Cité Keur Gorgui, Dakar',
  anime_par: 'Ali Mchangama Moussa et Abdoulaye DIALLO',
  logos: [] as string[],
  content_md: content,
  published: true,
};

function readPdf(file: string): Uint8Array {
  const bytes = new Uint8Array(readFileSync(file));
  if (String.fromCharCode(...bytes.subarray(0, 5)) !== '%PDF-') throw new Error(`${file} n'est pas un PDF.`);
  if (bytes.byteLength > 10 * 1024 * 1024) throw new Error(`${file} dépasse 10 Mo.`);
  return bytes;
}

const { data: existing, error: readError } = await db
  .from('freelance_ressources')
  .select('id,pdf_path')
  .eq('slug', ressource.slug)
  .maybeSingle();
if (readError) {
  console.error(`Lecture impossible (${readError.code}) : exécutez d'abord supabase/freelance-ressources.sql.`);
  process.exit(1);
}

const id: string = existing?.id ?? randomUUID();
const pdf = pdfFile ? readPdf(pdfFile) : null;
const pdfPath = `${id}/guide-premier-saas-ia.pdf`;

console.log(existing ? `La ressource « ${ressource.slug} » existe déjà : elle n'est pas modifiée.` : `À créer : « ${ressource.title} » (publiée), ${content.length} caractères.`);
if (pdf) console.log(existing?.pdf_path ? 'PDF déjà présent : gardé.' : `PDF à envoyer : ${pdfPath} (${Math.round(pdf.byteLength / 1024)} Ko).`);

if (!write) {
  console.log('\nAperçu seulement. Ajoutez --write pour écrire.');
  process.exit(0);
}

let uploaded = false;
if (pdf && !existing?.pdf_path) {
  const { error } = await db.storage.from(BUCKET).upload(pdfPath, pdf, {
    contentType: 'application/pdf',
    cacheControl: '31536000',
    upsert: true,
  });
  if (error) {
    console.error(`Envoi du PDF impossible : ${error.message}`);
    process.exit(1);
  }
  uploaded = true;
}

if (!existing) {
  const { error } = await db.from('freelance_ressources').insert({ id, ...ressource, pdf_path: uploaded ? pdfPath : null });
  if (error) {
    if (uploaded) await db.storage.from(BUCKET).remove([pdfPath]);
    console.error(`Création impossible : ${error.message}`);
    process.exit(1);
  }
  console.log(`Créée : /ressources/${ressource.slug}`);
} else if (uploaded) {
  const { error } = await db.from('freelance_ressources').update({ pdf_path: pdfPath }).eq('id', id);
  if (error) {
    await db.storage.from(BUCKET).remove([pdfPath]);
    console.error(`Ajout du PDF impossible : ${error.message}`);
    process.exit(1);
  }
  console.log('PDF ajouté.');
}
console.log('Terminé. Le site se met à jour au plus tard dans l’heure (ou tout de suite après un enregistrement dans l’admin).');
