import { useState } from 'react';
import { useMuseum } from '../../state/MuseumContext';
import { INTRO_DIALOGUE } from '../../data/dialoguesData';
import { audioEngine } from '../../services/audioEngine';
import { DialogueBox } from './DialogueBox';
import { PenguinGuide } from './PenguinGuide';
import { PenguinCustomizer } from './PenguinCustomizer';
import type { DialogueChoice } from '../../types/museum';
import './visual-novel.css';
import { MuseumBackdrop } from '../scenery/MuseumBackdrop';
import '../scenery/scenery.css';

/* =====================================================================
   Introduction facon visual novel : arbre de dialogues de Popo,
   choix influencant la Lucidite Memorielle, personnalisation du guide.
   ===================================================================== */

export function IntroScene() {
  const { visitor, adjustLucidity, setPenguin, go } = useMuseum();
  const [nodeId, setNodeId] = useState('start');
  const [customizing, setCustomizing] = useState(false);
  const [pendingNext, setPendingNext] = useState<string | null>(null);
  const node = INTRO_DIALOGUE[nodeId];
  const text = node.text.split('{name}').join(visitor.username);

  const enterHall = () => {
    audioEngine.playAmbient();
    go({ name: 'hall' });
  };

  const choose = (choice: DialogueChoice) => {
    if (choice.lucidity) adjustLucidity(choice.lucidity);
    if (choice.effect === 'enter-hall') {
      enterHall();
      return;
    }
    if (choice.effect === 'open-customizer') {
      setPendingNext(choice.next);
      setCustomizing(true);
      return;
    }
    if (choice.next) setNodeId(choice.next);
    else enterHall();
  };

  return (
    <div className="intro">
      <div className="scenery scenery--soft" aria-hidden="true"><MuseumBackdrop elevator /></div>
      <div className="intro__stage" aria-hidden="true">
        <div className="intro__arch" />
        <div className="intro__guide">
          <PenguinGuide config={visitor.penguin} expression={node.expression} size={240} idPrefix="intro-" />
        </div>
      </div>

      <DialogueBox
        speaker={node.speaker}
        text={text}
        expression={node.expression}
        penguin={visitor.penguin}
        choices={node.choices}
        onChoice={choose}
        onNext={() => (node.next ? setNodeId(node.next) : enterHall())}
        hidePortrait
      />

      {customizing && (
        <PenguinCustomizer
          initial={visitor.penguin}
          onSave={(config) => {
            setPenguin(config);
            setCustomizing(false);
            setNodeId(pendingNext ?? 'enter');
          }}
          onCancel={() => {
            setCustomizing(false);
            setNodeId('enter');
          }}
        />
      )}
    </div>
  );
}
