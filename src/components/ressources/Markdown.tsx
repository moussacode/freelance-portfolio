import type { CSSProperties, ReactNode } from 'react';
import Md, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { hashText, parseHeading, splitSegments } from '@/lib/ressources/markdown';
import type { FileResolver } from '@/lib/ressources/model';
import { CopyBlock } from './CopyBlock';
import { TaskCheckbox } from './TaskCheckbox';

/**
 * Rendu du Markdown d'une ressource. Le design est codé ici une fois ; le Markdown reste simple.
 * Utilisé tel quel par la page publique (serveur) et par l'aperçu de l'éditeur (navigateur).
 *
 * Sécurité : le HTML écrit dans le Markdown est ignoré (skipHtml), l'arbre est nettoyé par rehype-sanitize
 * (schéma GitHub), et les liens javascript:/data: sont retirés par react-markdown. Aucun
 * dangerouslySetInnerHTML : aucun script ne peut venir du texte.
 */

type Ctx = {
  resolveFile: FileResolver;
  /** Préfixe des cases à cocher gardées dans le navigateur (slug de l'article). */
  storageKey: string;
  /** Aperçu de l'admin : signale les fichiers introuvables au lieu de les taire. */
  showMissing: boolean;
};

/* ---------- Blocs « :::nom » : pour en ajouter un, une entrée ici (et une ligne dans l'aide-mémoire) ---------- */

type BlockDef = {
  /** Le bloc tient sur sa ligne : « :::image fichier | légende ». */
  singleLine?: boolean;
  render: (p: { arg: string; body: string; ctx: Ctx }) => ReactNode;
};

const splitPipe = (s: string) => {
  const i = s.indexOf('|');
  return i < 0 ? [s.trim(), ''] : [s.slice(0, i).trim(), s.slice(i + 1).trim()];
};

const blocks: Record<string, BlockDef> = {
  info: {
    render: ({ body, ctx }) => (
      <aside className="rs-info">
        <MarkdownPart md={body} ctx={ctx} />
      </aside>
    ),
  },
  image: {
    singleLine: true,
    render: ({ arg, ctx }) => {
      const [file, caption] = splitPipe(arg);
      const src = ctx.resolveFile(file);
      if (!src) return <Missing ctx={ctx} name={file} />;
      return (
        <figure className="rs-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={caption} loading="lazy" decoding="async" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      );
    },
  },
  logos: {
    render: ({ body, ctx }) => {
      const rows = body
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => splitPipe(l));
      return (
        <ul className="rs-logos">
          {rows.map(([file, name], i) => {
            const src = ctx.resolveFile(file);
            return (
              <li key={`${file}-${i}`}>
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" loading="lazy" decoding="async" />
                ) : (
                  <Missing ctx={ctx} name={file} />
                )}
                {name && <span>{name}</span>}
              </li>
            );
          })}
        </ul>
      );
    },
  },
};

const singleLineBlocks = new Set(Object.entries(blocks).filter(([, b]) => b.singleLine).map(([name]) => name));

function Missing({ ctx, name }: { ctx: Ctx; name: string }) {
  if (!ctx.showMissing) return null;
  return <p className="rs-missing">Fichier introuvable : « {name} ». Ajoutez-le dans « Fichiers », ou corrigez son nom.</p>;
}

/* ---------- Éléments Markdown ---------- */

type HNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HNode[];
};
const textOf = (n?: HNode): string => (!n ? '' : n.type === 'text' ? (n.value ?? '') : (n.children ?? []).map(textOf).join(''));
const hasClass = (n: HNode | undefined, cls: string) => {
  const c = n?.properties?.className;
  return Array.isArray(c) && c.includes(cls);
};

