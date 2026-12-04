import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { ROOMS, allRoomsVisited } from '../../data/roomsData';
import type { Box, Hotspot } from '../../engine/mapMovement';
import type { PenguinConfig } from '../../types/museum';
import { audioEngine } from '../../services/audioEngine';
import { PenguinGuide } from '../visual-novel/PenguinGuide';
import { Icon } from '../common/Icon';
import { STAGE_H, useWalker } from '../map/useWalker';
import { ElevatorPanel } from '../map/MuseumMap';
import '../map/map.css';
import './rooftop.css';

/* =====================================================================
   Bonus : le toit-terrasse de Boss Time. Il s'ouvre quand les 15 salles
   ont ete visitees. Grande fete de nuit au-dessus de la ville : les
   pingouins du musee dansent sur Bongololo (afro house) joue en boucle,
   Popo peut circuler entre eux, discuter et lancer le show lumiere
   depuis la cabine du DJ.
   ===================================================================== */

const WIDTH = 2600;
const DECK_TOP = 430;
const BOUNDS: Box = { x1: 80, x2: WIDTH - 80, y1: 470, y2: 700 };
const ELEVATOR_X = 220;
const DJ_X = 1450;
const ROOFTOP_SEEN = 'boss-time:rooftop-seen';

interface Dancer {
  name: string;
  x: number;
  y: number;
  config: PenguinConfig;
  move: 'bounce' | 'sway' | 'spin' | 'jump';
  line: string;
}

const DANCERS: Dancer[] = [
  { name: 'Kofi', x: 640, y: 560, move: 'bounce', config: { plumage: '#1c2430', headwear: 'cap2006', accessory: 'none' }, line: "Écoute ce kick rond, quatre temps bien droits : c'est la base de l'afro house." },
  { name: 'Amara', x: 800, y: 670, move: 'sway', config: { plumage: '#5b3a8c', headwear: 'none', accessory: 'ecoscarf' }, line: 'Les congas répondent aux shakers. On dirait une conversation entre deux continents.' },
  { name: 'Tiago', x: 960, y: 600, move: 'jump', config: { plumage: '#0b4f6c', headwear: 'vr2035', accessory: 'holobadge' }, line: "J'ai fait les 15 salles en une soirée. Le labyrinthe laser m'a eu trois fois." },
  { name: 'Nala', x: 1110, y: 610, move: 'spin', config: { plumage: '#7a2e3a', headwear: 'monocle', accessory: 'bowtie' }, line: 'Popo, tu danses enfin ? Le conservateur le plus sérieux du musée !' },
  { name: 'Malik', x: 1260, y: 690, move: 'bounce', config: { plumage: '#2f5a3c', headwear: 'none', accessory: 'none' }, line: "Toute cette musique est créée en direct par le navigateur. Aucun fichier, que des oscillateurs." },
  { name: 'Inès', x: 1640, y: 540, move: 'sway', config: { plumage: '#1d1f2e', headwear: 'none', accessory: 'holobadge' }, line: "D'ici, on voit toute la ville éclairée par l'énergie de la fusion. Pas mal, 2046." },
  { name: 'Zola', x: 1790, y: 660, move: 'jump', config: { plumage: '#8a5a1c', headwear: 'cap2006', accessory: 'ecoscarf' }, line: '122 battements par minute : assez lent pour danser des heures, assez vif pour ne jamais s’arrêter.' },
  { name: 'Sami', x: 1930, y: 570, move: 'spin', config: { plumage: '#3d3d46', headwear: 'vr2035', accessory: 'none' }, line: "On fête quoi ? Les réussites de l'humanité, et ceux qui les ont gardées en mémoire." },
  { name: 'Awa', x: 2080, y: 640, move: 'bounce', config: { plumage: '#a33f6b', headwear: 'none', accessory: 'bowtie' }, line: "Les accords mineurs pincés, c'est ce qui donne ce petit côté mélancolique et joyeux à la fois." },
  { name: 'Yaya', x: 2240, y: 540, move: 'sway', config: { plumage: '#0f3d3a', headwear: 'monocle', accessory: 'ecoscarf' }, line: 'Écoute bien après quelques mesures : la kalimba arrive, et là tout le monde lève les ailes.' },
  { name: 'Lina', x: 2400, y: 640, move: 'jump', config: { plumage: '#4a4f9c', headwear: 'none', accessory: 'none' }, line: "Merci d'avoir sauvé les souvenirs du musée. Sans toi, cette fête n'aurait jamais existé." },
];
const DANCER_HALF = { hx: 26, hy: 10 };

