/* =====================================================================
   Musique de chaque salle. Un "preset" decrit un petit morceau en
   boucle, joue par le synthetiseur de salle (services/roomSynth.ts) :
   tempo, accords (notes MIDI, une mesure par accord), basse, melodie,
   nappe et batterie (motifs de 16 pas, x = coup, . = silence).
   Pour changer l'ambiance sonore d'une salle : modifier son preset ici.
   ===================================================================== */

export interface MusicPreset {
  /** Style affiche dans la salle */
  style: string;
  bpm: number;
  /** Retard des contretemps, 0 a 0.3 (swing) */
  swing?: number;
  /** Accords en notes MIDI, un par mesure, joues en boucle */
  chords: number[][];
  bass?: {
    wave: OscillatorType;
    /** 16 pas : decalage en demi-tons depuis la fondamentale de l'accord (une octave plus bas), null = silence */
    steps: (number | null)[];
    gain?: number;
  };
  lead?: {
    wave: OscillatorType;
    /** 16 pas : indice dans les notes de l'accord (au-dela, octave superieure), null = silence */
    steps: (number | null)[];
    gain?: number;
    /** Duree de la note en secondes */
    decay?: number;
    octave?: number;
  };
  pad?: { wave: OscillatorType; gain?: number; cutoff?: number };
  drums?: { kick?: string; snare?: string; hat?: string; perc?: string };
  /** Echo : 0 (sec) a 0.5 (spacieux) */
  delay?: number;
}

const _ = null;

