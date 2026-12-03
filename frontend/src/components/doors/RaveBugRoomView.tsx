import { useEffect, useRef, useState } from 'react';
import type { Room } from '../../types/museum';
import { useMuseum } from '../../state/MuseumContext';
import { audioEngine } from '../../services/audioEngine';
import { reportRaveAnomaly } from '../../services/api';
import { GLITCH_LINES, RAVE_EXIT_APOLOGY, corruptText } from '../../data/dialoguesData';
import { PenguinGuide } from '../visual-novel/PenguinGuide';
import { Icon } from '../common/Icon';
import '../../styles/glitch.css';
import './doors.css';

/* =====================================================================
   Defi CESI "Bug dans la matrice" : salle Rave / Hard-Tech.
   - Bascule visuelle sombre / neon
   - Boucle Hard-Tech / Acid synthetisee (audioEngine)
   - Tux-46 passe en etat "glitched" et ses dialogues se corrompent
   - A la sortie : musique coupee net, guide restaure et excuses
   ===================================================================== */

export function RaveBugRoomView({ room }: { room: Room }) {
  const { visitor, setGlitched, say, reportAnomaly } = useMuseum();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [, setTick] = useState(0);
  const sayRef = useRef(say);
  sayRef.current = say;

  /* Entree / sortie de salle */
  useEffect(() => {
    audioEngine.playHardTech();
    setGlitched(true);
    void reportRaveAnomaly(visitor.id);
    const unsubscribe = audioEngine.subscribe(() => setTick((n) => n + 1));

    let i = 0;
    const speak = () => {
      const line = GLITCH_LINES[i % GLITCH_LINES.length];
      sayRef.current(i % 2 === 0 ? line : corruptText(line, 0.35), 'glitched');
      i++;
    };
    speak();
    const id = window.setInterval(speak, 4500);

    return () => {
      clearInterval(id);
      unsubscribe();
      audioEngine.stopAll();
      setGlitched(false);
      sayRef.current(RAVE_EXIT_APOLOGY, 'worried');
    };
    // Volontairement lie au cycle de vie de la salle uniquement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Visualiseur spectral */
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    const draw = () => {
      const analyser = audioEngine.getAnalyser();
      const w = (canvas.width = canvas.clientWidth * devicePixelRatio);
      const h = (canvas.height = canvas.clientHeight * devicePixelRatio);
      ctx.clearRect(0, 0, w, h);
      const bars = 48;
      const data = new Uint8Array(analyser?.frequencyBinCount ?? bars);
      if (analyser) analyser.getByteFrequencyData(data);
      const bw = w / bars;
      for (let b = 0; b < bars; b++) {
        const v = analyser ? data[Math.floor((b / bars) * data.length * 0.7)] / 255 : 0.1 + Math.random() * 0.1;
        const bh = v * h * 0.95;
        const hue = 320 - (b / bars) * 140;
        ctx.fillStyle = `hsla(${hue}, 100%, 60%, 0.85)`;
        ctx.fillRect(b * bw + 2, h - bh, bw - 4, bh);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const muted = audioEngine.isMuted;
  const volume = audioEngine.currentVolume;

  return (
    <article className="rave-room">
      <header className="rave-room__header">
        <span className="eyebrow rave-room__eyebrow">{room.year} / Étage 2 / Porte 5</span>
        <h1 className="rave-room__title glitch-title" data-text={room.title}>
          {room.title}
        </h1>
        <p className="rave-room__subtitle">{room.subtitle}</p>
      </header>

      <div className="rave-room__stage">
        <canvas ref={canvasRef} className="rave-room__visualizer" aria-hidden="true" />
        <button
          className="rave-room__guide"
          onClick={() => reportAnomaly(1)}
          aria-label="Tux-46 semble dérégler la matrice temporelle"
          title="Tux-46 ?"
        >
          <PenguinGuide config={visitor.penguin} expression="glitched" size={170} idPrefix="rave-" />
        </button>
        <div className="rave-room__controls panel" role="group" aria-label="Contrôle du son">
          <button className="btn btn--icon btn--holo" onClick={() => audioEngine.toggleMute()} aria-label={muted ? 'Réactiver le son' : 'Couper le son'}>
            <Icon name={muted ? 'mute' : 'sound'} />
          </button>
          <label className="rave-room__volume">
            <span className="sr-only">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => audioEngine.setVolume(Number(e.target.value))}
              aria-label="Volume"
            />
          </label>
          <span className="mono rave-room__bpm">152 BPM / ACID</span>
        </div>
      </div>

      <p className="rave-room__summary">{room.summary}</p>
      <div className="rave-room__sections">
        {room.sections.map((s) => (
          <section key={s.heading} className="rave-room__card">
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
