import QRCode from 'qrcode';
import { LOGO_MARK_PATH } from '@/components/Logo';

/**
 * QR code en SVG, avec le logo MoussaCode au centre.
 * - Correction d'erreur maximale (H, 30 %) : le logo masque environ 5 % du code, qui reste lisible.
 * - Modules encre sur fond blanc (meilleur contraste à l'impression), logo teal, marge de 4 modules.
 * - Les modules sous le logo ne sont pas dessinés (zone blanche nette autour du logo).
 */
const INK = '#0B1F2A';
const TEAL = '#006989';
const QUIET = 4;
const LOGO_W = 1560;
const LOGO_H = 1598;

export function qrSvg(text: string, withLogo = true): string {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'H' });
  const n = modules.size;
  const total = n + QUIET * 2;

  // Zone réservée au logo : un carré centré d'environ 22 % du code, sur des modules entiers.
  let hole = withLogo ? Math.round(n * 0.22) : 0;
  if (hole && hole % 2 !== n % 2) hole += 1; // même parité que n : carré bien centré
  const start = (n - hole) / 2;
  const inHole = (r: number, c: number) => hole > 0 && r >= start && r < start + hole && c >= start && c < start + hole;

  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (modules.data[r * n + c] && !inHole(r, c)) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
    }
  }

  let logo = '';
  if (hole) {
    const x = start + QUIET;
    const pad = hole * 0.14;
    const h = hole - pad * 2;
    const w = (h * LOGO_W) / LOGO_H;
    logo =
      `<rect x="${x}" y="${x}" width="${hole}" height="${hole}" rx="${hole * 0.22}" fill="#FFFFFF"/>` +
      `<svg x="${x + (hole - w) / 2}" y="${x + pad}" width="${w}" height="${h}" viewBox="0 0 ${LOGO_W} ${LOGO_H}">` +
      `<path d="${LOGO_MARK_PATH}" fill="${TEAL}" fill-rule="evenodd"/></svg>`;
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">` +
    `<rect width="${total}" height="${total}" fill="#FFFFFF"/>` +
    `<path d="${d}" fill="${INK}"/>` +
    logo +
    `</svg>`
  );
}

/** SVG → PNG carré de `size` pixels (pour l'impression : 2048 px ≈ 17 cm à 300 dpi). */
export async function svgToPng(svg: string, size: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas indisponible');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, size, size);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG impossible'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Télécharge un fichier créé dans le navigateur. */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
