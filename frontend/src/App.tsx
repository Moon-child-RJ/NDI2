import { useEffect, useRef, type CSSProperties } from 'react';
import { MuseumProvider, useMuseum } from './state/MuseumContext';
import { OnboardingScreen } from './components/brandak/OnboardingScreen';
import { IntroScene } from './components/visual-novel/IntroScene';
import { DialogueBox } from './components/visual-novel/DialogueBox';
import { TopHud } from './components/layout/TopHud';
import { EntranceHall } from './components/layout/EntranceHall';
import { MuseumCorridor } from './components/layout/MuseumCorridor';
import { MiniMapModal } from './components/layout/MiniMapModal';
import { NotebookModal } from './components/layout/NotebookModal';
import { RoomView } from './components/doors/RoomView';
import { PenguinDomGame } from './components/games/PenguinDomGame';
import { Icon } from './components/common/Icon';
import { GUIDE_NAME, LOW_LUCIDITY_LINE } from './data/dialoguesData';
import './components/games/games.css';

/* =====================================================================
   Composition des vues. La logique vit dans MuseumContext ; ce fichier
   ne fait qu'aiguiller vers les bons composants.
   ===================================================================== */

function MuseumApp() {
  const { visitor, ui, completeOnboarding, toggle, hush, say, dismissToast } = useMuseum();
  const mainRef = useRef<HTMLElement>(null);
  const warnedLow = useRef(false);

  /* Les souvenirs s'effacent : la page se desature quand la lucidite baisse */
  const lucidity = visitor.memoryScore;
  const fadeStyle = {
    '--memory-saturation': String(0.35 + (Math.min(lucidity, 60) / 60) * 0.65),
    '--memory-blur': lucidity < 20 ? `${((20 - lucidity) / 20) * 1.2}px` : '0px',
  } as CSSProperties;

  useEffect(() => {
    if (lucidity < 20 && !warnedLow.current && ui.view.name !== 'intro') {
      warnedLow.current = true;
      say(LOW_LUCIDITY_LINE, 'worried');
    }
    if (lucidity >= 30) warnedLow.current = false;
  }, [lucidity, ui.view.name, say]);

  if (ui.view.name === 'onboarding' || !visitor.onboarded) {
    return <OnboardingScreen penguin={visitor.penguin} onComplete={completeOnboarding} />;
  }

  const view = ui.view;
  const showGuide = ui.guide && view.name !== 'intro' && !ui.freeExplore;

  return (
    <div className={`app-shell ${ui.glitched ? 'is-glitched' : ''}`}>
      <a className="sr-only" href="#main">
        Aller au contenu
      </a>
      <TopHud />
      <main id="main" ref={mainRef} className="app-main dom-game-host">
        {view.name === 'intro' && <IntroScene />}
        {view.name === 'hall' && <EntranceHall />}
        {view.name === 'corridor' && <MuseumCorridor floor={view.floor} key={view.floor} />}
        {view.name === 'room' && <RoomView roomId={view.roomId} key={view.roomId} />}
      </main>

      {lucidity < 60 && <div className="memory-fade" style={fadeStyle} aria-hidden="true" />}

      {ui.freeExplore && (view.name === 'corridor' || view.name === 'hall') && (
        <PenguinDomGame containerRef={mainRef} onExit={() => toggle('freeExplore', false)} />
      )}

      {showGuide && ui.guide && (
        <DialogueBox
          key={ui.guide.key}
          speaker={ui.glitched ? 'TUX-46 // ERR' : GUIDE_NAME}
          text={ui.guide.text}
          expression={ui.guide.expression}
          penguin={visitor.penguin}
          onClose={hush}
          onNext={ui.glitched ? undefined : hush}
          compact
        />
      )}

      <div className="toasts" aria-live="polite">
        {ui.toasts.map((t) => (
          <div key={t.key} className={`toast toast--${t.tone}`} onClick={() => dismissToast(t.key)}>
            <Icon name={t.tone === 'anomaly' ? 'alert' : t.tone === 'success' ? 'check' : 'spark'} size={16} />
            {t.text}
          </div>
        ))}
      </div>

      {ui.mapOpen && <MiniMapModal />}
      {ui.notebookOpen && <NotebookModal />}
    </div>
  );
}

export default function App() {
  return (
    <MuseumProvider>
      <MuseumApp />
    </MuseumProvider>
  );
}
