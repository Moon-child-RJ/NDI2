import { useEffect, useMemo, useRef, useState } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { fetchTelemetry } from '../../services/api';
import { RAVE_ROOM_ID } from '../../data/roomsData';
import type { TelemetryReading } from '../../types/museum';
import { Icon } from '../common/Icon';
import { EmptyState } from '../brandak/EmptyState';
import './iot.css';

/* =====================================================================
   Defi EPSI "Ctrl+Alt+Lab" : jumeau numerique du Chrono-Sensor M-46.
   Boitier SVG avec LED d'etat, 3 capteurs temps reel, historique
   recupere sur /api/iot/telemetry et console des trames MQTT simulees.
   ===================================================================== */

type Metric = 'stabilityValue' | 'memoryDensity' | 'acousticLevel';

const METRICS: Record<Metric, { label: string; unit: string; max: number; warn: (v: number) => boolean }> = {
  stabilityValue: { label: 'Stabilité Temporelle', unit: '%', max: 100, warn: (v) => v < 60 },
  memoryDensity: { label: 'Densité Mémorielle', unit: 'TB/s', max: 220, warn: (v) => v > 110 },
  acousticLevel: { label: 'Résonance Acoustique', unit: 'dB', max: 140, warn: (v) => v > 95 },
};

const POLL_MS = 2500;
const MQTT_TOPIC = 'chrono-musee/etage-1/salle-5/m46';

interface Live {
  stabilityValue: number;
  memoryDensity: number;
  acousticLevel: number;
}

