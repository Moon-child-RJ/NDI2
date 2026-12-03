import type { Room } from '../../types/museum';
import { useMuseum } from '../../state/MuseumContext';
import { CuratorPassCard } from '../brandak/CuratorPassCard';
import { FLOORS, TOTAL_DOORS, roomsOfFloor } from '../../data/roomsData';
import { TOTAL_ANOMALIES } from '../../data/anomaliesData';
import { Icon, type IconName } from '../common/Icon';
import '../brandak/brandak.css';
import './doors.css';

/* =====================================================================
   Porte 5 de l'etage 3 : La Salle du Conservateur (defi Brandak).
   Pass officiel genere dynamiquement + badges de participation.
   ===================================================================== */

export function CuratorRoomView({ room }: { room: Room }) {
  const { visitor } = useMuseum();
  const visited = visitor.visitedDoors;

  const badges: { icon: IconName; title: string; text: string; earned: boolean }[] = [
    ...FLOORS.map((f) => ({
      icon: 'door' as IconName,
      title: `Étage ${f.id} exploré`,
      text: f.title,
      earned: roomsOfFloor(f.id).every((r) => visited.includes(r.id)),
    })),
    { icon: 'gamepad', title: 'Pingouin libéré', text: 'Collecter un Fragment de Mémoire', earned: visitor.memoryFragments > 0 },
    { icon: 'spark', title: 'Archive secrète', text: '5 Fragments de Mémoire', earned: visitor.secretArchiveUnlocked },
    { icon: 'alert', title: 'Enquêteur temporel', text: 'Signaler les 4 anomalies', earned: visitor.foundAnomalies.length >= TOTAL_ANOMALIES },
    { icon: 'signal', title: 'Technicien M-46', text: 'Visiter la salle de contrôle', earned: visited.includes(5) },
    { icon: 'trophy', title: 'Explorateur du Dédale', text: 'Entrer dans le labyrinthe', earned: visited.includes(8) },
  ];

  return (
    <article className="curator-room">
      <header className="cartel cartel--inline">
        <span className="cartel__year mono">{room.year}</span>
        <h1 className="cartel__title">{room.title}</h1>
        <p className="cartel__subtitle">{room.subtitle}</p>
        <p className="cartel__summary">{room.summary}</p>
      </header>

      <CuratorPassCard
        username={visitor.username}
        visitorId={visitor.id}
        penguin={visitor.penguin}
        doorsExplored={visited.length}
        totalDoors={TOTAL_DOORS}
        anomaliesFound={visitor.foundAnomalies.length}
        totalAnomalies={TOTAL_ANOMALIES}
        lucidity={visitor.memoryScore}
      />

      <section className="curator-room__badges">
        <h2>
          <Icon name="trophy" size={22} /> Badges de participation
        </h2>
        <div className="badges">
          {badges.map((b) => (
            <div key={b.title} className={`badge-tile ${b.earned ? 'is-earned' : ''}`}>
              <Icon name={b.icon} size={28} />
              <strong>{b.title}</strong>
              <span>{b.text}</span>
              <span className="mono">{b.earned ? 'Obtenu' : 'À débloquer'}</span>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
