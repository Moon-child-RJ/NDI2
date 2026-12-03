import { useRef, useState } from 'react';
import type { Room } from '../../types/museum';
import { FRAGMENTS_FOR_ARCHIVE, useMuseum } from '../../state/MuseumContext';
import { PenguinDomGame } from '../games/PenguinDomGame';
import { Icon } from '../common/Icon';
import '../games/games.css';
import './doors.css';

/* =====================================================================
   Porte 3 de l'etage 1 : La Bibliotheque Vivante du Web.
   Toute la salle est ecrite en HTML semantique ; une fois Tux-46
   libere, ces balises deviennent son terrain de jeu.
   ===================================================================== */

const SHELVES = [
  {
    title: '2006 : le web devient social',
    text: "Les plateformes de partage de vidéos et les réseaux sociaux transforment chaque internaute en éditeur. On ne lit plus seulement le web : on l'écrit.",
    action: 'Publier un billet',
  },
  {
    title: '2008 : les navigateurs se libèrent',
    text: "Des moteurs JavaScript toujours plus rapides font de la page une application. Le navigateur devient le système d'exploitation du quotidien.",
    action: 'Lancer le moteur',
  },
  {
    title: '2014 : HTML5 devient la norme',
    text: '<video>, <canvas>, <audio> : le web sait enfin tout faire sans greffon propriétaire. Une page, tous les appareils.',
    action: 'Lire la vidéo',
  },
  {
    title: '2016 : accessibilité pour toutes et tous',
    text: 'Les attributs ARIA et les bonnes pratiques WCAG rendent le web utilisable avec un lecteur d’écran, une commande vocale ou un simple clavier.',
    action: 'Activer le lecteur',
  },
  {
    title: '2019 : le web hors ligne',
    text: 'Les applications web progressives fonctionnent sans réseau. Dans les zones mal couvertes, le savoir reste disponible.',
    action: 'Passer hors ligne',
  },
  {
    title: '2020 : archiver la mémoire',
    text: "Des fondations archivent des centaines de milliards de pages. Elles sont aujourd'hui notre mémoire commune, et celle de ce musée.",
    action: 'Archiver la page',
  },
];

export function DomGameRoomView({ room }: { room: Room }) {
  const { visitor, hush, notify } = useMuseum();
  const [playing, setPlaying] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const remaining = Math.max(0, FRAGMENTS_FOR_ARCHIVE - visitor.memoryFragments);

  return (
    <article className="dom-room">
      <header className="cartel cartel--inline">
        <span className="cartel__year mono">{room.year}</span>
        <h1 className="cartel__title">{room.title}</h1>
        <p className="cartel__subtitle">{room.subtitle}</p>
        <p className="cartel__summary">{room.summary}</p>
      </header>

      <div className="dom-room__intro panel" data-dom-ignore>
        <div>
          <span className="eyebrow">{room.challenge}</span>
          <h2 className="dom-room__intro-title">Libérez Tux-46 dans la bibliothèque</h2>
          <p>
            Les titres sont des étagères, les boutons des ressorts, les colonnes latérales des échelles. Percutez les paragraphes pour
            libérer des Fragments de Mémoire.{' '}
            {visitor.secretArchiveUnlocked
              ? "L'archive secrète est déjà débloquée : consultez votre carnet."
              : `Encore ${remaining} fragment(s) pour ouvrir l'archive secrète.`}
          </p>
        </div>
        <button
          className={`btn ${playing ? 'btn--ghost' : 'btn--primary'}`}
          onClick={() => {
            if (!playing) hush();
            setPlaying((p) => !p);
          }}
        >
          <Icon name="gamepad" size={16} /> {playing ? 'Rappeler Tux-46' : 'Faire sortir Tux-46'}
        </button>
      </div>

      <div ref={hostRef} className={`dom-room__library dom-game-host ${playing ? 'is-playing' : ''}`}>
        <aside className="dom-room__column dom-room__column--left" data-ladder aria-label="Colonne d'archives">
          <span className="mono">ARCHIVES</span>
        </aside>
        <div className="dom-room__shelves">
          {SHELVES.map((shelf, i) => (
            <section key={shelf.title} className={`dom-room__shelf dom-room__shelf--${i % 2 === 0 ? 'left' : 'right'}`}>
              <h3>{shelf.title}</h3>
              <p>{shelf.text}</p>
              <button className="btn btn--ghost btn--sm" onClick={() => notify(`${shelf.action} : souvenir ravivé`, 'info')}>
                {shelf.action}
              </button>
            </section>
          ))}
          <h2 className="dom-room__summit">Le sommet de la bibliothèque</h2>
          <p className="dom-room__summit-text">
            Tout en haut, une page de 2046 attend : « Le web de demain sera ce que ses lecteurs en feront. »
          </p>
        </div>
        <aside className="dom-room__column dom-room__column--right" data-ladder aria-label="Colonne d'archives">
          <span className="mono">MÉMOIRE</span>
        </aside>
        {playing && <PenguinDomGame containerRef={hostRef} onExit={() => setPlaying(false)} />}
      </div>

      <div className="info-room__sections">
        {room.sections.map((s) => (
          <section key={s.heading} className="info-room__section">
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
