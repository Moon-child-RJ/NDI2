import { useState } from 'react';
import type { Room } from '../../types/museum';
import { useMuseum } from '../../state/MuseumContext';
import { RoomArtifact } from './RoomArtifact';
import { Icon } from '../common/Icon';
import './doors.css';

/* =====================================================================
   Salle informative : cartel de musee (titre serif, annee, texte)
   et artefact SVG interactif. Chaque cartel peut etre signale comme
   incoherent : seule la porte 4 de l'etage 2 cache une vraie anomalie.
   ===================================================================== */

const CARTEL_ANOMALY_ROOM = 9;
const ILLUSTRATION_ANOMALY_ROOM = 2;

export function InfoRoomView({ room }: { room: Room }) {
  const { reportAnomaly, adjustLucidity, say, visitor } = useMuseum();
  const [reported, setReported] = useState(false);

  const report = () => {
    if (room.id === CARTEL_ANOMALY_ROOM) {
      reportAnomaly(4);
      say("Vous avez raison... le titre parle de soleil, le texte d'eau. Quelqu'un a mélangé les cartels du futur.", 'worried');
    } else if (room.id === ILLUSTRATION_ANOMALY_ROOM && !visitor.foundAnomalies.includes(2)) {
      say("Le texte me semble correct. Mais cette illustration... regardez bien chaque visiteur de la file.", 'neutral');
    } else {
      adjustLucidity(-2);
      say('Hmm, je ne vois rien d’anormal sur ce cartel. Attention aux faux souvenirs !', 'neutral');
    }
    setReported(true);
  };

  return (
    <article className="info-room">
      <div className="info-room__grid">
        <div className="cartel">
          <span className="cartel__year mono">{room.year}</span>
          <h1 className="cartel__title">{room.title}</h1>
          <p className="cartel__subtitle">{room.subtitle}</p>
          <p className="cartel__summary">{room.summary}</p>
          <button className="cartel__report" onClick={report} disabled={reported}>
            <Icon name="alert" size={14} /> {reported ? 'Signalement transmis' : 'Signaler une incohérence sur ce cartel'}
          </button>
        </div>
        {room.artifact && <RoomArtifact kind={room.artifact} />}
      </div>

      <div className="info-room__sections">
        {room.sections.map((section) => (
          <section key={section.heading} className="info-room__section">
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
