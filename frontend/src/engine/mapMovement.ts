/* =====================================================================
   Moteur de deplacement de Popo sur la map du musee.
   Fonctions pures : aucune dependance au DOM ni a React.

   Le sol est un plan vu de face : x va de gauche a droite, y va du
   fond (pied du mur) vers l'avant de la scene. Chaque obstacle est une
   boite alignee sur les axes (AABB) posee sur ce plan.
   ===================================================================== */

export interface Vec {
  x: number;
  y: number;
}

export interface Box {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

export interface Hotspot {
  id: string;
  x: number;
  y: number;
  /** Portee horizontale de l'interaction */
  rangeX: number;
  /** Portee en profondeur de l'interaction */
  rangeY: number;
}

/** Demi-largeur et demi-profondeur de l'empreinte de Popo au sol */
export const FOOTPRINT = { hx: 24, hy: 9 };

/** Vitesse en unites monde par seconde ; la profondeur est plus lente pour l'effet de perspective */
export const SPEED = 340;
export const DEPTH_FACTOR = 0.62;

const footprint = (p: Vec): Box => ({
  x1: p.x - FOOTPRINT.hx,
  x2: p.x + FOOTPRINT.hx,
  y1: p.y - FOOTPRINT.hy,
  y2: p.y + FOOTPRINT.hy,
});

export const overlaps = (a: Box, b: Box): boolean =>
  a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

const blocked = (p: Vec, obstacles: Box[]): boolean => {
  const f = footprint(p);
  return obstacles.some((o) => overlaps(f, o));
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Avance d'un pas. Les axes sont resolus separement pour que Popo glisse
 * le long d'un socle au lieu de s'y coller.
 */
export function step(pos: Vec, dir: Vec, dt: number, bounds: Box, obstacles: Box[]): Vec {
  const len = Math.hypot(dir.x, dir.y);
  if (len === 0 || dt <= 0) return pos;
  const vx = (dir.x / len) * SPEED * dt;
  const vy = (dir.y / len) * SPEED * DEPTH_FACTOR * dt;

  let next: Vec = { x: clamp(pos.x + vx, bounds.x1, bounds.x2), y: pos.y };
  if (blocked(next, obstacles)) next = { ...pos };
  const tryY: Vec = { x: next.x, y: clamp(next.y + vy, bounds.y1, bounds.y2) };
  if (!blocked(tryY, obstacles)) next = tryY;
  return next;
}

/** Direction vers une cible, ou null une fois arrive. */
export function directionTo(pos: Vec, target: Vec, tolerance = 6): Vec | null {
  const dx = target.x - pos.x;
  const dy = (target.y - pos.y) / DEPTH_FACTOR;
  if (Math.abs(dx) <= tolerance && Math.abs(dy) <= tolerance) return null;
  return { x: Math.abs(dx) <= tolerance ? 0 : dx, y: Math.abs(dy) <= tolerance ? 0 : dy };
}

/** Point d'interet le plus proche a portee, ou null. */
export function nearestHotspot(pos: Vec, hotspots: Hotspot[]): Hotspot | null {
  let best: Hotspot | null = null;
  let bestDist = Infinity;
  for (const h of hotspots) {
    const dx = Math.abs(pos.x - h.x);
    const dy = Math.abs(pos.y - h.y);
    if (dx > h.rangeX || dy > h.rangeY) continue;
    const d = dx / h.rangeX + dy / h.rangeY;
    if (d < bestDist) {
      best = h;
      bestDist = d;
    }
  }
  return best;
}

/** Echelle d'affichage selon la profondeur : plus Popo avance, plus il grandit. */
export function depthScale(y: number, bounds: Box): number {
  const t = (y - bounds.y1) / Math.max(1, bounds.y2 - bounds.y1);
  return 0.78 + t * 0.42;
}

/** Position de camera horizontale, bornee aux murs de la salle. */
export function cameraX(focusX: number, worldWidth: number, viewWidth: number): number {
  if (worldWidth <= viewWidth) return (worldWidth - viewWidth) / 2;
  return clamp(focusX - viewWidth / 2, 0, worldWidth - viewWidth);
}
