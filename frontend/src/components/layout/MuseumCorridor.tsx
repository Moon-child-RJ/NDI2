import { useState } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { FLOORS, getFloor, roomsOfFloor } from '../../data/roomsData';
import { CORRIDOR_HINT } from '../../data/dialoguesData';
import { DoorLockPuzzle } from '../doors/DoorLockPuzzle';
import { Icon } from '../common/Icon';
import type { FloorId, LockPuzzleType, Room } from '../../types/museum';
import './layout.css';

/* =====================================================================
   Couloir d'un etage : 5 portes interactives. Les decors utilisent des
   classes dediees (.corridor--floor-N, .door__decor--TYPE) pour pouvoir
   etre remplaces par des images HD en modifiant une seule propriete CSS.
   ===================================================================== */

const STATUS_LABEL = {
  locked: 'Verrouillée',
  unlocked: 'Déverrouillée',
  visited: 'Visitée',
  anomaly: 'Anomalie détectée',
} as const;

const DECOR_LABEL: Record<LockPuzzleType, string> = {
  painting: 'Tableau mural',
  clock: 'Horloge temporelle',
  statue: "Statue d'inventeur",
  badge: 'Scanner holographique',
};

function DecorGlyph({ type }: { type: LockPuzzleType }) {
  switch (type) {
    case 'painting':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="4" y="6" width="32" height="26" rx="2" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <path d="M8 28l9-10 6 6 4-4 6 8" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <path d="M20 11v9l6 4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'statue':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="10" r="5" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <path d="M12 30c0-8 3-13 8-13s8 5 8 13M9 34h22" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="10" y="6" width="20" height="28" rx="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <path d="M14 16h12M14 22h8" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
  }
}

export function MuseumCorridor({ floor }: { floor: FloorId }) {
  const { go, doorStatus, unlockDoor, say } = useMuseum();
  const [puzzleRoom, setPuzzleRoom] = useState<Room | null>(null);
  const info = getFloor(floor);
  const rooms = roomsOfFloor(floor);

  const openDoor = (room: Room) => {
    const status = doorStatus(room.id);
    if (status === 'locked') {
      setPuzzleRoom(room);
      say(CORRIDOR_HINT, 'neutral');
    } else {
      go({ name: 'room', roomId: room.id });
    }
  };

  const onSolved = (room: Room) => {
    unlockDoor(room.id);
    setPuzzleRoom(null);
    go({ name: 'room', roomId: room.id });
  };

  return (
    <div className={`view corridor corridor--floor-${floor} fade-in`}>
      <header className="corridor__header">
        <span className="eyebrow">
          Étage {floor} / {info.period}
        </span>
        <h2 className="corridor__title">{info.title}</h2>
        <p className="corridor__lead">{info.description}</p>
      </header>

      <div className="corridor__hall" role="list" aria-label={`Les 5 portes de l'étage ${floor}`}>
        <div className="corridor__floorline" aria-hidden="true" />
        {rooms.map((room) => {
          const status = doorStatus(room.id);
          return (
            <div key={room.id} className="corridor__slot" role="listitem">
              <span className={`door__decor door__decor--${room.lockPuzzle}`} title={DECOR_LABEL[room.lockPuzzle]}>
                <DecorGlyph type={room.lockPuzzle} />
              </span>
              <button
                className={`door door--${status} door--floor-${floor}`}
                onClick={() => openDoor(room)}
                aria-label={`Porte ${room.position} : ${room.title}, ${STATUS_LABEL[status]}`}
              >
                <span className="door__arch" aria-hidden="true">
                  <span className="door__leaf door__leaf--left" />
                  <span className="door__leaf door__leaf--right" />
                  <span className="door__light" />
                </span>
                <span className="door__number mono">{String(room.id).padStart(2, '0')}</span>
                <span className="door__status">
                  <Icon name={status === 'locked' ? 'lock' : status === 'anomaly' ? 'alert' : status === 'visited' ? 'eye' : 'unlock'} size={14} />
                  {STATUS_LABEL[status]}
                </span>
              </button>
              <div className="door__plaque">
                <h3>{room.title}</h3>
                <span className="mono">{room.year}</span>
              </div>
            </div>
          );
        })}
      </div>

      <nav className="corridor__nav" aria-label="Changer d'étage">
        <button className="btn btn--ghost" onClick={() => go({ name: 'hall' })}>
          <Icon name="home" size={16} /> Hall
        </button>
        {FLOORS.filter((f) => f.id !== floor).map((f) => (
          <button key={f.id} className="btn btn--ghost" onClick={() => go({ name: 'corridor', floor: f.id })}>
            <Icon name={f.id > floor ? 'arrow-up' : 'arrow-down'} size={16} /> Étage {f.id}
          </button>
        ))}
      </nav>

      {puzzleRoom && (
        <DoorLockPuzzle
          room={puzzleRoom}
          onSolved={() => onSolved(puzzleRoom)}
          onCancel={() => setPuzzleRoom(null)}
        />
      )}
    </div>
  );
}