export const ROOM_MUSIC: Record<number, MusicPreset> = {
  /* ---- Etage 1 : 2006-2020 ---- */
  1: {
    style: 'Électro indé de FabLab',
    bpm: 112,
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
    bass: { wave: 'square', steps: [0, _, 0, _, 12, _, 0, _, 0, _, 0, _, 12, _, 7, _], gain: 0.16 },
    lead: { wave: 'square', steps: [0, _, 1, 2, _, 1, 0, _, 2, _, 3, _, 2, 1, _, _], gain: 0.06, decay: 0.18, octave: 1 },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' },
    delay: 0.2,
  },
  2: {
    style: 'Pop synthétique 2007',
    bpm: 118,
    chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]],
    bass: { wave: 'sawtooth', steps: [0, _, _, 0, _, _, 0, _, 0, _, _, 0, _, _, 7, _], gain: 0.13 },
    lead: { wave: 'triangle', steps: [2, _, 3, _, 4, _, 3, 2, _, _, 1, _, 2, _, _, _], gain: 0.09, decay: 0.3, octave: 1 },
    pad: { wave: 'sawtooth', gain: 0.025, cutoff: 1400 },
    drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    delay: 0.15,
  },
  3: {
    style: 'Lo-fi de bibliothèque',
    bpm: 78,
    swing: 0.22,
    chords: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]],
    bass: { wave: 'sine', steps: [0, _, _, _, _, _, 7, _, 0, _, _, _, 5, _, _, _], gain: 0.28 },
    lead: { wave: 'triangle', steps: [_, _, 3, _, _, 2, _, _, _, 1, _, _, 2, _, _, _], gain: 0.07, decay: 0.6 },
    pad: { wave: 'triangle', gain: 0.05, cutoff: 900 },
    drums: { kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    delay: 0.25,
  },
  4: {
    style: 'Chiptune 8 bits',
    bpm: 140,
    chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
    bass: { wave: 'triangle', steps: [0, _, 12, _, 0, _, 12, _, 0, _, 12, _, 0, _, 12, _], gain: 0.22 },
    lead: { wave: 'square', steps: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 3], gain: 0.05, decay: 0.09, octave: 1 },
    drums: { kick: 'x.......x.......', snare: '....x.......x...', perc: 'x.x.x.x.x.x.x.x.' },
    delay: 0.1,
  },
  5: {
    style: 'Techno minimale de salle de contrôle',
    bpm: 124,
    chords: [[57, 64], [57, 64], [55, 62], [53, 60]],
    bass: { wave: 'sine', steps: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, 0, _, _], gain: 0.3 },
    lead: { wave: 'sine', steps: [3, _, _, _, _, _, 4, _, _, _, _, _, 3, _, 2, _], gain: 0.08, decay: 0.12, octave: 1 },
    drums: { kick: 'x...x...x...x...', hat: '..x...x...x...x.', perc: '.....x.......x..' },
    delay: 0.35,
  },
  /* ---- Etage 2 : 2020-2035 ---- */
  6: {
    style: 'Funk de garage',
    bpm: 104,
    swing: 0.12,
    chords: [[52, 56, 59, 62], [57, 61, 64, 67]],
    bass: { wave: 'sawtooth', steps: [0, _, 0, 12, _, 10, _, 7, 0, _, _, 0, 3, _, 5, _], gain: 0.16 },
    lead: { wave: 'square', steps: [_, 2, _, 2, _, _, 3, _, _, 2, _, 2, _, 1, _, _], gain: 0.05, decay: 0.08, octave: 1 },
    drums: { kick: 'x..x..x...x.....', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx' },
    delay: 0.08,
  },
  7: {
    style: 'Ambient de forêt, kalimba',
    bpm: 88,
    chords: [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]],
    lead: { wave: 'sine', steps: [0, _, 2, _, 4, _, _, 3, _, 1, _, _, 2, _, 5, _], gain: 0.1, decay: 0.8, octave: 1 },
    pad: { wave: 'sine', gain: 0.06, cutoff: 1200 },
    drums: { perc: '..x.....x.x.....' },
    delay: 0.4,
  },
  8: {
    style: 'Synthwave nocturne',
    bpm: 100,
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [52, 55, 59]],
    bass: { wave: 'sawtooth', steps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], gain: 0.09 },
    lead: { wave: 'sawtooth', steps: [2, _, _, _, 1, _, _, _, 0, _, _, _, 1, _, 2, _], gain: 0.04, decay: 0.5, octave: 1 },
    pad: { wave: 'sawtooth', gain: 0.03, cutoff: 1000 },
    drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.' },
    delay: 0.3,
  },
  9: {
    style: 'Dub aquatique',
    bpm: 84,
    chords: [[50, 53, 57], [50, 53, 57], [55, 58, 62], [57, 60, 64]],
    bass: { wave: 'sine', steps: [0, _, _, _, _, _, 0, _, 7, _, _, _, 5, _, _, _], gain: 0.34 },
    lead: { wave: 'triangle', steps: [_, _, _, _, 2, _, _, _, _, _, _, _, 2, _, 1, _], gain: 0.07, decay: 0.4, octave: 1 },
    drums: { kick: 'x.........x.....', snare: '........x.......', hat: '..x...x...x...x.' },
    delay: 0.5,
  },
  10: {
    style: 'Hard-tech / Acid',
    bpm: 152,
    chords: [[45]],
  },
  /* ---- Etage 3 : 2035-2046 ---- */
  11: {
    style: 'Arpège de fusion, transe douce',
    bpm: 128,
    chords: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]],
    bass: { wave: 'sawtooth', steps: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, _], gain: 0.13 },
    lead: { wave: 'sawtooth', steps: [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3], gain: 0.035, decay: 0.12, octave: 1 },
    pad: { wave: 'sawtooth', gain: 0.03, cutoff: 1800 },
    drums: { kick: 'x...x...x...x...', hat: '..x...x...x...x.', snare: '....x.......x...' },
    delay: 0.3,
  },
  12: {
    style: 'Nappes spatiales',
    bpm: 70,
    chords: [[48, 55, 62, 67], [53, 60, 64, 69], [50, 57, 62, 65], [55, 62, 67, 71]],
    lead: { wave: 'sine', steps: [4, _, _, _, _, _, _, _, 3, _, _, _, 5, _, _, _], gain: 0.07, decay: 1.4, octave: 1 },
    pad: { wave: 'triangle', gain: 0.08, cutoff: 1600 },
    delay: 0.5,
  },
  13: {
    style: 'Piano apaisé de laboratoire',
    bpm: 92,
    chords: [[60, 64, 67, 71], [65, 69, 72, 76], [57, 60, 64, 67], [62, 65, 69, 72]],
    bass: { wave: 'sine', steps: [0, _, _, _, _, _, _, _, 7, _, _, _, _, _, _, _], gain: 0.22 },
    lead: { wave: 'triangle', steps: [0, _, 1, _, 2, _, 3, _, 2, _, 1, _, 2, _, _, _], gain: 0.09, decay: 0.7 },
    drums: { perc: '....x.......x...' },
    delay: 0.3,
  },
  14: {
    style: 'Marche pizzicato de l’hémicycle',
    bpm: 96,
    chords: [[55, 59, 62], [60, 64, 67], [57, 60, 64], [62, 66, 69]],
    bass: { wave: 'triangle', steps: [0, _, 7, _, 0, _, 7, _, 0, _, 7, _, 0, _, 7, _], gain: 0.2 },
    lead: { wave: 'triangle', steps: [2, _, 2, 3, 4, _, 2, _, 3, _, 3, 4, 5, _, 3, _], gain: 0.08, decay: 0.15, octave: 1 },
    drums: { kick: 'x.......x.......', snare: '....x.x.....x...' },
    delay: 0.15,
  },
  15: {
    style: 'Clavecin du conservateur',
    bpm: 104,
    chords: [[62, 65, 69], [57, 61, 64], [58, 62, 65], [55, 58, 62]],
    bass: { wave: 'triangle', steps: [0, _, _, _, 0, _, _, _, 0, _, _, _, 0, _, _, _], gain: 0.2 },
    lead: { wave: 'sawtooth', steps: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 0, 1], gain: 0.03, decay: 0.14, octave: 1 },
    delay: 0.12,
  },
};
