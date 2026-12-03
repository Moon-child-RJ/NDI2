import { useEffect, useRef, useState } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { FLOORS, roomsOfFloor } from '../../data/roomsData';
import { HALL_LINES } from '../../data/dialoguesData';
import { Icon } from '../common/Icon';
import type { FloorId } from '../../types/museum';
import './layout.css';

/* =====================================================================
   Hall d'entree : horloge temporelle (anomalie 3) et ascenseur.
   ===================================================================== */

const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];
const ANOMALY_PERIOD_S = 15;
const ANOMALY_DURATION_MS = 1400;

export function EntranceHall() {
  const { visitor, go, say, reportAnomaly, doorStatus } = useMuseum();
  const [now, setNow] = useState(() => new Date());
  const [impossible, setImpossible] = useState(false);
  const greeted = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      setNow(d);
      // Anomalie 3 : toutes les 15 secondes, la date devient impossible.
      if (d.getSeconds() % ANOMALY_PERIOD_S === 0) {
        setImpossible(true);
        window.setTimeout(() => setImpossible(false), ANOMALY_DURATION_MS);
      }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    const line = visitor.visitedDoors.length === 0 ? HALL_LINES[0] : HALL_LINES[1];
    say(line.text, line.expression);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateLabel = impossible ? '32 Décembre 2046' : `${now.getDate()} ${MONTHS[now.getMonth()]} 2046`;

  return (
    <div className="view hall fade-in">
      <section className="hall__hero">
        <span className="eyebrow">Hall d'entrée / Rez-de-chaussée</span>
        <h1 className="hall__title">Le Musée des Réussites de l'Humanité</h1>
        <p className="hall__lead">
          Quarante années d'inventions, de découvertes et d'aventures humaines, de 2006 à 2046. Bienvenue,{' '}
          <strong>{visitor.username}</strong>.
        </p>

        <button
          className={`hall__clock ${impossible ? 'is-impossible' : ''}`}
          onClick={() => impossible && reportAnomaly(3)}
          aria-label={`Horloge temporelle du hall : ${dateLabel}, ${time}`}
          title="Horloge temporelle"
        >
          <span className="hall__clock-face" aria-hidden="true">
            <svg viewBox="0 0 100 100" width="72" height="72">
              <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2" />
              {[...Array(12)].map((_, i) => (
                <line
                  key={i}
                  x1="50"
                  y1="8"
                  x2="50"
                  y2={i % 3 === 0 ? 16 : 12}
                  stroke="currentColor"
                  strokeWidth="2"
                  transform={`rotate(${i * 30} 50 50)`}
                />
              ))}
              <line x1="50" y1="50" x2="50" y2="26" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${(now.getHours() % 12) * 30 + now.getMinutes() / 2} 50 50)`} />
              <line x1="50" y1="50" x2="50" y2="16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${now.getMinutes() * 6} 50 50)`} />
              <line x1="50" y1="54" x2="50" y2="14" stroke="#5ee7ff" strokeWidth="1.2" transform={`rotate(${now.getSeconds() * 6} 50 50)`} />
              <circle cx="50" cy="50" r="3" fill="currentColor" />
            </svg>
          </span>
          <span className="hall__clock-text">
            <span className="hall__clock-date">{dateLabel}</span>
            <span className="hall__clock-time mono">{time}</span>
          </span>
        </button>
      </section>

      <section aria-labelledby="elevator-title">
        <h2 id="elevator-title" className="hall__section-title">
          <Icon name="arrow-up" size={20} /> Ascenseur temporel
        </h2>
        <div className="hall__floors">
          {[...FLOORS].reverse().map((floor) => {
            const rooms = roomsOfFloor(floor.id as FloorId);
            const visited = rooms.filter((r) => doorStatus(r.id) === 'visited' || doorStatus(r.id) === 'anomaly').length;
            return (
              <button
                key={floor.id}
                className={`floor-card floor-card--${floor.id}`}
                onClick={() => go({ name: 'corridor', floor: floor.id })}
              >
                <span className="floor-card__number">{floor.id}</span>
                <span className="floor-card__body">
                  <span className="eyebrow">{floor.period}</span>
                  <h3>{floor.title}</h3>
                  <p>{floor.description}</p>
                  <span className="floor-card__progress">
                    <span className="floor-card__dots" aria-hidden="true">
                      {rooms.map((r) => (
                        <i key={r.id} className={`floor-card__dot is-${doorStatus(r.id)}`} />
                      ))}
                    </span>
                    <span className="mono">{visited}/5 salles</span>
                  </span>
                </span>
                <Icon name="arrow-right" className="floor-card__arrow" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