/* ---------------- Jauge radiale ---------------- */
function RadialGauge({ value, max, label, unit, alert }: { value: number; max: number; label: string; unit: string; alert: boolean }) {
  const pct = Math.max(0, Math.min(1, value / max));
  const r = 52;
  const arc = Math.PI * r; // demi-cercle
  return (
    <figure className={`gauge ${alert ? 'is-alert' : ''}`}>
      <svg viewBox="0 0 140 84" aria-hidden="true">
        <path d="M18 74 A52 52 0 0 1 122 74" fill="none" stroke="var(--border-subtle)" strokeWidth="10" strokeLinecap="round" />
        <path
          d="M18 74 A52 52 0 0 1 122 74"
          fill="none"
          stroke={alert ? 'var(--accent-danger)' : 'var(--accent-holo)'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${pct * arc} ${arc}`}
          className="gauge__arc"
        />
      </svg>
      <figcaption>
        <strong className="mono">
          {value.toFixed(1)}
          <small> {unit}</small>
        </strong>
        <span>{label}</span>
        {alert && (
          <span className="gauge__status">
            <Icon name="alert" size={12} /> Hors plage
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/* ---------------- Graphique d'historique ---------------- */
function HistoryChart({ readings, metric }: { readings: TelemetryReading[]; metric: Metric }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 200;
  const pad = { l: 40, r: 12, t: 14, b: 26 };
  const spec = METRICS[metric];
  const values = readings.map((r) => r[metric]);
  const yMax = Math.max(spec.max * 0.5, ...values) * 1.05;
  const x = (i: number) => pad.l + (i / Math.max(1, readings.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - (v / yMax) * (H - pad.t - pad.b);
  const path = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);
  const firstAnomaly = readings.findIndex((r) => r.anomalyDetected);

  if (readings.length === 0) {
    return <EmptyState art="signal" title="En attente de mesures" text="Le Chrono-Sensor M-46 n'a encore rien transmis." />;
  }

  const hovered = hover !== null ? readings[hover] : null;

  return (
    <div className="history">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="history__svg"
        role="img"
        aria-label={`Historique ${spec.label} sur ${readings.length} mesures`}
        onPointerMove={(e) => {
          const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * W;
          const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (readings.length - 1));
          setHover(Math.max(0, Math.min(readings.length - 1, i)));
        }}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--border-subtle)" strokeWidth="1" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="history__tick">
              {Math.round(t)}
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--accent-holo)" strokeWidth="2" strokeLinejoin="round" />
        {readings.map((r, i) =>
          r.anomalyDetected ? (
            <circle key={r.id} cx={x(i)} cy={y(r[metric])} r="5" fill="var(--accent-danger)" stroke="var(--bg-secondary)" strokeWidth="2" />
          ) : null,
        )}
        {firstAnomaly >= 0 && (
          <g transform={`translate(${Math.min(x(firstAnomaly), W - 170)} ${pad.t})`}>
            <rect width="160" height="22" rx="11" fill="var(--bg-primary)" stroke="var(--accent-danger)" />
            <text x="80" y="15" textAnchor="middle" className="history__annotation">
              Pic d'anomalie : salle Rave
            </text>
          </g>
        )}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="var(--text-muted)" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(values[hover])} r="4" fill="var(--accent-holo)" stroke="var(--bg-secondary)" strokeWidth="2" />
          </g>
        )}
        <text x={pad.l} y={H - 6} className="history__tick">
          {readings.length} mesures
        </text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" className="history__tick">
          maintenant
        </text>
      </svg>
      {hovered && (
        <div className="history__tooltip mono" style={{ left: `${(x(hover!) / W) * 100}%` }}>
          <span>{new Date(hovered.recordedAt).toLocaleTimeString('fr-FR')}</span>
          <strong>
            {hovered[metric].toFixed(1)} {spec.unit}
          </strong>
          {hovered.anomalyDetected && <em>Anomalie</em>}
        </div>
      )}
    </div>
  );
}

/* ---------------- Composant principal ---------------- */
export function ChronoSensorTwin() {
  const { visitor } = useMuseum();
  const raveVisited = visitor.visitedDoors.includes(RAVE_ROOM_ID);
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [source, setSource] = useState<'server' | 'local' | null>(null);
  const [live, setLive] = useState<Live>({ stabilityValue: 94, memoryDensity: 42, acousticLevel: 38 });
  const [metric, setMetric] = useState<Metric>('stabilityValue');
  const [paused, setPaused] = useState(false);
  const [calibrating, setCalibrating] = useState(false);
  const [linkBlink, setLinkBlink] = useState(false);
  const [frames, setFrames] = useState<string[]>([]);
  const lastReading = useRef<TelemetryReading | null>(null);
  const uptimeStart = useRef(Date.now());
  const [now, setNow] = useState(Date.now());

  /* Interrogation de l'API */
  useEffect(() => {
    if (paused) return;
    let cancelled = false;
    const poll = async () => {
      const res = await fetchTelemetry(visitor.id, raveVisited, 60);
      if (cancelled) return;
      setReadings(res.readings);
      setSource(res.source);
      lastReading.current = res.readings[res.readings.length - 1] ?? null;
      setLinkBlink(true);
      window.setTimeout(() => setLinkBlink(false), 250);
    };
    void poll();
    const id = window.setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [visitor.id, raveVisited, paused]);

  /* Valeurs temps reel : lissage vers la derniere mesure + bruit capteur */
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      const target = lastReading.current;
      setNow(Date.now());
      setLive((prev) => {
        const towards = (cur: number, goal: number, noise: number) => cur + (goal - cur) * 0.25 + (Math.random() - 0.5) * noise;
        const base = target && !target.anomalyDetected ? target : { stabilityValue: 93, memoryDensity: 44, acousticLevel: 39 };
        const next: Live = {
          stabilityValue: Math.min(100, towards(prev.stabilityValue, calibrating ? 99.5 : base.stabilityValue, calibrating ? 0.1 : 0.8)),
          memoryDensity: Math.max(0, towards(prev.memoryDensity, base.memoryDensity, 2)),
          acousticLevel: Math.max(0, towards(prev.acousticLevel, base.acousticLevel, 1.2)),
        };
        setFrames((f) =>
          [
            `${new Date().toLocaleTimeString('fr-FR')} PUB ${MQTT_TOPIC} {"stab":${next.stabilityValue.toFixed(1)},"dens":${next.memoryDensity.toFixed(1)},"db":${next.acousticLevel.toFixed(1)}}`,
            ...f,
          ].slice(0, 6),
        );
        return next;
      });
    }, 800);
    return () => clearInterval(id);
  }, [paused, calibrating]);

  const anomalies = useMemo(() => readings.filter((r) => r.anomalyDetected).length, [readings]);
  const alertLed = anomalies > 0 || live.stabilityValue < 60;
  const uptime = Math.floor((now - uptimeStart.current) / 1000);
  const battery = Math.max(12, 87 - Math.floor(uptime / 120));

  const calibrate = () => {
    setCalibrating(true);
    window.setTimeout(() => setCalibrating(false), 4000);
  };

  return (
    <div className="twin">
      <div className="twin__top">
        <section className="twin__device panel" aria-label="Boîtier Chrono-Sensor M-46">
          <svg viewBox="0 0 240 260" className="twin__svg" role="img" aria-label={`Boîtier M-46, LED alerte ${alertLed ? 'allumée' : 'éteinte'}`}>
            <g className={`twin__waves ${paused ? 'is-paused' : ''}`} stroke="var(--accent-holo)" fill="none" strokeWidth="2" strokeLinecap="round">
              <path d="M150 26 a16 16 0 0 1 0 22" />
              <path d="M158 18 a28 28 0 0 1 0 38" />
            </g>
            <rect x="136" y="30" width="6" height="40" rx="3" fill="#3a3f55" />
            <rect x="40" y="64" width="160" height="170" rx="22" fill="#1a1f33" stroke="var(--accent-gold)" strokeWidth="2" />
            <rect x="56" y="82" width="128" height="70" rx="8" fill="#07080d" stroke="#2a2f44" />
            <text x="120" y="108" textAnchor="middle" className="twin__screen-label">STAB.</text>
            <text x="120" y="136" textAnchor="middle" className={`twin__screen-value ${alertLed ? 'is-alert' : ''}`}>
              {live.stabilityValue.toFixed(1)}%
            </text>
            {[
              { cx: 80, label: 'PWR', on: !paused, color: '#6ee7a8' },
              { cx: 120, label: 'LINK', on: linkBlink, color: '#5ee7ff' },
              { cx: 160, label: 'ALRT', on: alertLed, color: '#ff4d6d' },
            ].map((led) => (
              <g key={led.label}>
                <circle cx={led.cx} cy="178" r="8" fill={led.on ? led.color : '#2a2f44'} className={led.on ? 'twin__led is-on' : 'twin__led'} style={{ color: led.color }} />
                <text x={led.cx} y="202" textAnchor="middle" className="twin__led-label">
                  {led.label}
                </text>
              </g>
            ))}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={i} x={62 + i * 20} y="216" width="10" height="4" rx="2" fill="#2a2f44" />
            ))}
            <text x="120" y="252" textAnchor="middle" className="twin__model">
              CHRONO-SENSOR M-46
            </text>
          </svg>
          <dl className="twin__specs">
            <div>
              <dt>Firmware</dt>
              <dd className="mono">v4.6.2046</dd>
            </div>
            <div>
              <dt>Batterie</dt>
              <dd className="mono">{battery}%</dd>
            </div>
            <div>
              <dt>Uptime</dt>
              <dd className="mono">
                {Math.floor(uptime / 60)}m{String(uptime % 60).padStart(2, '0')}s
              </dd>
            </div>
            <div>
              <dt>Source</dt>
              <dd className="mono">{source === 'server' ? 'API /iot' : source === 'local' ? 'Simulation locale' : '...'}</dd>
            </div>
          </dl>
          <div className="twin__controls">
            <button className="btn btn--ghost btn--sm" onClick={() => setPaused((p) => !p)}>
              <Icon name={paused ? 'play' : 'pause'} size={14} /> {paused ? 'Reprendre le flux' : 'Suspendre le flux'}
            </button>
            <button className="btn btn--holo btn--sm" onClick={calibrate} disabled={calibrating}>
              <Icon name="refresh" size={14} /> {calibrating ? 'Calibration...' : 'Calibrer'}
            </button>
          </div>
        </section>

        <section className="twin__gauges" aria-label="Mesures en temps réel">
          {(Object.keys(METRICS) as Metric[]).map((m) => (
            <RadialGauge
              key={m}
              value={live[m]}
              max={METRICS[m].max}
              label={METRICS[m].label}
              unit={METRICS[m].unit}
              alert={METRICS[m].warn(live[m])}
            />
          ))}
          <div className={`twin__alert ${anomalies > 0 ? 'is-on' : ''}`} role="status">
            <Icon name={anomalies > 0 ? 'alert' : 'check'} size={18} />
            {anomalies > 0
              ? `${anomalies} mesure(s) anormale(s) dans l'historique : perturbation des basses fréquences de la salle Rave (étage 2).`
              : raveVisited
                ? 'Synchronisation du pic d’anomalie en cours...'
                : 'Continuum stable. Aucune perturbation détectée dans les salles visitées.'}
          </div>
        </section>
      </div>

      <section className="twin__history panel" aria-label="Historique">
        <header className="twin__history-head">
          <h3>Historique des mesures</h3>
          <div className="twin__tabs" role="tablist" aria-label="Capteur affiché">
            {(Object.keys(METRICS) as Metric[]).map((m) => (
              <button key={m} role="tab" aria-selected={metric === m} className={`twin__tab ${metric === m ? 'is-active' : ''}`} onClick={() => setMetric(m)}>
                {METRICS[m].label} <small>({METRICS[m].unit})</small>
              </button>
            ))}
          </div>
        </header>
        <HistoryChart readings={readings} metric={metric} />
        <details className="twin__table">
          <summary>Voir les 10 dernières mesures en tableau</summary>
          <table>
            <thead>
              <tr>
                <th>Heure</th>
                <th>Stabilité (%)</th>
                <th>Densité (TB/s)</th>
                <th>Résonance (dB)</th>
                <th>État</th>
              </tr>
            </thead>
            <tbody>
              {readings
                .slice(-10)
                .reverse()
                .map((r) => (
                  <tr key={r.id} className={r.anomalyDetected ? 'is-anomaly' : ''}>
                    <td className="mono">{new Date(r.recordedAt).toLocaleTimeString('fr-FR')}</td>
                    <td className="mono">{r.stabilityValue.toFixed(1)}</td>
                    <td className="mono">{r.memoryDensity.toFixed(1)}</td>
                    <td className="mono">{r.acousticLevel.toFixed(1)}</td>
                    <td>{r.anomalyDetected ? 'Anomalie' : 'Nominal'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </details>
      </section>

      <section className="twin__console" aria-label="Trames MQTT">
        <header className="mono">MQTT / {MQTT_TOPIC}</header>
        <ul>
          {frames.map((f, i) => (
            <li key={`${f}-${i}`} className="mono">
              {f}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
