import type { ReactNode } from 'react';
import { LogoMark, LogoWord } from '@/components/Logo';
import { getDict } from '@/content/ui';
import { extractSteps } from '@/lib/ressources/markdown';
import type { ArticleData, FileResolver } from '@/lib/ressources/model';
import { Markdown } from './Markdown';

const t = getDict('fr').ressources;

/** Titre avec son passage en teal (title_accent), comme sur la couverture du PDF. */
export function AccentTitle({ title, accent }: { title: string; accent: string | null }) {
  const at = accent ? title.indexOf(accent) : -1;
  if (!accent || at < 0) return <>{title}</>;
  return (
    <>
      {title.slice(0, at)}
      <span className="accent">{accent}</span>
      {title.slice(at + accent.length)}
    </>
  );
}

/** En-tête de l'article : logos, pastille, titre, description, carte d'informations, parcours, disque ambre. */
export function ArticleHeader({ data }: { data: ArticleData }) {
  const info = [
    { label: t.when, value: data.quand },
    { label: t.where, value: data.ou },
    { label: t.by, value: data.animePar },
  ].filter((r): r is { label: string; value: string } => Boolean(r.value?.trim()));
  const steps = extractSteps(data.contentMd);

  return (
    <header className="rs-head">
      <span className="rs-disc" aria-hidden="true" />
      <ul className="rs-head__logos" aria-label={t.partners}>
        <li className="rs-mc" aria-label="MoussaCode">
          <LogoMark className="rs-mc__mark" />
          <LogoWord className="rs-mc__word" />
        </li>
        {data.logos.map((logo, i) => (
          <li key={`${logo.src}-${i}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo.src} alt={logo.alt} decoding="async" />
          </li>
        ))}
      </ul>

      <p className="tag">{data.tag}</p>
      <h1 className="rs-title">
        <AccentTitle title={data.title} accent={data.titleAccent} />
      </h1>
      <p className="rs-lede">{data.description}</p>

      {info.length > 0 && (
        <dl className="rs-infos">
          {info.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {steps.length > 0 && (
        <nav className="rs-path" aria-labelledby="rs-path-title">
          <p id="rs-path-title" className="rs-path__title">
            {t.path(steps.length)}
          </p>
          <ol>
            {steps.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>
                  <span className="rs-path__n">{String(s.n).padStart(2, '0')}</span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
    </header>
  );
}

/** Article complet. `footer` : bloc de contact (site public) ; absent dans l'aperçu de l'éditeur. */
export function Article({
  data,
  resolveFile,
  showMissing,
  footer,
}: {
  data: ArticleData;
  resolveFile: FileResolver;
  showMissing?: boolean;
  footer?: ReactNode;
}) {
  return (
    <article className="rs">
      <ArticleHeader data={data} />
      <Markdown md={data.contentMd} resolveFile={resolveFile} storageKey={data.slug} showMissing={showMissing} />
      {(data.pdfUrl || footer) && (
        <footer className="rs-end">
          {data.pdfUrl && (
            <a className="btn btn--solid btn--big rs-end__pdf" href={`${data.pdfUrl}?download=${data.slug}.pdf`}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t.pdf}
            </a>
          )}
          {footer}
        </footer>
      )}
    </article>
  );
}
