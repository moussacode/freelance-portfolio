/**
 * Lecture du Markdown des ressources, sans dépendance : partagé par le rendu, l'éditeur et « Ton parcours ».
 *
 * Conventions (voir l'aide-mémoire de l'admin) :
 * - « ## Étape 1 · Trouve un vrai problème (5 min) » → section numérotée ;
 * - « ## Si tu bloques {Aide} » → section sans numéro ; le texte entre accolades est la pastille
 *   (sans accolades : la pastille reprend le début du titre) ;
 * - « :::nom argument » … « ::: » → bloc personnalisé (info, image, logos…).
 */
import { slugify } from '@/lib/slug';

export type Step = { n: number; title: string; duration: string | null; id: string };
export type Heading = { kind: 'step'; step: Step } | { kind: 'section'; title: string; label: string; id: string };

const STEP = /^Étape\s+(\d{1,2})\s*[·:–—-]\s*(.+?)(?:\s*\(([^()]+)\))?\s*$/iu;
const LABEL = /^(.*?)\s*\{([^{}]{1,40})\}\s*$/;

/** Analyse le texte d'un titre ##. */
export function parseHeading(raw: string): Heading {
  const text = raw.trim();
  const step = STEP.exec(text);
  if (step) {
    const n = Number(step[1]);
    return { kind: 'step', step: { n, title: step[2].trim(), duration: step[3]?.trim() ?? null, id: `etape-${n}` } };
  }
  const labelled = LABEL.exec(text);
  const title = labelled ? labelled[1] : text;
  const label = labelled ? labelled[2].trim() : shortLabel(title);
  return { kind: 'section', title, label, id: slugify(title) };
}

/** Pastille déduite du titre : la partie avant « : » ou « , », trois mots au plus. */
export function shortLabel(title: string): string {
  const head = title.split(/\s*[:,?!.]\s*/)[0] || title;
  return head.split(/\s+/).slice(0, 3).join(' ');
}

/** Ligne de bloc de code ``` ou ~~~ (ouverture ou fermeture). */
const FENCE = /^\s{0,3}(```|~~~)/;
const BLOCK_OPEN = /^:::([a-z][a-z0-9-]*)\s*(.*)$/;
const BLOCK_CLOSE = /^:::\s*$/;

export type Segment =
  | { type: 'md'; text: string }
  | { type: 'block'; name: string; arg: string; body: string };

/**
 * Découpe le Markdown en morceaux ordinaires et en blocs « ::: ».
 * Les « ::: » à l'intérieur d'un bloc de code ne comptent pas.
 * `singleLine` : noms de blocs qui tiennent sur leur ligne (« :::image fichier | légende ») ;
 * un « ::: » fermant juste après est accepté et ignoré.
 */
export function splitSegments(md: string, singleLine: ReadonlySet<string>): Segment[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: Segment[] = [];
  let buffer: string[] = [];
  let fence: string | null = null;
  const flush = () => {
    if (buffer.some((l) => l.trim())) out.push({ type: 'md', text: buffer.join('\n') });
    buffer = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const f = FENCE.exec(line);
    if (f) {
      if (!fence) fence = f[1];
      else if (f[1] === fence) fence = null;
      buffer.push(line);
      continue;
    }
    const open = fence ? null : BLOCK_OPEN.exec(line);
    if (!open) {
      buffer.push(line);
      continue;
    }
    flush();
    const [, name, arg] = open;
    if (singleLine.has(name)) {
      out.push({ type: 'block', name, arg: arg.trim(), body: '' });
      if (BLOCK_CLOSE.test(lines[i + 1] ?? '')) i++;
      continue;
    }
    const body: string[] = [];
    let j = i + 1;
    let innerFence: string | null = null;
    for (; j < lines.length; j++) {
      const ff = FENCE.exec(lines[j]);
      if (ff) innerFence = innerFence ? (ff[1] === innerFence ? null : innerFence) : ff[1];
      if (!innerFence && BLOCK_CLOSE.test(lines[j])) break;
      body.push(lines[j]);
    }
    out.push({ type: 'block', name, arg: arg.trim(), body: body.join('\n') });
    i = j; // saute la ligne « ::: » (ou la fin du texte si le bloc n'est pas fermé)
  }
  flush();
  return out;
}

/** Titres « ## Étape N · … » du texte (hors blocs de code), pour « Ton parcours ». */
export function extractSteps(md: string): Step[] {
  const steps: Step[] = [];
  let fence: string | null = null;
  for (const line of md.replace(/\r\n?/g, '\n').split('\n')) {
    const f = FENCE.exec(line);
    if (f) {
      fence = fence ? (f[1] === fence ? null : fence) : f[1];
      continue;
    }
    if (fence) continue;
    const h = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (!h) continue;
    const heading = parseHeading(h[1]);
    if (heading.kind === 'step') steps.push(heading.step);
  }
  return steps;
}

/** Ligne d'un bloc « À COPIER » entièrement en majuscules (« BUT », « HORS PÉRIMÈTRE ») : petit libellé ambre. */
export const isCapsLabel = (line: string) => {
  const t = line.trim();
  return t.length > 1 && t.length <= 40 && /\p{Lu}/u.test(t) && !/\p{Ll}/u.test(t) && /^[\p{Lu}\s'’-]+$/u.test(t);
};

/** Petite empreinte stable d'un texte (clé des cases à cocher dans le navigateur). */
export function hashText(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
