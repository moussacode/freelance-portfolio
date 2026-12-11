'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, Pencil, Plus, QrCode, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { EmptyState } from '@/components/admin/EmptyState';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { QrCodeDialog } from '@/components/admin/QrCodeDialog';
import { useToast } from '@/components/admin/Toasts';
import { formatDate } from '@/lib/ressources/model';
import { deleteRessource } from './actions';

export type RessourceItem = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

/** Liste des ressources : titre, statut, date ; modifier, voir ou prévisualiser, supprimer (avec confirmation). */
export function RessourcesList({ initial, missingTable }: { initial: RessourceItem[]; missingTable: boolean }) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [toDelete, setToDelete] = useState<RessourceItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<RessourceItem | null>(null);

  const remove = async () => {
    const target = toDelete;
    setToDelete(null);
    if (!target) return;
    setBusy(true);
    try {
      const res = await deleteRessource(target.id);
      if (res.ok) {
        setItems((list) => list.filter((i) => i.id !== target.id));
        toast({ message: `« ${target.title} » supprimée.` });
      } else toast({ message: res.error, tone: 'error' });
    } catch {
      toast({ message: 'Suppression impossible. Vérifiez la connexion et réessayez.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Guides publics, écrits en Markdown" title="Ressources">
        <Link className="btn btn--solid" href="/admin/ressources/nouvelle">
          <Plus aria-hidden="true" />
          Nouvelle ressource
        </Link>
      </PageHeader>

      {missingTable ? (
        <EmptyState
          title="La base n’est pas encore prête"
          text="Exécutez supabase/freelance-ressources.sql dans Supabase (SQL Editor), puis rechargez cette page."
        />
      ) : items.length === 0 ? (
        <EmptyState title="Aucune ressource" text="Écrivez votre premier guide : il reste en brouillon tant que vous ne le publiez pas.">
          <Link className="btn btn--solid" href="/admin/ressources/nouvelle">
            <Plus aria-hidden="true" />
            Nouvelle ressource
          </Link>
        </EmptyState>
      ) : (
        <div className="adm-rs-table card">
          <table>
            <thead>
              <tr>
                <th scope="col">Titre</th>
                <th scope="col">Statut</th>
                <th scope="col">Date</th>
                <th scope="col">
                  <span className="sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} id={r.id}>
                  <td>
                    <Link className="adm-rs-table__title" href={`/admin/ressources/${r.id}`}>
                      {r.title}
                    </Link>
                    <span className="adm-help">/ressources/{r.slug}</span>
                  </td>
                  <td>
                    <span className={`adm-rs-status${r.published ? ' adm-rs-status--on' : ''}`}>
                      {r.published ? 'Publiée' : 'Brouillon'}
                    </span>
                  </td>
                  <td className="adm-small">
                    {r.published && r.published_at ? (
                      <>Publiée le {formatDate(r.published_at)}</>
                    ) : (
                      <>Modifiée le {formatDate(r.updated_at)}</>
                    )}
                  </td>
                  <td>
                    <div className="adm-rs-table__actions">
                      <Link className="adm-icon-btn" href={`/admin/ressources/${r.id}`} aria-label={`Modifier « ${r.title} »`}>
                        <Pencil aria-hidden="true" />
                      </Link>
                      <a
                        className="adm-icon-btn"
                        href={r.published ? `/ressources/${r.slug}` : `/ressources/${r.slug}?preview=1`}
                        target="_blank"
                        rel="noopener"
                        aria-label={`${r.published ? 'Voir' : 'Prévisualiser'} « ${r.title} » (nouvel onglet)`}
                      >
                        <Eye aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        onClick={() => setQr(r)}
                        aria-label={`QR code de « ${r.title} »`}
                      >
                        <QrCode aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        onClick={() => setToDelete(r)}
                        disabled={busy}
                        aria-label={`Supprimer « ${r.title} »`}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <QrCodeDialog
        open={qr !== null}
        onClose={() => setQr(null)}
        path={`/ressources/${qr?.slug ?? ''}`}
        name={qr?.slug ?? 'ressource'}
        published={qr?.published ?? false}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer cette ressource ?"
        confirmLabel="Supprimer"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={() => void remove()}
      >
        <p>
          « {toDelete?.title} » et tous ses fichiers (logos, images, PDF) seront supprimés.
          {toDelete?.published && ' La page publique disparaîtra du site.'} Cette action est définitive.
        </p>
      </ConfirmDialog>
    </>
  );
}
