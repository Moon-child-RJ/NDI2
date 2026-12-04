import { useRef, useState } from 'react';
import type { PenguinConfig } from '../../types/museum';
import { PenguinGuide } from '../visual-novel/PenguinGuide';
import { Icon } from '../common/Icon';
import { BrandQrCode, BRAND_NAVY, useDataUrl } from './BrandQrCode';
import './brandak.css';

/* =====================================================================
   Defi Brandak : carte de profil de Popo, d'apres le gabarit "card
   profile" du pack (carte bleu marine, nom, badge de role, QR code,
   portrait, logo et adresse du site). Le portrait est celui de Popo,
   avec la tenue choisie par le visiteur. Exportable en PNG.
   ===================================================================== */

/** Adresse publique du site : VITE_PUBLIC_URL, sinon l'origine si elle n'est pas locale, sinon le site de l'evenement. */
const EVENT_URL = 'https://www.nuitdelinfo.com';
function publicUrl(): string {
  const configured = (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/$/, '');
  if (typeof window === 'undefined') return EVENT_URL;
  const { origin, hostname } = window.location;
  const local = hostname === 'localhost' || hostname.endsWith('.localhost') || /^(127\.|10\.|192\.168\.|0\.0\.0\.0|\[::1\])/.test(hostname);
  return local ? EVENT_URL : origin;
}

const W = 1080;
const H = 1350;
const CARD = { x: 110, y: 120, w: 860, h: 1110 };

export function PopoProfileCard({ penguin }: { penguin: PenguinConfig }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [exporting, setExporting] = useState(false);
  const appIcon = useDataUrl('/brand/app-icon-192.png');
  const origin = publicUrl();
  const host = origin.replace(/^https?:\/\/(www\.)?/, '');

  const exportPng = async () => {
    const node = svgRef.current;
    if (!node) return;
    setExporting(true);
    try {
      const clone = node.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(W));
      clone.setAttribute('height', String(H));
      const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Rendu SVG impossible'));
        img.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      canvas.getContext('2d')?.drawImage(img, 0, 0, W, H);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'carte-popo-boss-time.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="popo-card">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="popo-card__svg" role="img" aria-label="Carte de présentation de Popo, guide conservateur de Boss Time">
        <defs>
          <clipPath id="popo-card-clip">
            <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx="44" />
          </clipPath>
          <clipPath id="popo-card-photo">
            <rect x="174" y="504" width="732" height="572" rx="28" />
          </clipPath>
          <linearGradient id="popo-card-photo-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c3ccdc" />
            <stop offset="1" stopColor="#a6b1c6" />
          </linearGradient>
          <radialGradient id="popo-card-spot" cx="0.5" cy="0.35" r="0.6">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Carte arriere inclinee */}
        <rect x={CARD.x + 40} y={CARD.y + 50} width={CARD.w} height={CARD.h} rx="44" fill="#b3b9c9" transform={`rotate(-2.6 ${CARD.x + CARD.w} ${CARD.y + CARD.h})`} />

        {/* Carte */}
        <g clipPath="url(#popo-card-clip)">
          <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} fill={BRAND_NAVY} />
          <path d={`M585 ${CARD.y} C 640 220, 650 470, 700 504 L ${CARD.x + CARD.w} 590 V ${CARD.y} Z`} fill="#24365f" />
        </g>

        {/* Nom et role */}
        <text x="174" y="244" fontFamily="Inter, -apple-system, Arial, sans-serif" fontSize="92" fontWeight="800" letterSpacing="-3" fill="#ffffff">
          Popo
        </text>
        <rect x="174" y="404" width="296" height="50" rx="25" fill="#ffffff" />
        <text x="322" y="438" textAnchor="middle" fontFamily="Inter, -apple-system, Arial, sans-serif" fontSize="24" fontWeight="600" fill={BRAND_NAVY}>
          Pingouin conservateur
        </text>

        {/* QR code au style du pack */}
        <BrandQrCode text={origin} size={190} x={716} y={184} />

        {/* Portrait */}
        <g clipPath="url(#popo-card-photo)">
          <rect x="174" y="504" width="732" height="572" fill="url(#popo-card-photo-bg)" />
          <rect x="174" y="504" width="732" height="572" fill="url(#popo-card-spot)" />
          <ellipse cx="540" cy="1066" rx="190" ry="26" fill="#000" opacity="0.12" />
          <g transform="translate(340 560)">
            <PenguinGuide config={penguin} expression="proud" size={400} idPrefix="card-popo-" title="Popo" />
          </g>
        </g>

        {/* Pied de carte */}
        <image href={appIcon} x="174" y="1118" width="58" height="58" />
        <text x="248" y="1144" fontFamily="Inter, -apple-system, Arial, sans-serif" fontSize="24" fontWeight="700" fill="#ffffff">
          Boss Time
        </text>
        <text x="248" y="1170" fontFamily="Inter, -apple-system, Arial, sans-serif" fontSize="16" fill="#ffffff" fillOpacity="0.6">
          Nuit de l'Info 2026
        </text>
        <text x="906" y="1158" textAnchor="end" fontFamily="'SF Mono', 'JetBrains Mono', Menlo, monospace" fontSize="24" fill="#ffffff" fillOpacity="0.85">
          {host.length > 28 ? `${host.slice(0, 27)}…` : host}
        </text>
      </svg>

      <button className="btn btn--primary" onClick={exportPng} disabled={exporting}>
        <Icon name="download" size={16} /> {exporting ? 'Génération...' : 'Télécharger la carte'}
      </button>
    </div>
  );
}
