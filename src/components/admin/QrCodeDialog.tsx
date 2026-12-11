'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { person } from '@/content/site';
import { downloadBlob, qrSvg, svgToPng } from '@/lib/qr';
import { Dialog } from './Dialog';
import { useToast } from './Toasts';

/**
 * QR code d'une page du site, avec le logo MoussaCode au centre.
 * « Source » est ajoutée au lien (?source=atelier) : elle apparaît dans les statistiques Vercel
 * (recopiée en utm_source par components/SiteAnalytics.tsx).
 * Tout est fabriqué dans le navigateur : aucun service extérieur, le QR code n'expire jamais.
 */
export function QrCodeDialog({
  open,
  onClose,
  path,
  name,
  published,
}: {
  open: boolean;
  onClose: () => void;
  /** Chemin de la page, ex. /ressources/premier-saas-ia */
  path: string;
  /** Base du nom de fichier, ex. premier-saas-ia */
  name: string;
  published: boolean;
}) {
  const toast = useToast();
  const [source, setSource] = useState('atelier');
  const [logo, setLogo] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setBusy(false);
  }, [open]);

  const clean = source.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  const url = `${person.site}${path}${clean ? `?source=${clean}` : ''}`;
  const svg = useMemo(() => (open ? qrSvg(url, logo) : ''), [open, url, logo]);
  const file = `qr-${name}${clean ? `-${clean}` : ''}`;

  const png = async () => {
    setBusy(true);
    try {
      downloadBlob(await svgToPng(svg, 2048), `${file}.png`);
    } catch {
      toast({ message: 'Création du PNG impossible. Essayez le SVG.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: 'Lien copié.' });
    } catch {
      toast({ message: 'Copie impossible : sélectionnez le lien à la main.', tone: 'error' });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="panel"
      title="QR code"
      description="Scanné, il ouvre la page. Testez-le avec votre téléphone avant d’imprimer."
      footer={
        <>
          <button type="button" className="btn" onClick={() => downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${file}.svg`)}>
            <Download aria-hidden="true" />
            SVG
          </button>
          <button type="button" className="btn btn--solid" onClick={() => void png()} disabled={busy}>
            <Download aria-hidden="true" />
            PNG (impression)
          </button>
        </>
      }
    >
      <div className="adm-qr">
        {!published && (
          <p className="adm-qr__warn">
            <span className="adm-error__badge" aria-hidden="true" />
            Cette ressource n’est pas publiée : le QR code mènera à une page introuvable tant qu’elle ne l’est pas.
          </p>
        )}
        {svg && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="adm-qr__img" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt={`QR code vers ${url}`} />
        )}
        <div className="field">
          <label htmlFor="qr-source">
            <span>Source</span>
          </label>
          <input
            id="qr-source"
            type="text"
            value={source}
            autoCapitalize="off"
            spellCheck={false}
            aria-describedby="qr-source-help"
            onChange={(e) => setSource(e.target.value)}
          />
          <p id="qr-source-help" className="adm-help">
            D’où viennent les visiteurs, pour les statistiques (atelier, flyer, linkedin…). Vide : lien sans source.
          </p>
        </div>
        <label className="adm-qr__check">
          <input type="checkbox" checked={logo} onChange={(e) => setLogo(e.target.checked)} />
          Logo MoussaCode au centre
        </label>
        <div className="adm-qr__link">
          <code>{url}</code>
          <button type="button" className="tlink" onClick={() => void copy()}>
            Copier le lien
          </button>
        </div>
      </div>
    </Dialog>
  );
}
