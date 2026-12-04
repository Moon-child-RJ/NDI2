import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import type { AnomalyId, DoorStatus, PenguinConfig, PenguinExpression, View, VisitorState } from '../types/museum';
import { ANOMALIES } from '../data/anomaliesData';
import { createVisitor, fetchVisitor, saveVisitor } from '../services/api';

/* =====================================================================
   Etat global du musee : logique metier pure (reducer) + persistance.
   Aucun style ici : la couche visuelle ne fait que lire cet etat.
   ===================================================================== */

const STORAGE_KEY = 'chrono-musee:visitor';
const DECAY_INTERVAL_MS = 30_000;
export const MIN_LUCIDITY = 5;
export const FRAGMENTS_FOR_ARCHIVE = 5;

export const DEFAULT_PENGUIN: PenguinConfig = {
  plumage: '#1f2a44',
  belly: '#f3ecdd',
  headwear: 'none',
  accessory: 'bowtie',
};

const INITIAL_VISITOR: VisitorState = {
  id: null,
  username: '',
  penguin: DEFAULT_PENGUIN,
  unlockedDoors: [],
  visitedDoors: [],
  foundAnomalies: [],
  memoryScore: 50,
  memoryFragments: 0,
  secretArchiveUnlocked: false,
  onboarded: false,
};

export interface GuideLine {
  key: number;
  text: string;
  expression: PenguinExpression;
  /** Interlocuteur autre que Popo (discussion alternee) */
  speaker?: string;
  penguin?: PenguinConfig;
  /** Repliques suivantes de la discussion */
  queue?: ConversationLine[];
}

/** Une replique de discussion : sans speaker, c'est Popo qui parle */
export interface ConversationLine {
  text: string;
  expression?: PenguinExpression;
  speaker?: string;
  penguin?: PenguinConfig;
}

export interface Toast {
  key: number;
  text: string;
  tone: 'info' | 'success' | 'anomaly';
}

interface UiState {
  view: View;
  /** Incremente a chaque deplacement : remonte la scene meme sur le meme etage */
  viewSeq: number;
  mapOpen: boolean;
  notebookOpen: boolean;
  customizerOpen: boolean;
  glitched: boolean;
  guide: GuideLine | null;
  toasts: Toast[];
}

interface State {
  visitor: VisitorState;
  ui: UiState;
}

type Action =
  | { type: 'hydrate'; visitor: Partial<VisitorState> }
  | { type: 'complete-onboarding'; username: string }
  | { type: 'set-id'; id: string }
  | { type: 'set-penguin'; config: PenguinConfig }
  | { type: 'go'; view: View }
  | { type: 'unlock'; doorId: number }
  | { type: 'visit'; doorId: number }
  | { type: 'lucidity'; delta: number }
  | { type: 'find-anomaly'; id: AnomalyId }
  | { type: 'add-fragment' }
  | { type: 'toggle'; key: 'mapOpen' | 'notebookOpen' | 'customizerOpen'; value?: boolean }
  | { type: 'glitch'; value: boolean }
  | { type: 'say'; line: GuideLine | null }
  | { type: 'toast'; toast: Toast }
  | { type: 'dismiss-toast'; key: number }
  | { type: 'reset' };

const clampLucidity = (v: number) => Math.max(MIN_LUCIDITY, Math.min(100, v));
const addUnique = <T,>(list: T[], value: T) => (list.includes(value) ? list : [...list, value]);

