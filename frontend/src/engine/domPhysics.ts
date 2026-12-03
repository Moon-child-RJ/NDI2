/* =====================================================================
   Moteur physique 2D leger base sur le DOM (defi ESIEA).
   Les vraies balises HTML de la page deviennent des elements de jeu
   grace a Element.getBoundingClientRect() :
   - <h2>, <h3>          : plateformes solides (traversables par dessous)
   - [data-ladder]/aside : echelles (conteneurs verticaux)
   - <button>            : ressorts
   - <p>                 : liberent un Fragment de Memoire au contact
   Logique pure, sans React : testable et reutilisable.
   ===================================================================== */

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type SurfaceKind = 'platform' | 'spring' | 'ladder' | 'memory';

export interface Surface {
  kind: SurfaceKind;
  rect: Rect;
  el: Element;
}

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  onGround: boolean;
  climbing: boolean;
  facing: 1 | -1;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
}

export interface Fragment {
  id: number;
  x: number;
  y: number;
  vy: number;
  born: number;
}

export type PhysicsEvent =
  | { type: 'spring'; el: Element }
  | { type: 'memory'; el: Element; x: number; y: number }
  | { type: 'land' };

export const PHYSICS = {
  gravity: 2300,
  moveSpeed: 280,
  airControl: 0.85,
  jumpVelocity: -860,
  springVelocity: -1350,
  climbSpeed: 220,
  maxFall: 1400,
};

const IGNORE_SELECTOR = '[data-dom-ignore], [data-dom-ignore] *';

function isVisible(r: DOMRect): boolean {
  return r.width > 4 && r.height > 4;
}

/** Releve les surfaces de jeu dans le conteneur (coordonnees relatives au conteneur). */
export function collectSurfaces(container: HTMLElement): Surface[] {
  const origin = container.getBoundingClientRect();
  const toLocal = (r: DOMRect): Rect => ({
    left: r.left - origin.left,
    top: r.top - origin.top,
    right: r.right - origin.left,
    bottom: r.bottom - origin.top,
  });
  const surfaces: Surface[] = [];
  const add = (selector: string, kind: SurfaceKind) => {
    container.querySelectorAll(selector).forEach((el) => {
      if (el.matches(IGNORE_SELECTOR)) return;
      const r = el.getBoundingClientRect();
      if (!isVisible(r)) return;
      surfaces.push({ kind, rect: toLocal(r), el });
    });
  };
  add('h1, h2, h3, .dom-platform', 'platform');
  add('button', 'spring');
  add('[data-ladder], aside', 'ladder');
  add('p', 'memory');
  return surfaces;
}

const overlaps = (a: Rect, b: Rect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

export function bodyRect(b: Body): Rect {
  return { left: b.x, top: b.y, right: b.x + b.w, bottom: b.y + b.h };
}

/**
 * Avance la simulation d'un pas de temps.
 * @param struck ensemble des paragraphes deja percutes (un fragment chacun)
 */
export function stepBody(
  body: Body,
  input: InputState,
  surfaces: Surface[],
  bounds: { width: number; height: number },
  dt: number,
  struck: WeakSet<Element>,
): PhysicsEvent[] {
  const events: PhysicsEvent[] = [];
  const prevBottom = body.y + body.h;

  /* Deplacement horizontal */
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) body.facing = dir as 1 | -1;
  const control = body.onGround || body.climbing ? 1 : PHYSICS.airControl;
  body.vx = dir * PHYSICS.moveSpeed * control;

  /* Echelles */
  const me = bodyRect(body);
  const ladder = surfaces.find((s) => s.kind === 'ladder' && overlaps(me, s.rect));
  if (ladder && (input.up || input.down)) body.climbing = true;
  if (!ladder) body.climbing = false;

  if (body.climbing) {
    body.vy = input.up ? -PHYSICS.climbSpeed : input.down ? PHYSICS.climbSpeed : 0;
    if (input.jump) {
      body.climbing = false;
      body.vy = PHYSICS.jumpVelocity * 0.8;
    }
  } else {
    if (input.jump && body.onGround) {
      body.vy = PHYSICS.jumpVelocity;
      body.onGround = false;
    }
    body.vy = Math.min(PHYSICS.maxFall, body.vy + PHYSICS.gravity * dt);
  }

  body.x += body.vx * dt;
  body.y += body.vy * dt;

  /* Limites du conteneur */
  body.x = Math.max(0, Math.min(bounds.width - body.w, body.x));
  if (body.y < 0) {
    body.y = 0;
    body.vy = Math.max(0, body.vy);
  }

  /* Collisions par le dessus (plateformes a sens unique, ressorts) */
  const wasGrounded = body.onGround;
  body.onGround = false;
  if (body.vy >= 0 && !body.climbing) {
    for (const s of surfaces) {
      if (s.kind !== 'platform' && s.kind !== 'spring') continue;
      const horizontal = body.x + body.w * 0.8 > s.rect.left && body.x + body.w * 0.2 < s.rect.right;
      const crossed = prevBottom <= s.rect.top + 2 && body.y + body.h >= s.rect.top;
      if (horizontal && crossed) {
        body.y = s.rect.top - body.h;
        if (s.kind === 'spring') {
          body.vy = PHYSICS.springVelocity;
          events.push({ type: 'spring', el: s.el });
        } else {
          body.vy = 0;
          body.onGround = true;
        }
        break;
      }
    }
  }

  /* Sol du conteneur */
  if (body.y + body.h >= bounds.height) {
    body.y = bounds.height - body.h;
    body.vy = 0;
    body.onGround = true;
  }
  if (body.onGround && !wasGrounded) events.push({ type: 'land' });

  /* Paragraphes : liberation des Fragments de Memoire */
  const after = bodyRect(body);
  for (const s of surfaces) {
    if (s.kind !== 'memory' || struck.has(s.el)) continue;
    if (overlaps(after, s.rect)) {
      struck.add(s.el);
      events.push({
        type: 'memory',
        el: s.el,
        x: Math.min(Math.max(after.left, s.rect.left + 10), s.rect.right - 20),
        y: s.rect.top - 40,
      });
    }
  }

  return events;
}

/** Fait flotter les fragments et retourne ceux touches par le pingouin. */
export function updateFragments(fragments: Fragment[], body: Body, dt: number): { alive: Fragment[]; collected: Fragment[] } {
  const me = bodyRect(body);
  const alive: Fragment[] = [];
  const collected: Fragment[] = [];
  for (const f of fragments) {
    // Le fragment remonte doucement puis se stabilise au-dessus du paragraphe
    f.vy = Math.min(0, f.vy + 120 * dt);
    f.y += f.vy * dt;
    const r = { left: f.x - 6, top: f.y - 6, right: f.x + 26, bottom: f.y + 26 };
    if (overlaps(me, r)) collected.push(f);
    else alive.push(f);
  }
  return { alive, collected };
}
