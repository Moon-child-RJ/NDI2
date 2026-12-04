import { useEffect } from "react";
import { useMuseum } from "../../state/MuseumContext";
import { getRoom, roomsOfFloor } from "../../data/roomsData";
import { InfoRoomView } from "./InfoRoomView";
import { AnimationRoomView } from "./AnimationRoomView";
import { RaveBugRoomView } from "./RaveBugRoomView";
import { DomGameRoomView } from "./DomGameRoomView";
import { CuratorRoomView } from "./CuratorRoomView";
import { LaserMazeGame } from "../games/LaserMazeGame";
import { ChronoSensorTwin } from "../iot/ChronoSensorTwin";
import { Icon } from "../common/Icon";
import { RoomGallery } from "../rooms/RoomGallery";
import { GALLERIES } from "../../data/galleryData";
import "./doors.css";

/* Coquille commune des salles : navigation, visite, ligne du guide. */
export function RoomView({ roomId }: { roomId: number }) {
  const { go, visitDoor, say, doorStatus } = useMuseum();
  const room = getRoom(roomId);

  useEffect(() => {
    if (!room) return;
    visitDoor(room.id);
    if (room.kind !== "rave")
      say(room.guideLine, room.kind === "curator" ? "proud" : "happy");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  if (!room) return null;

  const siblings = roomsOfFloor(room.floor);
  const index = siblings.findIndex((r) => r.id === room.id);
  const next = siblings[index + 1];
  const nextOpen = next && doorStatus(next.id) !== "locked";

  return (
    <div className={`view room room--${room.kind} fade-in`} key={room.id}>
      <div className="room-shell__bar">
        <button
          className="btn btn--ghost"
          onClick={() =>
            go({
              name: "corridor",
              floor: room.floor,
              spawn: `door-${room.id}`,
            })
          }
        >
          <Icon name="arrow-left" size={16} /> Retour à la galerie de l'étage{" "}
          {room.floor}
        </button>
        {room.challenge && (
          <span className="chip room-shell__challenge">{room.challenge}</span>
        )}
        {nextOpen && (
          <button
            className="btn btn--ghost"
            onClick={() => go({ name: "room", roomId: next.id })}
          >
            Salle suivante <Icon name="arrow-right" size={16} />
          </button>
        )}
      </div>

      {GALLERIES[room.id] && (
        <RoomGallery
          room={room}
          onOpenInstallation={() =>
            document
              .getElementById("room-details")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
        />
      )}

      <div id="room-details" className="room-details">
        {room.kind === "info" && <InfoRoomView room={room} />}
        {room.kind === "animation" && <AnimationRoomView room={room} />}
        {room.kind === "rave" && <RaveBugRoomView room={room} />}
        {room.kind === "dom-game" && <DomGameRoomView room={room} />}
        {room.kind === "curator" && <CuratorRoomView room={room} />}
        {room.kind === "maze" && (
          <article>
            <header className="cartel cartel--inline">
              <span className="cartel__year mono">{room.year}</span>
              <h1 className="cartel__title">{room.title}</h1>
              <p className="cartel__subtitle">{room.subtitle}</p>
              <p className="cartel__summary">{room.summary}</p>
            </header>
            <LaserMazeGame />
          </article>
        )}
        {room.kind === "iot" && (
          <article>
            <header className="cartel cartel--inline">
              <span className="cartel__year mono">{room.year}</span>
              <h1 className="cartel__title">{room.title}</h1>
              <p className="cartel__subtitle">{room.subtitle}</p>
              <p className="cartel__summary">{room.summary}</p>
            </header>
            <ChronoSensorTwin />
            <div className="info-room__sections">
              {room.sections.map((s) => (
                <section key={s.heading} className="info-room__section">
                  <h2>{s.heading}</h2>
                  <p>{s.body}</p>
                </section>
              ))}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
