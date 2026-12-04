import { useMemo, type CSSProperties } from 'react';
import type { Decor } from '../../data/galleryData';

/* =====================================================================
   Ambiance visuelle d'une salle : particules animees selon le decor
   (poussiere doree, bulles, feuilles, etoiles, pixels, etincelles...)
   et halo de lumiere de la couleur d'accent. Purement decoratif.
   ===================================================================== */

const KIND: Record<Decor, string> = {
  skylight: 'dust',
  grid: 'dust',
  shelves: 'pages',
  pixels: 'pixels',
  circuit: 'data',
  leaves: 'leaves',
  waves: 'bubbles',
  neon: 'lasers',
  plasma: 'sparks',
  stars: 'stars',
  cells: 'bubbles',
};

export function RoomAmbience({ decor, accent, width }: { decor: Decor; accent: string; width: number }) {
  const kind = KIND[decor];
  const parts = useMemo(() => {
    let seed = decor.length * 97 + 13;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    return Array.from({ length: 34 }, () => ({
      x: rand() * width,
      y: 40 + rand() * 600,
      size: 0.6 + rand() * 1.2,
      delay: -rand() * 12,
      dur: 6 + rand() * 9,
    }));
  }, [decor, width]);

  return (
    <div className={`room-ambience room-ambience--${kind}`} style={{ width, '--amb-accent': accent } as CSSProperties} aria-hidden="true">
      <span className="room-ambience__halo" />
      {parts.map((p, i) => (
        <span
          key={i}
          className="room-ambience__p"
          style={{ left: p.x, top: p.y, '--s': p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` } as CSSProperties}
        />
      ))}
    </div>
  );
}