function reducer(state: State, action: Action): State {
  const { visitor, ui } = state;
  switch (action.type) {
    case 'hydrate':
      return { ...state, visitor: { ...visitor, ...action.visitor } };
    case 'complete-onboarding':
      return {
        visitor: { ...visitor, username: action.username, onboarded: true },
        ui: { ...ui, view: { name: 'intro' } },
      };
    case 'set-id':
      return { ...state, visitor: { ...visitor, id: action.id } };
    case 'set-penguin':
      return { ...state, visitor: { ...visitor, penguin: action.config } };
    case 'go':
      return { ...state, ui: { ...ui, view: action.view, viewSeq: ui.viewSeq + 1, mapOpen: false } };
    case 'unlock':
      return { ...state, visitor: { ...visitor, unlockedDoors: addUnique(visitor.unlockedDoors, action.doorId) } };
    case 'visit': {
      const firstTime = !visitor.visitedDoors.includes(action.doorId);
      return {
        ...state,
        visitor: {
          ...visitor,
          unlockedDoors: addUnique(visitor.unlockedDoors, action.doorId),
          visitedDoors: addUnique(visitor.visitedDoors, action.doorId),
          memoryScore: clampLucidity(visitor.memoryScore + (firstTime ? 6 : 1)),
        },
      };
    }
    case 'lucidity':
      return { ...state, visitor: { ...visitor, memoryScore: clampLucidity(visitor.memoryScore + action.delta) } };
    case 'find-anomaly':
      if (visitor.foundAnomalies.includes(action.id)) return state;
      return {
        ...state,
        visitor: {
          ...visitor,
          foundAnomalies: [...visitor.foundAnomalies, action.id].sort() as AnomalyId[],
          memoryScore: clampLucidity(visitor.memoryScore + 5),
        },
      };
    case 'add-fragment': {
      const fragments = visitor.memoryFragments + 1;
      return {
        ...state,
        visitor: {
          ...visitor,
          memoryFragments: fragments,
          secretArchiveUnlocked: visitor.secretArchiveUnlocked || fragments >= FRAGMENTS_FOR_ARCHIVE,
          memoryScore: clampLucidity(visitor.memoryScore + 2),
        },
      };
    }
    case 'toggle':
      return { ...state, ui: { ...ui, [action.key]: action.value ?? !ui[action.key] } };
    case 'glitch':
      return { ...state, ui: { ...ui, glitched: action.value } };
    case 'say':
      return { ...state, ui: { ...ui, guide: action.line } };
    case 'toast':
      return { ...state, ui: { ...ui, toasts: [...ui.toasts.slice(-3), action.toast] } };
    case 'dismiss-toast':
      return { ...state, ui: { ...ui, toasts: ui.toasts.filter((t) => t.key !== action.key) } };
    case 'reset':
      return initState(true);
    default:
      return state;
  }
}

function loadVisitor(): Partial<VisitorState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<VisitorState>) : null;
  } catch {
    return null;
  }
}

function initState(fresh = false): State {
  const saved = fresh ? null : loadVisitor();
  const visitor: VisitorState = { ...INITIAL_VISITOR, ...(saved ?? {}) };
  const view: View = visitor.onboarded ? { name: 'hall' } : { name: 'onboarding' };
  return {
    visitor,
    ui: {
      view,
      viewSeq: 0,
      mapOpen: false,
      notebookOpen: false,
      customizerOpen: false,
      glitched: false,
      guide: null,
      toasts: [],
    },
  };
}

/* ---------------- Contexte ---------------- */

interface MuseumApi {
  visitor: VisitorState;
  ui: UiState;
  completeOnboarding: (username: string) => void;
  setPenguin: (config: PenguinConfig) => void;
  go: (view: View) => void;
  unlockDoor: (doorId: number) => void;
  visitDoor: (doorId: number) => void;
  adjustLucidity: (delta: number) => void;
  reportAnomaly: (id: AnomalyId) => void;
  addFragment: () => void;
  toggle: (key: 'mapOpen' | 'notebookOpen' | 'customizerOpen', value?: boolean) => void;
  setGlitched: (value: boolean) => void;
  say: (text: string, expression?: PenguinExpression) => void;
  hush: () => void;
  /** Discussion alternee entre Popo et un autre personnage, affichee replique par replique */
  converse: (lines: ConversationLine[]) => void;
  /** Passe a la replique suivante (ou ferme la discussion) */
  nextLine: () => void;
  notify: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (key: number) => void;
  doorStatus: (doorId: number) => DoorStatus;
  resetVisit: () => void;
}

const MuseumContext = createContext<MuseumApi | null>(null);

let keySeq = 1;

