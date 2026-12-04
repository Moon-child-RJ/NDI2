import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { MuseumProvider, useMuseum } from './state/MuseumContext';
import { OnboardingScreen } from './components/brandak/OnboardingScreen';
import { SplashScreen } from './components/brandak/SplashScreen';
import { IntroScene } from './components/visual-novel/IntroScene';
import { DialogueBox } from './components/visual-novel/DialogueBox';
import { TopHud } from './components/layout/TopHud';
import { MuseumMap } from './components/map/MuseumMap';
import { MiniMapModal } from './components/layout/MiniMapModal';
import { NotebookModal } from './components/layout/NotebookModal';
import { RoomView } from './components/doors/RoomView';
import { RooftopParty } from './components/rooftop/RooftopParty';
import { allRoomsVisited } from './data/roomsData';
import { Icon } from './components/common/Icon';
import { GUIDE_NAME, LOW_LUCIDITY_LINE } from './data/dialoguesData';
import './components/games/games.css';

/* =====================================================================
   Composition des vues. La logique vit dans MuseumContext ; ce fichier
   ne fait qu'aiguiller vers les bons composants.
   ===================================================================== */

function MuseumApp() {
  const { visitor, ui, completeOnboarding, hush, say, dismissToast, notify, nextLine } = useMuseum();
  const warnedLow = useRef(false);

  /* Bonus : la 15e salle visitee ouvre le toit-terrasse */
  const roofOpen = allRoomsVisited(visitor.visitedDoors);
  const roofWasOpen = useRef(roofOpen);
  useEffect(() => {
    if (roofOpen && !roofWasOpen.current) notify("Les 15 salles sont visitées : le toit-terrasse est ouvert. Prenez l'ascenseur, touche T.", 'success');
    roofWasOpen.current = roofOpen;
  }, [roofOpen, notify]);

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
  const showGuide = ui.guide && view.name !== 'intro';

  return (
    <div className={`app-shell ${ui.glitched ? 'is-glitched' : ''}`}>
      <a className="sr-only" href="#main">
        Aller au contenu
      </a>
      <TopHud />
      <main id="main" className="app-main dom-game-host">
        {view.name === 'intro' && <IntroScene />}
        {view.name === 'hall' && <MuseumMap level={0} spawn={view.spawn} key={`hall-${ui.viewSeq}`} />}
        {view.name === 'corridor' && <MuseumMap level={view.floor} spawn={view.spawn} key={`floor-${view.floor}-${ui.viewSeq}`} />}
        {view.name === 'room' && <RoomView roomId={view.roomId} key={view.roomId} />}
        {view.name === 'rooftop' && <RooftopParty key={`roof-${ui.viewSeq}`} />}
      </main>

      {lucidity < 60 && <div className="memory-fade" style={fadeStyle} aria-hidden="true" />}

      {showGuide && ui.guide && (
        <DialogueBox
          key={ui.guide.key}
          speaker={ui.guide.speaker ?? (ui.glitched ? 'POPO // ERR' : GUIDE_NAME)}
          text={ui.guide.text}
          expression={ui.guide.expression}
          penguin={ui.guide.penguin ?? visitor.penguin}
          onClose={hush}
          onNext={ui.glitched && !ui.guide.queue ? undefined : ui.guide.queue?.length ? nextLine : hush}
          side={ui.guide.speaker ? 'right' : 'left'}
          conversation={ui.guide.queue !== undefined}
          remaining={ui.guide.queue?.length}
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
  const [launching, setLaunching] = useState(true);
  const endLaunch = useCallback(() => setLaunching(false), []);
  return (
    <MuseumProvider>
      <MuseumApp />
      {launching && <SplashScreen onDone={endLaunch} />}
    </MuseumProvider>
  );
}
