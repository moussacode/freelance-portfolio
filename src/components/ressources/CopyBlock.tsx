'use client';

import { useEffect, useRef, useState } from 'react';
import { isCapsLabel } from '@/lib/ressources/markdown';

/**
 * Bloc « À COPIER » : texte à coller dans une IA, en police normale.
 * Une ligne tout en majuscules (« BUT », « DONNÉES ») devient un petit libellé ambre.
 * « Copier » copie le texte exact et affiche « Copié » pendant 2 secondes.
 */
export function CopyBlock({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Presse-papiers refusé (ancien navigateur, http) : copie par sélection.
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rs-copy">
      <div className="rs-copy__head">
        <span className="rs-copy__pill">À copier</span>
        <button type="button" className="rs-copy__btn" onClick={copy}>
          {copied ? 'Copié' : 'Copier'}
        </button>
      </div>
      <p className="sr" role="status" aria-live="polite">
        {copied ? 'Texte copié' : ''}
      </p>
      <div className="rs-copy__text">
        {text.split('\n').map((line, i) =>
          isCapsLabel(line) ? (
            <span key={i} className="rs-copy__label">
              {line.trim()}
            </span>
          ) : (
            <span key={i} className="rs-copy__line">
              {line || ' '}
            </span>
          ),
        )}
      </div>
    </div>
  );
}
