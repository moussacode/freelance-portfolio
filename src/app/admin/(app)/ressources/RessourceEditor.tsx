'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, FilePlus2, FileText, ImagePlus, Images, Monitor, QrCode, Smartphone, Trash2, X } from 'lucide-react';
import { countChanges } from '@/lib/diff';
import { browserClient } from '@/lib/supabase/browser';
import { slugify } from '@/lib/slug';
import { MAX_IMAGE_BYTES, MAX_PDF_BYTES, detectFile, fileNameFor, isImageName } from '@/lib/ressources/files';
import { RESSOURCE_BUCKET, altFromFileName, formatDate, ressourceFileUrl, type ArticleData } from '@/lib/ressources/model';
import { ressourceFormSchema, type RessourceForm } from '@/lib/ressources/schema';
import type { StoredFile } from '@/lib/ressources/storage';
import { Article } from '@/components/ressources/Article';
import { PageHeader } from '@/components/admin/PageHeader';
import { Field, describe } from '@/components/admin/Field';
import { Switch } from '@/components/admin/Switch';
import { SaveBar } from '@/components/admin/SaveBar';
import { SortableList } from '@/components/admin/SortableList';
import { Dialog } from '@/components/admin/Dialog';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { QrCodeDialog } from '@/components/admin/QrCodeDialog';
import { useToast } from '@/components/admin/Toasts';
import { saveRessource } from './actions';
import { formFromRow } from './shared';

/** Fichier choisi, pas encore envoyé : aperçu local seulement (envoyé au clic sur Enregistrer). */
type Pending = { name: string; file: File; url: string; mime: string; image: boolean };
type Purpose = 'file' | 'logo' | 'pdf';

const cheatSheet: { code: string; result: string }[] = [
  { code: '## Étape 1 · Trouve un vrai problème (5 min)', result: 'Section numérotée : pastille « Étape 1 · 5 min », grand « 01 » ambre' },
  { code: '## Si tu bloques', result: 'Section sans numéro (pastille : début du titre)' },
  { code: '## Si tu bloques {Aide}', result: 'Même chose, pastille choisie : « Aide »' },
  { code: '```\ntexte à copier\n```', result: 'Bloc foncé « À COPIER » avec bouton Copier ; une ligne EN MAJUSCULES devient un libellé ambre' },
  { code: '> texte', result: 'Carte mise en avant' },
  { code: '- [ ] texte', result: 'Case à cocher (gardée dans le navigateur du lecteur)' },
  { code: '1. texte  /  - texte', result: 'Liste numérotée (teal) / à puces' },
  { code: '| A | B |\n|---|---|\n| … | … |', result: 'Tableau (en-tête foncé, défile sur mobile)' },
  { code: ':::info\ntexte\n:::', result: 'Carte d’information' },
  { code: ':::image fichier.png | légende', result: 'Image du dossier, coins arrondis, légende' },
  { code: ':::logos\nfichier.png | Nom\n:::', result: 'Rangée de logos avec leur nom' },
  { code: '[texte](https://…)', result: 'Lien (s’ouvre dans un nouvel onglet)' },
];

