-- =====================================================================
-- MoussaCode · Site freelance · Rubrique « Ressources » (articles-guides en Markdown)
-- À coller dans Supabase > SQL Editor > New query, puis "Run", APRÈS freelance-admin-3.sql.
-- Le script peut être relancé : il ne casse rien s'il a déjà tourné.
--
-- Même projet Supabase que le portfolio : table, bucket et policies préfixés « freelance ».
-- Réutilise public.is_admin() et public.set_updated_at() (créés par supabase-admin.sql).
-- =====================================================================

do $$
begin
  if to_regprocedure('public.is_admin()') is null
     or to_regprocedure('public.set_updated_at()') is null then
    raise exception 'Lance d''abord supabase-admin.sql (is_admin, set_updated_at manquants).';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 1. Table des ressources
--    logos    : chemins dans le bucket freelance-ressources, dans l'ordre d'affichage
--               (« <id>/logo-simplon-senegal.png »). L'adresse publique est construite à la lecture.
--    pdf_path : chemin du PDF dans le même bucket, ou null.
--    title_accent : morceau du titre affiché en teal ; doit apparaître tel quel dans le titre.
--    « apercu » est réservé (adresse interne de l'aperçu admin).
-- ---------------------------------------------------------------------
create table if not exists public.freelance_ressources (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique
                check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80 and slug <> 'apercu'),
  title         text not null check (char_length(title) between 1 and 140),
  title_accent  text check (title_accent is null or (char_length(title_accent) between 1 and 140
                            and position(title_accent in title) > 0)),
  description   text not null check (char_length(description) between 1 and 300),
  tag           text not null check (char_length(tag) between 1 and 40),
  quand         text check (quand is null or char_length(quand) between 1 and 160),
  ou            text check (ou is null or char_length(ou) between 1 and 160),
  anime_par     text check (anime_par is null or char_length(anime_par) between 1 and 160),
  logos         text[] not null default '{}' check (cardinality(logos) <= 8),
  content_md    text not null default '' check (char_length(content_md) <= 200000),
  pdf_path      text check (pdf_path is null or pdf_path ~ '^[0-9a-f-]{36}/[a-z0-9-]+\.pdf$'),
  published     boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists freelance_ressources_published_idx
  on public.freelance_ressources (published, published_at desc);

drop trigger if exists freelance_ressources_updated_at on public.freelance_ressources;
create trigger freelance_ressources_updated_at before update on public.freelance_ressources
  for each row execute function public.set_updated_at();

-- Date de publication : posée à la première publication, gardée ensuite (même si on dépublie).
create or replace function public.freelance_ressources_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists freelance_ressources_published_at on public.freelance_ressources;
create trigger freelance_ressources_published_at before insert or update on public.freelance_ressources
  for each row execute function public.freelance_ressources_published_at();

-- RLS : les visiteurs ne lisent que les ressources publiées ; l'admin lit et écrit tout.
alter table public.freelance_ressources enable row level security;
drop policy if exists "Freelance : ressources publiées pour tous" on public.freelance_ressources;
create policy "Freelance : ressources publiées pour tous" on public.freelance_ressources
  for select to anon, authenticated using (published = true);
drop policy if exists "Freelance : admin gère les ressources" on public.freelance_ressources;
create policy "Freelance : admin gère les ressources" on public.freelance_ressources
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- 2. Stockage : bucket freelance-ressources (logos, images d'article, PDF)
--    Lecture publique par adresse (bucket public), écriture réservée à l'admin.
--    PNG, JPEG, WebP, PDF ; 10 Mo maximum. Jamais de SVG (il peut contenir du script).
--    Rangement : un dossier par ressource, « <id de la ressource>/<fichier> ».
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('freelance-ressources', 'freelance-ressources', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Freelance : admin voit les fichiers des ressources" on storage.objects;
create policy "Freelance : admin voit les fichiers des ressources" on storage.objects
  for select to authenticated
  using (bucket_id = 'freelance-ressources' and (select public.is_admin()));
drop policy if exists "Freelance : admin ajoute des fichiers aux ressources" on storage.objects;
create policy "Freelance : admin ajoute des fichiers aux ressources" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'freelance-ressources' and (select public.is_admin()));
drop policy if exists "Freelance : admin modifie les fichiers des ressources" on storage.objects;
create policy "Freelance : admin modifie les fichiers des ressources" on storage.objects
  for update to authenticated
  using (bucket_id = 'freelance-ressources' and (select public.is_admin()))
  with check (bucket_id = 'freelance-ressources' and (select public.is_admin()));
drop policy if exists "Freelance : admin supprime les fichiers des ressources" on storage.objects;
create policy "Freelance : admin supprime les fichiers des ressources" on storage.objects
  for delete to authenticated
  using (bucket_id = 'freelance-ressources' and (select public.is_admin()));

-- ---------------------------------------------------------------------
-- 3. Accès API (« Grant API access automatically » est décoché) ; RLS décide ensuite.
-- ---------------------------------------------------------------------
grant select on public.freelance_ressources to anon, authenticated;
grant insert, update, delete on public.freelance_ressources to authenticated;
grant all on public.freelance_ressources to service_role;

notify pgrst, 'reload schema';