/* Discussions : Popo ouvre, l'invite repond avec sa replique, puis deux echanges de plus */
const TALKS: Record<string, [string, string, string]> = {
  Kofi: ['Kofi ! Tu as gardé la casquette de 2006 ?', 'Toujours ! Et toi, tu as enfin lâché ton monocle pour danser ?', "Jamais. Un conservateur danse avec élégance. Avec un monocle, donc."],
  Amara: ['Amara, ton écharpe est magnifique ce soir.', 'Merci ! Tissée en fibres recyclées, comme on l’a vu dans la salle de la forêt urbaine.', 'Le musée déteint sur tout le monde, on dirait.'],
  Tiago: ['Trois fois, Tiago ? Le labyrinthe est si dur que ça ?', 'Les murs bougent, Popo ! Et le sas qui se ferme au dernier moment...', 'Astuce de conservateur : regarde le rythme des lasers avant de foncer.'],
  Nala: ['Ne te moque pas, Nala. Je danse depuis 2046 en secret.', 'En secret ? Tout le toit te regarde, là.', 'Alors autant leur donner un vrai spectacle.'],
  Malik: ['Malik, tu fais quoi les yeux fermés ?', "J'écoute. Les congas, la basse, la kalimba. Chaque instrument a sa place.", 'Comme les salles du musée : chacune a sa voix, et ensemble ça fait une fête.'],
  Inès: ['Belle vue, Inès. On voit même la tour de la fusion.', "Elle alimente toute la ville depuis des années. Même la sono du DJ !", 'Une étoile en bouteille pour faire danser des pingouins. Le progrès.'],
  Zola: ["Zola, tu n'es jamais fatiguée ?", 'À 122 BPM ? Jamais. C’est le tempo parfait pour danser jusqu’au matin.', "Je note : prévoir des chaises longues pour le conservateur."],
  Sami: ['Sami, tu portes un casque VR à une fête ?', "Je vois la soirée en double : la vraie, et celle de 2006 qu'on a reconstruite au musée.", 'Dis-moi laquelle danse le mieux.'],
  Awa: ['Awa, tu as un faible pour les accords mineurs ?', 'Ils rendent la fête un peu nostalgique. Comme un souvenir qui revient.', 'Un souvenir qui revient... c’est exactement ce qu’on fait ici.'],
  Yaya: ['Yaya, tu attends quoi en regardant le DJ ?', 'Le passage de la kalimba. Écoute bien, il arrive au bout de quelques mesures.', 'Alors je garde mes ailes prêtes.'],
  Lina: ['Lina ! Merci d’être venue.', "C'est moi qui te remercie. Sans toi, les souvenirs du musée auraient disparu.", "Sans les visiteurs, je n'aurais rien sauvé du tout. Allez, on danse !"],
};

const conversationWith = (d: Dancer) => {
  const [open, reply, close] = TALKS[d.name];
  return [
    { text: open, expression: 'happy' as const },
    { text: d.line, speaker: d.name, penguin: d.config, expression: 'happy' as const },
    { text: reply, speaker: d.name, penguin: d.config, expression: 'proud' as const },
    { text: close, expression: 'proud' as const },
  ];
};

const BULB_COLORS = ['#ffd60a', '#ff6b81', '#5ac8fa', '#30d158', '#ff9f0a', '#bf5af2'];

