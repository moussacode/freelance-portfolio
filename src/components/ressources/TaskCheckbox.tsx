'use client';

import { useEffect, useState, type ReactNode } from 'react';

const PREFIX = 'mc-ressource:';

/** Case à cocher d'une liste « - [ ] » : l'état est gardé dans ce navigateur seulement, sans compte. */
export function TaskCheckbox({
  storageKey,
  defaultChecked,
  children,
}: {
  storageKey: string;
  defaultChecked: boolean;
  children: ReactNode;
}) {
  const [checked, setChecked] = useState(defaultChecked);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFIX + storageKey);
      if (saved !== null) setChecked(saved === '1');
    } catch {
      // Stockage indisponible : la case fonctionne, sans mémoire.
    }
  }, [storageKey]);

  const toggle = (next: boolean) => {
    setChecked(next);
    try {
      localStorage.setItem(PREFIX + storageKey, next ? '1' : '0');
    } catch {
      // idem
    }
  };

  return (
    <label className="rs-task">
      <input type="checkbox" checked={checked} onChange={(e) => toggle(e.target.checked)} />
      <span className="rs-task__box" aria-hidden="true" />
      <span className="rs-task__text">{children}</span>
    </label>
  );
}