export function MuseumProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initState());
  const { visitor, ui } = state;
  const lastCreateAttempt = useRef(0);

  /* Persistance locale immediate */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visitor));
  }, [visitor]);

  /* Recuperation du profil serveur au demarrage */
  useEffect(() => {
    if (!visitor.id) return;
    let cancelled = false;
    fetchVisitor(visitor.id).then((remote) => {
      if (!remote || cancelled) return;
      dispatch({
        type: 'hydrate',
        visitor: {
          unlockedDoors: Array.from(new Set([...visitor.unlockedDoors, ...remote.unlockedDoors])),
          visitedDoors: Array.from(new Set([...visitor.visitedDoors, ...remote.visitedDoors])),
          foundAnomalies: Array.from(new Set([...visitor.foundAnomalies, ...remote.foundAnomalies])) as AnomalyId[],
        },
      });
    });
    return () => {
      cancelled = true;
    };
    // Volontairement execute une seule fois au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Synchronisation serveur (debounce) */
  useEffect(() => {
    if (!visitor.onboarded) return;
    const timer = window.setTimeout(async () => {
      if (!visitor.id) {
        if (Date.now() - lastCreateAttempt.current < 30_000) return;
        lastCreateAttempt.current = Date.now();
        const created = await createVisitor(visitor.username || 'Visiteur', visitor.penguin);
        if (created) dispatch({ type: 'set-id', id: created.id });
        return;
      }
      await saveVisitor(visitor.id, visitor);
    }, 800);
    return () => clearTimeout(timer);
  }, [visitor]);

  /* Les souvenirs s'effacent avec le temps */
  const exploring = ui.view.name !== 'onboarding' && ui.view.name !== 'intro';
  useEffect(() => {
    if (!exploring) return;
    const id = window.setInterval(() => dispatch({ type: 'lucidity', delta: -1 }), DECAY_INTERVAL_MS);
    return () => clearInterval(id);
  }, [exploring]);

  const notify = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const key = keySeq++;
    dispatch({ type: 'toast', toast: { key, text, tone } });
    window.setTimeout(() => dispatch({ type: 'dismiss-toast', key }), 4200);
  }, []);

  const reportAnomaly = useCallback(
    (id: AnomalyId) => {
      if (visitor.foundAnomalies.includes(id)) return;
      dispatch({ type: 'find-anomaly', id });
      const found = visitor.foundAnomalies.length + 1;
      notify(`Anomalie consignée dans le carnet d'enquête (${found}/${ANOMALIES.length})`, 'anomaly');
    },
    [visitor.foundAnomalies, notify],
  );

  const doorStatus = useCallback(
    (doorId: number): DoorStatus => {
      const anomalyHere = ANOMALIES.some((a) => a.doorId === doorId && visitor.foundAnomalies.includes(a.id));
      if (anomalyHere) return 'anomaly';
      if (visitor.visitedDoors.includes(doorId)) return 'visited';
      if (visitor.unlockedDoors.includes(doorId)) return 'unlocked';
      return 'locked';
    },
    [visitor.foundAnomalies, visitor.visitedDoors, visitor.unlockedDoors],
  );

  const api = useMemo<MuseumApi>(
    () => ({
      visitor,
      ui,
      completeOnboarding: (username) => dispatch({ type: 'complete-onboarding', username }),
      setPenguin: (config) => dispatch({ type: 'set-penguin', config }),
      go: (view) => {
        dispatch({ type: 'go', view });
        window.scrollTo({ top: 0 });
      },
      unlockDoor: (doorId) => dispatch({ type: 'unlock', doorId }),
      visitDoor: (doorId) => dispatch({ type: 'visit', doorId }),
      adjustLucidity: (delta) => dispatch({ type: 'lucidity', delta }),
      reportAnomaly,
      addFragment: () => dispatch({ type: 'add-fragment' }),
      toggle: (key, value) => dispatch({ type: 'toggle', key, value }),
      setGlitched: (value) => dispatch({ type: 'glitch', value }),
      say: (text, expression = 'neutral') =>
        dispatch({
          type: 'say',
          line: { key: keySeq++, text: text.split('{name}').join(visitor.username || 'Visiteur'), expression },
        }),
      hush: () => dispatch({ type: 'say', line: null }),
      converse: (lines) => {
        const [first, ...rest] = lines;
        if (!first) return;
        dispatch({ type: 'say', line: { key: keySeq++, expression: first.expression ?? 'happy', text: first.text, speaker: first.speaker, penguin: first.penguin, queue: rest } });
      },
      nextLine: () => {
        const [first, ...rest] = ui.guide?.queue ?? [];
        if (!first) dispatch({ type: 'say', line: null });
        else dispatch({ type: 'say', line: { key: keySeq++, expression: first.expression ?? 'happy', text: first.text, speaker: first.speaker, penguin: first.penguin, queue: rest } });
      },
      notify,
      dismissToast: (key) => dispatch({ type: 'dismiss-toast', key }),
      doorStatus,
      resetVisit: () => {
        localStorage.removeItem(STORAGE_KEY);
        dispatch({ type: 'reset' });
      },
    }),
    [visitor, ui, reportAnomaly, notify, doorStatus],
  );

  return <MuseumContext.Provider value={api}>{children}</MuseumContext.Provider>;
}

export function useMuseum(): MuseumApi {
  const ctx = useContext(MuseumContext);
  if (!ctx) throw new Error('useMuseum doit etre utilise dans <MuseumProvider>');
  return ctx;
}
