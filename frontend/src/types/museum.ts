/* =====================================================================
   Types metier de Boss Time
   ===================================================================== */

export type FloorId = 1 | 2 | 3;

export type DoorStatus = 'locked' | 'unlocked' | 'visited' | 'anomaly';

/** Micro-interaction Point & Click a resoudre avant d'ouvrir une porte. */
export type LockPuzzleType = 'painting' | 'clock' | 'statue' | 'badge';

export type RoomKind =
  | 'info'
  | 'animation'
  | 'dom-game'
  | 'iot'
  | 'maze'
  | 'rave'
  | 'curator';

export type AnimationScene = 'interfaces' | 'urban-forest' | 'space-elevator';

export type ArtifactKind =
  | 'open-source'
  | 'pocket-world'
  | 'lepine'
  | 'hydro-turbine'
  | 'fusion'
  | 'regenerative'
  | 'citizen-assembly';

export interface RoomSection {
  heading: string;
  body: string;
}

export interface Room {
  /** Identifiant global 1..15 : (etage - 1) * 5 + position */
  id: number;
  floor: FloorId;
  position: 1 | 2 | 3 | 4 | 5;
  kind: RoomKind;
  title: string;
  /** Annee ou periode affichee sur le cartel */
  year: string;
  subtitle: string;
  summary: string;
  sections: RoomSection[];
  lockPuzzle: LockPuzzleType;
  artifact?: ArtifactKind;
  scene?: AnimationScene;
  /** Courte phrase de Popo a l'entree de la salle */
  guideLine: string;
  /** Mention du defi partenaire integre a la salle */
  challenge?: string;
}

export interface Floor {
  id: FloorId;
  title: string;
  period: string;
  description: string;
}

/* ---------------- Guide pingouin ---------------- */

export type PenguinExpression = 'neutral' | 'happy' | 'worried' | 'proud' | 'glitched';
export type PenguinHeadwear = 'none' | 'monocle' | 'vr2035' | 'cap2006';
export type PenguinAccessory = 'none' | 'bowtie' | 'ecoscarf' | 'holobadge';

export interface PenguinConfig {
  plumage: string;
  belly?: string;
  headwear: PenguinHeadwear;
  accessory: PenguinAccessory;
}

/* ---------------- Dialogues ---------------- */

export type DialogueEffect =
  | 'open-customizer'
  | 'enter-hall'
  | 'close';

export interface DialogueChoice {
  label: string;
  next: string | null;
  /** Variation de la jauge de Lucidite Memorielle */
  lucidity?: number;
  effect?: DialogueEffect;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  expression: PenguinExpression;
  text: string;
  choices?: DialogueChoice[];
  /** Noeud suivant si aucun choix n'est propose */
  next?: string | null;
  effect?: DialogueEffect;
}

export type DialogueTree = Record<string, DialogueNode>;

/* ---------------- Anomalies (defi CESI) ---------------- */

export type AnomalyId = 1 | 2 | 3 | 4;

export interface AnomalyClue {
  id: AnomalyId;
  /** Indice affiche dans le carnet tant que l'anomalie n'est pas trouvee */
  hint: string;
  /** Texte revele une fois l'anomalie signalee */
  revealed: string;
  /** Porte concernee (0 = hall d'entree) */
  doorId: number;
}

/* ---------------- Progression et vues ---------------- */

export type View =
  | { name: 'onboarding' }
  | { name: 'intro' }
  /** spawn : point d'apparition de Popo sur la map ('entrance', 'elevator', 'door-N') */
  | { name: 'hall'; spawn?: string }
  | { name: 'corridor'; floor: FloorId; spawn?: string }
  | { name: 'room'; roomId: number }
  /** Toit-terrasse : ouvert une fois les 15 salles visitees */
  | { name: 'rooftop' };

export interface VisitorState {
  id: string | null;
  username: string;
  penguin: PenguinConfig;
  unlockedDoors: number[];
  visitedDoors: number[];
  foundAnomalies: AnomalyId[];
  memoryScore: number;
  memoryFragments: number;
  secretArchiveUnlocked: boolean;
  onboarded: boolean;
}

/* ---------------- API ---------------- */

/** Entree du Top 10 du Labyrinthe des Archives Oubliees */
export interface LaserScore {
  id: number;
  username: string;
  score: number;
  points: number;
  timeLeft: number;
  timeSeconds: number;
  mode: 'solo' | 'duo';
  createdAt: string;
}

export interface LaserGhost {
  username: string;
  score: number;
  ghostPath: [number, number][];
}

export interface TelemetryReading {
  id: number;
  sensorName: string;
  stabilityValue: number;
  memoryDensity: number;
  acousticLevel: number;
  anomalyDetected: boolean;
  recordedAt: string;
}

export interface TelemetryResponse {
  sensor: string;
  raveVisited: boolean;
  anomalies: number;
  readings: TelemetryReading[];
}
