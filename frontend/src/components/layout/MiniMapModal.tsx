import { useEffect } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { FLOORS, roomsOfFloor } from '../../data/roomsData';
import { Icon } from '../common/Icon';
import type { DoorStatus, FloorId } from '../../types/museum';
import './layout.css';

/* =====================================================================
   Carte architecturale en coupe : 3 etages, 15 portes et leur statut
   en temps reel. Permet de changer d'etage ou d'entrer dans une salle.
   ===================================================================== */

const LEGEND: { status: DoorStatus; label: string }[] = [
  { status: 'locked', label: 'Verrouillée' },
  { status: 'unlocked', label: 'Déverrouillée' },
  { status: 'visited', label: 'Visitée' },
  { status: 'anomaly', label: 'Anomalie détectée' },
];

export function MiniMapModal() {
  const { ui, toggle, go, doorStatus } = useMuseum();
  const close = () => toggle('mapOpen', false);
  const currentFloor =
    ui.view.name === 'corridor' ? ui.view.floor : ui.view.name === 'room' ? Math.ceil(ui.view.roomId / 5) : 0;
  const currentRoom = ui.view.name === 'room' ? ui.view.roomId : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && toggle('mapOpen', false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="map-title" onClick={close}>
      <div className="modal panel minimap" onClick={(e) => e.stopPropagation()}>
        <header className="modal__header">
          <div>
            <span className="eyebrow">Plan en coupe</span>
            <h2 id="map-title">Carte du Chrono-Musée</h2>
          </div>
          <button className="btn btn--icon btn--ghost" onClick={close} aria-label="Fermer la carte">
            <Icon name="close" />
          </button>
        </header>

        <div className="minimap__building">
          <div className="minimap__roof" aria-hidden="true" />
          {[...FLOORS].reverse().map((floor) => (
            <section
              key={floor.id}
              className={`minimap__floor minimap__floor--${floor.id} ${currentFloor === floor.id ? 'is-current' : ''}`}
              aria-label={`Étage ${floor.id}`}
            >
              <button className="minimap__floor-label" onClick={() => go({ name: 'corridor', floor: floor.id as FloorId })}>
                <span className="minimap__floor-num mono">É{floor.id}</span>
                <span>
                  <strong>{floor.title}</strong>
                  <small className="mono">{floor.period}</small>
                </span>
              </button>
              <div className="minimap__doors">
                {roomsOfFloor(floor.id).map((room) => {
                  const status = doorStatus(room.id);
                  return (
                    <button
                      key={room.id}
                      className={`minimap__door is-${status} ${currentRoom === room.id ? 'is-here' : ''}`}
                      onClick={() =>
                        status === 'locked'
                          ? go({ name: 'corridor', floor: room.floor })
                          : go({ name: 'room', roomId: room.id })
                      }
                      title={`${room.title} (${LEGEND.find((l) => l.status === status)?.label})`}
                      aria-label={`Porte ${room.position}, ${room.title}, ${LEGEND.find((l) => l.status === status)?.label}`}
                    >
                      <span className="minimap__door-shape" aria-hidden="true" />
                      <span className="minimap__door-name">{room.title}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          <button
            className={`minimap__ground ${ui.view.name === 'hall' ? 'is-current' : ''}`}
            onClick={() => go({ name: 'hall' })}
          >
            <Icon name="home" size={16} /> Hall d'entrée
          </button>
        </div>

        <ul className="minimap__legend">
          {LEGEND.map((l) => (
            <li key={l.status}>
              <span className={`minimap__swatch is-${l.status}`} aria-hidden="true" /> {l.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