/* Silhouette de la ville : immeubles generes de facon deterministe */
const SKYLINE = (() => {
  const list: { x: number; w: number; h: number; lit: boolean[] }[] = [];
  let x = 0;
  let seed = 7;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  while (x < WIDTH) {
    const w = 70 + Math.floor(rand() * 90);
    const h = 90 + Math.floor(rand() * 200);
    const lit = Array.from({ length: Math.floor(h / 26) * Math.floor(w / 22) }, () => rand() > 0.55);
    list.push({ x, w, h, lit });
    x += w + 6;
  }
  return list;
})();

export function RooftopParty() {
  const { visitor, ui, go, say, notify, adjustLucidity, converse } = useMuseum();
  const talking = ui.guide?.queue !== undefined;
  const [elevatorOpen, setElevatorOpen] = useState(false);
  const [show, setShow] = useState(0);
  const unlocked = allRoomsVisited(visitor.visitedDoors);

  /* Musique et accueil */
  useEffect(() => {
    if (!unlocked) return;
    audioEngine.enterScene({ kind: 'roof' });
    say("Bienvenue sur le toit ! Les 15 salles sont visitées : ce soir, tout le musée danse sur de l'afro house.", 'proud');
    if (!localStorage.getItem(ROOFTOP_SEEN)) {
      localStorage.setItem(ROOFTOP_SEEN, '1');
      notify('Toit-terrasse découvert : la fête des pingouins. Lucidité +10', 'success');
      adjustLucidity(10);
    }
    return () => audioEngine.leaveScene();
    // Lie au cycle de vie du toit uniquement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const obstacles: Box[] = useMemo(
    () => [
      ...DANCERS.map((d) => ({ x1: d.x - DANCER_HALF.hx, x2: d.x + DANCER_HALF.hx, y1: d.y - DANCER_HALF.hy, y2: d.y + DANCER_HALF.hy })),
      { x1: DJ_X - 170, x2: DJ_X + 170, y1: 458, y2: 500 },
    ],
    [],
  );
  const hotspots: Hotspot[] = useMemo(
    () => [
      { id: 'elevator', x: ELEVATOR_X, y: 490, rangeX: 95, rangeY: 50 },
      { id: 'dj', x: DJ_X, y: 525, rangeX: 170, rangeY: 40 },
      ...DANCERS.map((d, i) => ({ id: `dancer-${i}`, x: d.x, y: d.y, rangeX: 70, rangeY: 48 })),
    ],
    [],
  );

  const interact = useCallback(
    (id: string) => {
      if (id === 'elevator') setElevatorOpen(true);
      else if (id === 'dj') {
        audioEngine.playAfroHouse();
        setShow((n) => n + 1);
        say('Le DJ lance le show lumière. Les lasers du toit dessinent les inventions des 15 salles dans le ciel !', 'happy');
      } else if (id.startsWith('dancer-')) {
        const d = DANCERS[Number(id.slice(7))];
        if (d) converse(conversationWith(d));
      }
    },
    [say, converse],
  );

  const paused = elevatorOpen || ui.mapOpen || ui.notebookOpen || ui.customizerOpen;
  const w = useWalker({
    width: WIDTH,
    bounds: BOUNDS,
    obstacles,
    hotspots,
    spawn: { x: ELEVATOR_X, y: 520 },
    paused,
    onInteract: interact,
    autoStart: () => audioEngine.autoStartScene(),
    enterBlocked: talking,
  });

  /* Show lumiere : quelques secondes apres un passage a la cabine */
  const [showOn, setShowOn] = useState(false);
  useEffect(() => {
    if (!show) return;
    setShowOn(true);
    const id = window.setTimeout(() => setShowOn(false), 6000);
    return () => clearTimeout(id);
  }, [show]);

  if (!unlocked) {
    return (
      <div className="view rooftop-locked fade-in">
        <div className="panel rooftop-locked__card">
          <Icon name="lock" size={28} />
          <h1>Le toit est encore fermé</h1>
          <p>Visitez les 15 salles du musée pour ouvrir le toit-terrasse. Une fête vous y attend.</p>
          <p className="mono">
            {ROOMS.filter((r) => visitor.visitedDoors.includes(r.id)).length}/15 salles visitées
          </p>
          <button className="btn btn--primary" onClick={() => go({ name: 'hall' })}>
            Retour au hall
          </button>
        </div>
      </div>
    );
  }

  const near = w.near;
  const promptLabel = (() => {
    if (!near) return null;
    if (near.id === 'elevator') return "Prendre l'ascenseur";
    if (near.id === 'dj') return 'Lancer le show lumière';
    const d = DANCERS[Number(near.id.slice(7))];
    return d ? `Discuter avec ${d.name}` : null;
  })();

  const sceneStyle = { width: WIDTH, height: STAGE_H, transform: `scale(${w.scale}) translateX(${-w.camX}px)` } as CSSProperties;

  return (
    <div ref={w.rootRef} className={`museum-map rooftop ${showOn ? 'is-show' : ''}`} aria-label="Toit-terrasse : la fête des pingouins">
      <div className="map-scene" style={sceneStyle}>
        {/* Ciel de nuit, lune et ville */}
        <div className="rooftop-sky" style={{ height: DECK_TOP }}>
          <span className="rooftop-sky__stars" />
          <span className="rooftop-sky__moon" style={{ left: 1980 }} />
          <span className="rooftop-sky__beams" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} style={{ left: 500 + i * 420, animationDelay: `${i * -0.7}s`, '--beam': BULB_COLORS[i] } as CSSProperties} />
            ))}
          </span>
          <svg className="rooftop-skyline" width={WIDTH} height={300} viewBox={`0 0 ${WIDTH} 300`} aria-hidden="true">
            {SKYLINE.map((b, i) => {
              const cols = Math.floor(b.w / 22);
              return (
                <g key={i}>
                  <rect x={b.x} y={300 - b.h} width={b.w} height={b.h} fill={i % 3 === 0 ? '#121a33' : '#0d1428'} />
                  {b.lit.map((on, j) =>
                    on ? <rect key={j} x={b.x + 8 + (j % cols) * 22} y={300 - b.h + 12 + Math.floor(j / cols) * 26} width="9" height="12" fill="#ffd98a" opacity="0.75" /> : null,
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Terrasse en bois et garde-corps vitre */}
        <div className="rooftop-deck" style={{ top: DECK_TOP, height: STAGE_H - DECK_TOP }} onPointerDown={w.onFloorPointer} />
        <div className="rooftop-rail" style={{ top: DECK_TOP - 46 }} aria-hidden="true" />

        {/* Guirlandes lumineuses */}
        <svg className="rooftop-lights" width={WIDTH} height={200} viewBox={`0 0 ${WIDTH} 200`} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((seg) => {
            const x1 = seg * 440 + 40;
            const x2 = x1 + 440;
            return (
              <g key={seg}>
                <path d={`M${x1} 40 Q ${(x1 + x2) / 2} 150 ${x2} 40`} stroke="#2a2a2a" strokeWidth="2" fill="none" />
                {Array.from({ length: 11 }, (_, k) => {
                  const t = (k + 0.5) / 11;
                  const x = x1 + (x2 - x1) * t;
                  const y = (1 - t) * (1 - t) * 40 + 2 * (1 - t) * t * 150 + t * t * 40;
                  return <circle key={k} className="rooftop-bulb" cx={x} cy={y + 6} r="6" fill={BULB_COLORS[(seg + k) % BULB_COLORS.length]} style={{ animationDelay: `${(k % 4) * 0.25}s` }} />;
                })}
              </g>
            );
          })}
        </svg>

        {/* Ascenseur */}
        <button className={`rooftop-elevator ${near?.id === 'elevator' ? 'is-near' : ''}`} style={{ left: ELEVATOR_X }} onClick={() => w.walkTo('elevator')} aria-label="Ascenseur : redescendre dans le musée">
          <span className="map-elevator__indicator mono">T</span>
          <span className="rooftop-elevator__doors" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>

        {/* Cabine du DJ */}
        <button className={`rooftop-dj ${near?.id === 'dj' ? 'is-near' : ''}`} style={{ left: DJ_X }} onClick={() => w.walkTo('dj')} aria-label="Cabine du DJ : lancer le show lumière">
          <span className="rooftop-dj__screen">
            <span className="eyebrow">En ce moment</span>
            <strong>Bongololo · afro house</strong>
            <span className="rooftop-dj__eq" aria-hidden="true">
              {[...Array(12)].map((_, i) => (
                <span key={i} style={{ animationDelay: `${(i % 5) * -0.12}s` }} />
              ))}
            </span>
          </span>
          <span className="rooftop-dj__dj">
            <PenguinGuide config={{ plumage: '#101418', headwear: 'vr2035', accessory: 'holobadge' }} expression="proud" size={110} idPrefix="dj-" />
          </span>
          <span className="rooftop-dj__desk">
            <span className="rooftop-dj__deck" />
            <span className="rooftop-dj__mixer" />
            <span className="rooftop-dj__deck" />
          </span>
        </button>

        {/* Danseurs */}
        {DANCERS.map((d, i) => (
          <button
            key={d.name}
            className={`rooftop-dancer rooftop-dancer--${d.move} ${near?.id === `dancer-${i}` ? 'is-near' : ''}`}
            style={{ left: d.x, top: d.y, zIndex: Math.round(d.y), '--dance-delay': `${(i % 4) * -0.12}s`, '--dancer-scale': 0.8 + ((d.y - 470) / 230) * 0.4 } as CSSProperties}
            onClick={() => w.walkTo(`dancer-${i}`)}
            aria-label={`Discuter avec ${d.name}`}
          >
            <span className="map-popo__shadow" style={{ '--popo-scale': 1 } as CSSProperties} />
            <span className="rooftop-dancer__sprite">
              <PenguinGuide config={d.config} expression="happy" size={104} idPrefix={`dancer-${i}-`} />
            </span>
            <span className="rooftop-dancer__name">{d.name}</span>
          </button>
        ))}

        {/* Popo */}
        <div
          className={`map-popo ${w.moving ? 'is-walking' : 'is-dancing'}`}
          style={{ left: w.pos.x, top: w.pos.y, zIndex: Math.round(w.pos.y) + 1, '--popo-scale': w.popoScale, '--popo-facing': w.facing } as CSSProperties}
        >
          <span className="map-popo__shadow" />
          <span className="map-popo__sprite">
            <PenguinGuide config={visitor.penguin} expression="happy" size={120} idPrefix="roof-popo-" title="Popo" />
          </span>
        </div>
      </div>

      <div className="map-ui map-ui--info glass">
        <span className="eyebrow">Bonus · Toit-terrasse</span>
        <strong>La fête des pingouins</strong>
      </div>

      {promptLabel && !paused && (
        <button className="map-ui map-ui--prompt glass" onClick={() => near && interact(near.id)}>
          <kbd>Entrée</kbd>
          {promptLabel}
        </button>
      )}

      <p className="map-ui map-ui--help glass">
        <kbd>ZQSD</kbd> ou <kbd>flèches</kbd> pour danser entre les invités, <kbd>Entrée</kbd> pour discuter ou passer à la cabine du DJ.
      </p>

      <div className="map-pad" aria-label="Commandes tactiles">
        <button aria-label="Avancer" className="map-pad__up" {...w.pad({ x: 0, y: -1 })}>
          <Icon name="arrow-up" size={18} />
        </button>
        <button aria-label="Gauche" className="map-pad__left" {...w.pad({ x: -1, y: 0 })}>
          <Icon name="arrow-left" size={18} />
        </button>
        <button aria-label="Droite" className="map-pad__right" {...w.pad({ x: 1, y: 0 })}>
          <Icon name="arrow-right" size={18} />
        </button>
        <button aria-label="Reculer" className="map-pad__down" {...w.pad({ x: 0, y: 1 })}>
          <Icon name="arrow-down" size={18} />
        </button>
      </div>

      {elevatorOpen && <ElevatorPanel level="roof" onClose={() => setElevatorOpen(false)} />}
    </div>
  );
}
