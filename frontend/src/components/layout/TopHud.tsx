import { useEffect, useState } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { audioEngine } from '../../services/audioEngine';
import { onConnectivityChange } from '../../services/api';
import { getRoom, TOTAL_DOORS } from '../../data/roomsData';
import { TOTAL_ANOMALIES } from '../../data/anomaliesData';
import { Icon } from '../common/Icon';
import './layout.css';

/* Barre superieure : jauge de memoire, localisation, carte, carnet, audio. */
export function TopHud() {
  const { visitor, ui, toggle, go } = useMuseum();
  const [, forceRender] = useState(0);
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => audioEngine.subscribe(() => forceRender((n) => n + 1)), []);
  useEffect(() => onConnectivityChange(setOnline), []);

  const lucidity = Math.round(visitor.memoryScore);
  const level = lucidity < 25 ? 'critical' : lucidity < 50 ? 'low' : 'ok';
  const view = ui.view;
  const location =
    view.name === 'hall'
      ? "Hall d'entrée"
      : view.name === 'corridor'
        ? `Étage ${view.floor}`
        : view.name === 'room'
          ? `Étage ${getRoom(view.roomId)?.floor} / Porte ${getRoom(view.roomId)?.position}`
          : 'Accueil';

  const track = audioEngine.currentTrack;
  const muted = audioEngine.isMuted;
  const toggleAudio = () => {
    if (track === 'hardtech') {
      audioEngine.toggleMute();
      return;
    }
    if (track === 'ambient' && !muted) audioEngine.stopAll();
    else {
      audioEngine.setMuted(false);
      audioEngine.playAmbient();
    }
  };
  const audioOn = track !== 'none' && !muted;
  const canExplore = view.name === 'corridor' || view.name === 'hall';

  return (
    <header className={`hud ${ui.glitched ? 'hud--glitched' : ''}`}>
      <button className="hud__brand" onClick={() => go({ name: 'hall' })} aria-label="Retour au hall">
        <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true">
          <path d="M14 50V26L32 12l18 14v24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="32" cy="34" r="9" fill="none" stroke="#5ee7ff" strokeWidth="4" />
        </svg>
        <span className="hud__brand-text">
          Chrono-Musée <em>2046</em>
        </span>
      </button>

      <div className="hud__memory" title="Lucidité Mémorielle">
        <div className="hud__memory-label">
          <span>Lucidité Mémorielle</span>
          <span className="mono">{lucidity}%</span>
        </div>
        <div
          className={`hud__gauge hud__gauge--${level}`}
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={lucidity}
          aria-label="Lucidité mémorielle"
        >
          <span style={{ width: `${lucidity}%` }} />
        </div>
      </div>

      <nav className="hud__actions" aria-label="Outils du visiteur">
        <span className="hud__location chip">
          <Icon name="compass" size={14} /> {location}
        </span>
        <span className="hud__progress chip mono" title="Portes visitées">
          <Icon name="door" size={14} /> {visitor.visitedDoors.length}/{TOTAL_DOORS}
        </span>
        {canExplore && (
          <button
            className={`btn btn--icon ${ui.freeExplore ? 'btn--holo' : 'btn--ghost'}`}
            onClick={() => toggle('freeExplore')}
            aria-pressed={ui.freeExplore}
            title="Mode Exploration Libre : pilotez Tux-46 sur la page"
            aria-label="Mode Exploration Libre"
          >
            <Icon name="gamepad" />
          </button>
        )}
        <button className="btn btn--icon btn--ghost" onClick={() => toggle('mapOpen', true)} aria-label="Ouvrir la carte" title="Carte du musée">
          <Icon name="map" />
        </button>
        <button
          className="btn btn--icon btn--ghost hud__notebook"
          onClick={() => toggle('notebookOpen', true)}
          aria-label="Ouvrir le carnet d'enquête"
          title="Inventaire et carnet d'enquête"
        >
          <Icon name="notebook" />
          {visitor.foundAnomalies.length > 0 && (
            <span className="hud__badge mono">
              {visitor.foundAnomalies.length}/{TOTAL_ANOMALIES}
            </span>
          )}
        </button>
        <button
          className={`btn btn--icon ${audioOn ? 'btn--holo' : 'btn--ghost'}`}
          onClick={toggleAudio}
          aria-label={audioOn ? 'Couper le son' : 'Activer le son'}
          title={audioOn ? 'Couper le son' : 'Ambiance sonore'}
        >
          <Icon name={audioOn ? 'sound' : 'mute'} />
        </button>
        {online === false && (
          <span className="hud__offline chip" title="Serveur injoignable : la progression est gardée sur cet appareil">
            <Icon name="signal" size={14} /> Hors ligne
          </span>
        )}
      </nav>
    </header>
  );
}