function components(ctx: Ctx): Components {
  return {
    h1: ({ children }) => <h2 className="rs-h3">{children}</h2>,
    h2: ({ node }) => {
      const h = parseHeading(textOf(node as HNode));
      if (h.kind === 'step') {
        const { n, title, duration, id } = h.step;
        return (
          <header className="rs-sec" id={id}>
            <div className="rs-sec__text">
              <p className="tag">
                Étape {n}
                {duration && ` · ${duration}`}
              </p>
              <h2 className="rs-sec__title">{title}</h2>
            </div>
            <span className="rs-sec__num" aria-hidden="true">
              {String(n).padStart(2, '0')}
            </span>
          </header>
        );
      }
      return (
        <header className="rs-sec" id={h.id}>
          <div className="rs-sec__text">
            <p className="tag">{h.label}</p>
            <h2 className="rs-sec__title">{h.title}</h2>
          </div>
        </header>
      );
    },
    h3: ({ children }) => <h3 className="rs-h3">{children}</h3>,
    h4: ({ children }) => <h4 className="rs-h4">{children}</h4>,
    pre: ({ node }) => {
      const text = textOf(node as HNode).replace(/\n$/, '');
      return <CopyBlock text={text} />;
    },
    code: ({ children }) => <code className="rs-code-inline">{children}</code>,
    table: ({ children }) => (
      <div className="rs-table">
        <div className="rs-table__scroll" tabIndex={0} role="region" aria-label="Tableau, défilement horizontal">
          <table>{children}</table>
        </div>
      </div>
    ),
    blockquote: ({ children }) => <blockquote className="rs-quote">{children}</blockquote>,
    ul: ({ node, children }) => (
      <ul className={hasClass(node as HNode, 'contains-task-list') ? 'rs-tasks' : 'rs-ul'}>{children}</ul>
    ),
    ol: ({ children, start }) => (
      <ol className="rs-ol" start={start} style={start ? ({ '--start': start } as CSSProperties) : undefined}>
        {children}
      </ol>
    ),
    li: ({ node, children }) => {
      const n = node as HNode;
      if (!hasClass(n, 'task-list-item')) return <li>{children}</li>;
      const input = (n.children ?? []).find((c) => c.tagName === 'input');
      const checked = Boolean(input?.properties?.checked);
      return (
        <li>
          <TaskCheckbox storageKey={`${ctx.storageKey}:${hashText(textOf(n))}`} defaultChecked={checked}>
            {children}
          </TaskCheckbox>
        </li>
      );
    },
    // La case elle-même est dessinée par TaskCheckbox.
    input: () => null,
    a: ({ href, children }) => {
      const external = typeof href === 'string' && /^https?:\/\//.test(href);
      return (
        <a className="rs-link" href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {children}
          {external && <span className="sr"> (nouvel onglet)</span>}
        </a>
      );
    },
    img: ({ src, alt }) => {
      const raw = typeof src === 'string' ? src : '';
      const url = /^https:\/\//.test(raw) ? raw : ctx.resolveFile(raw);
      if (!url) return <Missing ctx={ctx} name={raw} />;
      // eslint-disable-next-line @next/next/no-img-element
      return <img className="rs-img" src={url} alt={alt ?? ''} loading="lazy" decoding="async" />;
    },
    hr: () => <hr className="rs-hr" />,
  };
}

function MarkdownPart({ md, ctx }: { md: string; ctx: Ctx }) {
  return (
    <Md remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} skipHtml components={components(ctx)}>
      {md}
    </Md>
  );
}

export function Markdown({
  md,
  resolveFile,
  storageKey,
  showMissing = false,
}: {
  md: string;
  resolveFile: FileResolver;
  storageKey: string;
  showMissing?: boolean;
}) {
  const ctx: Ctx = { resolveFile, storageKey, showMissing };
  return (
    <div className="rs-body">
      {splitSegments(md, singleLineBlocks).map((seg, i) => {
        if (seg.type === 'md') return <MarkdownPart key={i} md={seg.text} ctx={ctx} />;
        const def = blocks[seg.name];
        if (def) return <div key={i}>{def.render({ arg: seg.arg, body: seg.body, ctx })}</div>;
        // Bloc inconnu : son contenu s'affiche normalement (et l'aperçu le signale).
        return (
          <div key={i}>
            {showMissing && <p className="rs-missing">Bloc inconnu : « :::{seg.name} ».</p>}
            <MarkdownPart md={seg.body} ctx={ctx} />
          </div>
        );
      })}
    </div>
  );
}