export function RessourceEditor({
  id,
  isNew: initiallyNew,
  initial,
  initialFiles,
  publishedAt = null,
}: {
  id: string;
  isNew: boolean;
  initial: RessourceForm;
  initialFiles: StoredFile[];
  publishedAt?: string | null;
}) {
  const toast = useToast();
  const router = useRouter();
  const [isNew, setIsNew] = useState(initiallyNew);
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [savedFiles, setSavedFiles] = useState(initialFiles);
  const [pending, setPending] = useState<Pending[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [slugTouched, setSlugTouched] = useState(!initiallyNew);
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [dialog, setDialog] = useState<'image' | 'logos' | 'qr' | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [published, setPublished] = useState(publishedAt);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const purpose = useRef<Purpose>('file');

  const changes = countChanges(saved, values) + pending.length + removed.length;

  const errors = useMemo(() => {
    if (!showErrors) return serverErrors;
    const parsed = ressourceFormSchema.safeParse(values);
    const map: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) map[issue.path.join('.')] ??= issue.message;
    return { ...serverErrors, ...map };
  }, [showErrors, values, serverErrors]);
  const err = (key: string) => errors[key];

  // Les aperçus locaux sont libérés en quittant la page.
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const set = <K extends keyof RessourceForm>(key: K, value: RessourceForm[K]) => setValues((v) => ({ ...v, [key]: value }));

  /* ---------- Fichiers ---------- */

  const liveNames = useMemo(
    () => [...savedFiles.map((f) => f.name).filter((n) => !removed.includes(n)), ...pending.map((p) => p.name)],
    [savedFiles, removed, pending],
  );
  const fileUrl = useCallback(
    (name: string): string | null => {
      const p = pending.find((f) => f.name === name);
      if (p) return p.url;
      return savedFiles.some((f) => f.name === name) && !removed.includes(name) ? ressourceFileUrl(`${id}/${name}`) : null;
    },
    [pending, savedFiles, removed, id],
  );
  const images = liveNames.filter(isImageName);

  const openPicker = (p: Purpose) => {
    purpose.current = p;
    if (picker.current) {
      picker.current.accept =
        p === 'pdf' ? 'application/pdf' : p === 'logo' ? 'image/png,image/jpeg,image/webp' : 'image/png,image/jpeg,image/webp,application/pdf';
      picker.current.multiple = p === 'file';
      picker.current.click();
    }
  };

  const addFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (picker.current) picker.current.value = '';
    const p = purpose.current;
    const taken = [...liveNames];
    const added: Pending[] = [];
    for (const file of files) {
      const kind = detectFile(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
      if (!kind) {
        toast({ message: `« ${file.name} » : PNG, JPEG, WebP ou PDF uniquement (pas de SVG).`, tone: 'error' });
        continue;
      }
      if ((p === 'pdf' && kind.image) || (p === 'logo' && !kind.image)) {
        toast({ message: `« ${file.name} » : ${p === 'pdf' ? 'un PDF est attendu' : 'une image est attendue'}.`, tone: 'error' });
        continue;
      }
      if (file.size > (kind.image ? MAX_IMAGE_BYTES : MAX_PDF_BYTES)) {
        toast({ message: `« ${file.name} » est trop lourd : ${kind.image ? '3 Mo' : '10 Mo'} maximum.`, tone: 'error' });
        continue;
      }
      const name = fileNameFor(file.name, kind.ext, taken);
      taken.push(name);
      added.push({ name, file, url: URL.createObjectURL(file), mime: kind.mime, image: kind.image });
    }
    if (!added.length) return;
    setPending((list) => [...list, ...added]);
    if (p === 'logo') setValues((v) => ({ ...v, logos: [...v.logos, ...added.map((a) => a.name)].slice(0, 8) }));
    if (p === 'pdf') {
      const previous = values.pdf;
      set('pdf', added[0].name);
      // L'ancien PDF devient inutile : retiré du dossier à l'enregistrement.
      if (previous && previous !== added[0].name) dropFile(previous);
    }
  };

  const dropFile = (name: string) => {
    const p = pending.find((f) => f.name === name);
    if (p) {
      URL.revokeObjectURL(p.url);
      setPending((list) => list.filter((f) => f.name !== name));
    } else setRemoved((list) => (list.includes(name) ? list : [...list, name]));
    setValues((v) => ({ ...v, logos: v.logos.filter((n) => n !== name), pdf: v.pdf === name ? null : v.pdf }));
  };

  const requestDrop = (name: string) => {
    if (values.content_md.includes(name)) setConfirmRemove(name);
    else dropFile(name);
  };

  /* ---------- Markdown : insertion au curseur ---------- */

  const insert = (block: string) => {
    const el = textarea.current;
    const md = values.content_md;
    const start = el?.selectionStart ?? md.length;
    const end = el?.selectionEnd ?? md.length;
    const before = md.slice(0, start);
    const after = md.slice(end);
    const lead = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const tail = after.startsWith('\n') ? '\n' : '\n\n';
    const text = `${lead}${block}${tail}`;
    set('content_md', before + text + after);
    setDialog(null);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.selectionStart = el.selectionEnd = before.length + text.length;
    });
  };

  /* ---------- Enregistrer / Annuler ---------- */

  const save = async () => {
    if (saving || (!changes && !isNew)) return;
    setShowErrors(true);
    setServerErrors({});
    if (!ressourceFormSchema.safeParse(values).success) {
      toast({ message: 'Certains champs sont à corriger avant d’enregistrer.', tone: 'error' });
      return;
    }
    setSaving(true);
    const supabase = browserClient();
    const uploaded: string[] = [];
    const rollback = async () => {
      if (uploaded.length) await supabase.storage.from(RESSOURCE_BUCKET).remove(uploaded.map((n) => `${id}/${n}`));
    };
    try {
      // 1. Envoi des nouveaux fichiers, directement dans le dossier de la ressource (session admin).
      for (const p of pending) {
        const { error } = await supabase.storage
          .from(RESSOURCE_BUCKET)
          .upload(`${id}/${p.name}`, p.file, { contentType: p.mime, cacheControl: '31536000', upsert: true });
        if (error) {
          await rollback();
          toast({ message: `Envoi de « ${p.name} » impossible. Rien n’a été modifié.`, tone: 'error' });
          return;
        }
        uploaded.push(p.name);
      }
      // 2. Vérification et écriture côté serveur.
      const res = await saveRessource({ id, isNew, values, newFiles: uploaded, removedFiles: removed });
      if (!res.ok) {
        await rollback();
        setServerErrors(res.fields ?? {});
        toast({ message: res.error, tone: 'error' });
        return;
      }
      const next = formFromRow(res.row);
      pending.forEach((p) => URL.revokeObjectURL(p.url));
      setPending([]);
      setRemoved([]);
      setSavedFiles(res.files);
      setSaved(next);
      setValues(next);
      setPublished(res.row.published_at);
      setShowErrors(false);
      toast({ message: res.row.published ? 'Enregistré. La page publique est à jour.' : 'Enregistré en brouillon.' });
      if (isNew) {
        setIsNew(false);
        router.replace(`/admin/ressources/${id}`);
      }
    } catch {
      await rollback().catch(() => {});
      toast({ message: 'Enregistrement impossible. Vérifiez la connexion et réessayez.', tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    pending.forEach((p) => URL.revokeObjectURL(p.url));
    setPending([]);
    setRemoved([]);
    setValues(saved);
    setShowErrors(false);
    setServerErrors({});
  };

  /* ---------- Aperçu (mêmes composants que la page publique) ---------- */

  const deferred = useDeferredValue(values);
  const preview: ArticleData = {
    slug: deferred.slug || 'apercu',
    title: deferred.title || 'Titre de la ressource',
    titleAccent: deferred.title_accent || null,
    description: deferred.description || 'Description de la ressource.',
    tag: deferred.tag || 'Pastille',
    quand: deferred.quand || null,
    ou: deferred.ou || null,
    animePar: deferred.anime_par || null,
    logos: deferred.logos.flatMap((n) => {
      const src = fileUrl(n);
      return src ? [{ src, alt: altFromFileName(n) }] : [];
    }),
    contentMd: deferred.content_md,
    pdfUrl: deferred.pdf ? fileUrl(deferred.pdf) : null,
  };

  const textField = (key: 'title' | 'title_accent' | 'tag' | 'quand' | 'ou' | 'anime_par', label: string, hint?: string) => (
    <Field id={`rs-${key}`} label={label} hint={hint} error={err(key)}>
      <input
        {...describe(`rs-${key}`, err(key), Boolean(hint))}
        type="text"
        value={values[key]}
        onChange={(e) => {
          const v = e.target.value;
          setValues((s) => ({ ...s, [key]: v, ...(key === 'title' && !slugTouched ? { slug: slugify(v).slice(0, 80) } : {}) }));
        }}
      />
    </Field>
  );

  return (
    <>
      <PageHeader
        eyebrow={isNew ? 'Ressources · nouvelle' : `Ressources · ${saved.published ? 'publiée' : 'brouillon'}`}
        title={values.title || 'Nouvelle ressource'}
      >
        {isNew ? (
          <span className="adm-help">Enregistrez une première fois pour prévisualiser.</span>
        ) : (
          <>
            <button type="button" className="btn" onClick={() => setDialog('qr')}>
              <QrCode aria-hidden="true" />
              QR code
            </button>
            <a className="btn" href={`/ressources/${saved.slug}?preview=1`} target="_blank" rel="noopener">
              Prévisualiser <ExternalLink aria-hidden="true" />
              <span className="sr"> (version enregistrée, nouvel onglet)</span>
            </a>
            {saved.published && (
              <a className="btn" href={`/ressources/${saved.slug}`} target="_blank" rel="noopener">
                Voir la page <ExternalLink aria-hidden="true" />
                <span className="sr"> (nouvel onglet)</span>
              </a>
            )}
          </>
        )}
      </PageHeader>

      <p className="adm-rs-back">
        <Link className="tlink" href="/admin/ressources">
          Toutes les ressources
        </Link>
      </p>

      <div className="adm-rs-top">
        <section className="adm-panel card" aria-labelledby="rs-article">
          <header className="adm-panel__head">
            <h2 id="rs-article">Article</h2>
            <p className="adm-muted">Titre, sous-titre et adresse de la page.</p>
          </header>
          {textField('title', 'Titre')}
          {textField('title_accent', 'Passage en teal', 'Un morceau du titre, écrit à l’identique (ex. « premier SaaS »). Vide : tout le titre en encre.')}
          <Field
            id="rs-slug"
            label="Adresse"
            error={err('slug')}
            hint={`Page : /ressources/${values.slug || '…'}${saved.published && values.slug !== saved.slug ? ' · attention, l’ancienne adresse ne marchera plus' : ''}`}
          >
            <input
              {...describe('rs-slug', err('slug'), true)}
              type="text"
              inputMode="url"
              autoCapitalize="off"
              spellCheck={false}
              value={values.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
              }}
            />
          </Field>
          <Field id="rs-description" label="Description" error={err('description')} hint="Sous-titre de la page et texte des moteurs de recherche (300 caractères au plus).">
            <textarea
              {...describe('rs-description', err('description'), true)}
              rows={3}
              value={values.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </Field>
          {textField('tag', 'Pastille', 'Ex. « Atelier pratique ».')}
        </section>

        <div className="adm-stack">
          <section className="adm-panel card" aria-labelledby="rs-pub">
            <header className="adm-panel__head">
              <h2 id="rs-pub">Publication</h2>
            </header>
            <div className="adm-toggle">
              <div>
                <p className="adm-toggle__title">Publier</p>
                <p className="adm-help">
                  {values.published
                    ? 'Visible sur /ressources après l’enregistrement.'
                    : 'Brouillon : invisible pour les visiteurs, visible en aperçu.'}
                  {published && ` Publiée pour la première fois le ${formatDate(published)}.`}
                </p>
              </div>
              <Switch checked={values.published} onChange={(v) => set('published', v)} label="Publier la ressource" />
            </div>
          </section>

          <section className="adm-panel card" aria-labelledby="rs-infos">
            <header className="adm-panel__head">
              <h2 id="rs-infos">Carte d’informations</h2>
              <p className="adm-muted">Une ligne vide n’apparaît pas ; tout vide, pas de carte.</p>
            </header>
            {textField('quand', 'Quand')}
            {textField('ou', 'Où')}
            {textField('anime_par', 'Animé par')}
          </section>
        </div>

        <section className="adm-panel card" aria-labelledby="rs-logos">
          <header className="adm-panel__head">
            <h2 id="rs-logos">Logos partenaires</h2>
            <p className="adm-muted">Le logo MoussaCode s’affiche toujours en premier. Glissez pour changer l’ordre.</p>
          </header>
          {values.logos.length > 0 ? (
            <SortableList
              className="adm-rs-logos"
              items={values.logos.map((name) => ({ key: name }))}
              labelOf={(i) => i.key}
              onMove={(from, to) => {
                const next = [...values.logos];
                const [moved] = next.splice(from, 1);
                next.splice(to, 0, moved);
                set('logos', next);
              }}
              renderItem={(item, handle) => (
                <div className="adm-rs-logo card">
                  {handle}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fileUrl(item.key) ?? ''} alt="" />
                  <span className="adm-rs-logo__name">{item.key}</span>
                  <button
                    type="button"
                    className="adm-icon-btn"
                    onClick={() => set('logos', values.logos.filter((n) => n !== item.key))}
                    aria-label={`Retirer le logo « ${item.key} » de l’en-tête`}
                  >
                    <X aria-hidden="true" />
                  </button>
                </div>
              )}
            />
          ) : (
            <p className="adm-help">Aucun logo partenaire pour l’instant.</p>
          )}
          <div className="adm-actions">
            <button type="button" className="btn btn--small" onClick={() => openPicker('logo')} disabled={values.logos.length >= 8}>
              <ImagePlus aria-hidden="true" />
              Ajouter un logo
            </button>
            {images.filter((n) => !values.logos.includes(n)).length > 0 && (
              <select
                className="adm-rs-select"
                aria-label="Ajouter un logo parmi les images déjà ajoutées"
                value=""
                onChange={(e) => e.target.value && set('logos', [...values.logos, e.target.value].slice(0, 8))}
              >
                <option value="">Choisir une image existante…</option>
                {images
                  .filter((n) => !values.logos.includes(n))
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
              </select>
            )}
          </div>
        </section>

        <div className="adm-stack">
          <section className="adm-panel card" aria-labelledby="rs-pdf">
            <header className="adm-panel__head">
              <h2 id="rs-pdf">PDF</h2>
              <p className="adm-muted">Bouton « Télécharger le PDF » en bas de l’article. 10 Mo maximum.</p>
            </header>
            {values.pdf ? (
              <div className="adm-rs-file">
                <FileText aria-hidden="true" />
                <a className="tlink" href={fileUrl(values.pdf) ?? '#'} target="_blank" rel="noopener">
                  {values.pdf}
                </a>
                <button type="button" className="adm-icon-btn" onClick={() => requestDrop(values.pdf!)} aria-label="Retirer le PDF">
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="adm-help">Pas de PDF : le bouton n’apparaît pas.</p>
            )}
            <div className="adm-actions">
              <button type="button" className="btn btn--small" onClick={() => openPicker('pdf')}>
                <FilePlus2 aria-hidden="true" />
                {values.pdf ? 'Remplacer le PDF' : 'Choisir un PDF'}
              </button>
            </div>
          </section>

          <section className="adm-panel card" aria-labelledby="rs-files">
            <header className="adm-panel__head">
              <h2 id="rs-files">Fichiers</h2>
              <p className="adm-muted">Images de l’article (3 Mo, PNG, JPEG ou WebP). Envoyées au moment d’enregistrer.</p>
            </header>
            {liveNames.length > 0 ? (
              <ul className="adm-rs-files">
                {liveNames.map((name) => {
                  const isPending = pending.some((p) => p.name === name);
                  return (
                    <li key={name}>
                      {isImageName(name) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={fileUrl(name) ?? ''} alt="" />
                      ) : (
                        <FileText aria-hidden="true" />
                      )}
                      <span className="adm-rs-files__name">
                        {name}
                        {isPending && <span className="adm-help"> · à envoyer</span>}
                      </span>
                      <button type="button" className="adm-icon-btn" onClick={() => requestDrop(name)} aria-label={`Retirer « ${name} »`}>
                        <Trash2 aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="adm-help">Aucun fichier.</p>
            )}
            <div className="adm-actions">
              <button type="button" className="btn btn--small" onClick={() => openPicker('file')}>
                <ImagePlus aria-hidden="true" />
                Ajouter des fichiers
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* ---------- Contenu : éditeur et aperçu côte à côte ---------- */}
      <section className="adm-rs-content" aria-labelledby="rs-content">
        <div className="adm-row adm-rs-toolbar">
          <h2 id="rs-content" className="adm-subtitle">
            Contenu
          </h2>
          <div className="adm-actions">
            <button type="button" className="btn btn--small" onClick={() => setDialog('image')}>
              <ImagePlus aria-hidden="true" />
              Insérer une image
            </button>
            <button type="button" className="btn btn--small" onClick={() => setDialog('logos')}>
              <Images aria-hidden="true" />
              Insérer des logos
            </button>
            <div className="adm-rs-seg" role="group" aria-label="Largeur de l’aperçu">
              <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>
                <Monitor aria-hidden="true" />
                Ordinateur
              </button>
              <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>
                <Smartphone aria-hidden="true" />
                Mobile 375 px
              </button>
            </div>
          </div>
        </div>

        <div className="adm-rs-split">
          <div className="adm-rs-editor">
            <details className="adm-rs-cheat card" open>
              <summary>Aide-mémoire</summary>
              <dl>
                {cheatSheet.map((c) => (
                  <div key={c.code}>
                    <dt>
                      <code>{c.code}</code>
                    </dt>
                    <dd>{c.result}</dd>
                  </div>
                ))}
              </dl>
            </details>
            <label className="sr" htmlFor="rs-md">
              Texte de l’article, en Markdown
            </label>
            <textarea
              id="rs-md"
              ref={textarea}
              className="adm-rs-md"
              spellCheck
              lang="fr"
              value={values.content_md}
              onChange={(e) => set('content_md', e.target.value)}
              aria-describedby={err('content_md') ? 'rs-md-err' : undefined}
            />
            {err('content_md') && (
              <p id="rs-md-err" className="adm-help">
                {err('content_md')}
              </p>
            )}
          </div>

          <div className="adm-rs-preview" data-mobile={mobile || undefined} aria-label="Aperçu de la page">
            <div className="adm-rs-preview__frame">
              <Article data={preview} resolveFile={fileUrl} showMissing />
            </div>
          </div>
        </div>
      </section>

      <input ref={picker} type="file" hidden onChange={(e) => void addFiles(e.target.files)} />

      <InsertImageDialog
        open={dialog === 'image'}
        images={images}
        urlOf={fileUrl}
        onClose={() => setDialog(null)}
        onAdd={() => openPicker('file')}
        onInsert={(name, caption) => insert(`:::image ${name}${caption ? ` | ${caption}` : ''}`)}
      />
      <InsertLogosDialog
        open={dialog === 'logos'}
        images={images}
        urlOf={fileUrl}
        onClose={() => setDialog(null)}
        onAdd={() => openPicker('file')}
        onInsert={(rows) => insert(`:::logos\n${rows.map((r) => `${r.name} | ${r.label}`).join('\n')}\n:::`)}
      />

      <QrCodeDialog
        open={dialog === 'qr'}
        onClose={() => setDialog(null)}
        path={`/ressources/${saved.slug}`}
        name={saved.slug}
        published={saved.published}
      />

      <ConfirmDialog
        open={confirmRemove !== null}
        title="Retirer ce fichier ?"
        confirmLabel="Retirer"
        danger
        onCancel={() => setConfirmRemove(null)}
        onConfirm={() => {
          if (confirmRemove) dropFile(confirmRemove);
          setConfirmRemove(null);
        }}
      >
        <p>« {confirmRemove} » est encore cité dans le texte : l’image n’apparaîtra plus à cet endroit. Il sera supprimé à l’enregistrement.</p>
      </ConfirmDialog>

      <SaveBar count={isNew ? Math.max(changes, 1) : changes} saving={saving} onCancel={cancel} onSave={() => void save()} />
    </>
  );
}

/* ---------- Fenêtres d'insertion ---------- */

function InsertImageDialog({
  open,
  images,
  urlOf,
  onClose,
  onAdd,
  onInsert,
}: {
  open: boolean;
  images: string[];
  urlOf: (name: string) => string | null;
  onClose: () => void;
  onAdd: () => void;
  onInsert: (name: string, caption: string) => void;
}) {
  const [choice, setChoice] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  useEffect(() => {
    if (open) {
      setChoice(null);
      setCaption('');
    }
  }, [open]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="panel"
      title="Insérer une image"
      description="Choisissez une image du dossier : le bloc :::image est écrit à l’endroit du curseur."
      footer={
        <>
          <button type="button" className="btn" onClick={onAdd}>
            Ajouter une image
          </button>
          <button type="button" className="btn btn--solid" disabled={!choice} onClick={() => choice && onInsert(choice, caption.trim())}>
            Insérer
          </button>
        </>
      }
    >
      {images.length === 0 ? (
        <p className="adm-help">Aucune image : ajoutez-en une.</p>
      ) : (
        <ul className="adm-rs-pick" role="listbox" aria-label="Images">
          {images.map((n) => (
            <li key={n}>
              <button type="button" role="option" aria-selected={choice === n} onClick={() => setChoice(n)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlOf(n) ?? ''} alt="" />
                <span>{n}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Field id="rs-caption" label="Légende (facultative)">
        <input id="rs-caption" type="text" value={caption} onChange={(e) => setCaption(e.target.value)} />
      </Field>
    </Dialog>
  );
}

function InsertLogosDialog({
  open,
  images,
  urlOf,
  onClose,
  onAdd,
  onInsert,
}: {
  open: boolean;
  images: string[];
  urlOf: (name: string) => string | null;
  onClose: () => void;
  onAdd: () => void;
  onInsert: (rows: { name: string; label: string }[]) => void;
}) {
  const [picked, setPicked] = useState<Record<string, string>>({});
  const order = useRef<string[]>([]);
  useEffect(() => {
    if (open) {
      setPicked({});
      order.current = [];
    }
  }, [open]);
  const toggle = (n: string) =>
    setPicked((p) => {
      const next = { ...p };
      if (n in next) {
        delete next[n];
        order.current = order.current.filter((x) => x !== n);
      } else {
        next[n] = altFromFileName(n);
        order.current = [...order.current, n];
      }
      return next;
    });
  const rows = order.current.filter((n) => n in picked).map((n) => ({ name: n, label: picked[n].replace(/\|/g, ' ').trim() }));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="panel"
      title="Insérer des logos"
      description="Cochez les logos dans l’ordre voulu et vérifiez leur nom : le bloc :::logos est écrit à l’endroit du curseur."
      footer={
        <>
          <button type="button" className="btn" onClick={onAdd}>
            Ajouter une image
          </button>
          <button type="button" className="btn btn--solid" disabled={rows.length === 0} onClick={() => onInsert(rows)}>
            Insérer {rows.length > 0 ? `(${rows.length})` : ''}
          </button>
        </>
      }
    >
      {images.length === 0 ? (
        <p className="adm-help">Aucune image : ajoutez-en une.</p>
      ) : (
        <ul className="adm-rs-pick adm-rs-pick--rows">
          {images.map((n) => (
            <li key={n}>
              <label className="adm-rs-pick__check">
                <input type="checkbox" checked={n in picked} onChange={() => toggle(n)} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlOf(n) ?? ''} alt="" />
                <span>{n}</span>
              </label>
              {n in picked && (
                <input
                  type="text"
                  aria-label={`Nom affiché sous « ${n} »`}
                  value={picked[n]}
                  onChange={(e) => setPicked((p) => ({ ...p, [n]: e.target.value }))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
