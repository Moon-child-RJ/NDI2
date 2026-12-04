import { useEffect, useRef, useState } from 'react';
import type { DialogueChoice, PenguinConfig, PenguinExpression } from '../../types/museum';
import { PenguinGuide } from './PenguinGuide';
import { Icon } from '../common/Icon';
import './visual-novel.css';

/* =====================================================================
   Boite de dialogue facon visual novel : portrait expressif a gauche,
   texte en machine a ecrire, choix de reponses.
   ===================================================================== */

interface DialogueBoxProps {
  speaker: string;
  text: string;
  expression: PenguinExpression;
  penguin: PenguinConfig;
  choices?: DialogueChoice[];
  onChoice?: (choice: DialogueChoice) => void;
  onNext?: () => void;
  onClose?: () => void;
  /** Cache le portrait (le pingouin est sorti de la boite pour jouer) */
  hidePortrait?: boolean;
  compact?: boolean;
  /** Portrait a droite : l'interlocuteur de Popo dans une discussion */
  side?: 'left' | 'right';
  /** Discussion alternee : Entree fait avancer la discussion */
  conversation?: boolean;
  /** Repliques restantes dans la discussion */
  remaining?: number;
}

const CHAR_DELAY_MS = 18;

export function DialogueBox({
  speaker,
  text,
  expression,
  penguin,
  choices,
  onChoice,
  onNext,
  onClose,
  hidePortrait = false,
  compact = false,
  side = 'left',
  conversation = false,
  remaining = 0,
}: DialogueBoxProps) {
  const [shown, setShown] = useState(0);
  const done = shown >= text.length;
  const firstChoiceRef = useRef<HTMLButtonElement>(null);
  const glitched = expression === 'glitched';

  useEffect(() => {
    setShown(0);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShown(text.length);
      return;
    }
    const id = window.setInterval(() => {
      setShown((n) => {
        if (n >= text.length) {
          clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, CHAR_DELAY_MS);
    return () => clearInterval(id);
  }, [text]);

  useEffect(() => {
    if (done) firstChoiceRef.current?.focus({ preventScroll: true });
  }, [done]);

  const advance = () => {
    if (!done) {
      setShown(text.length);
      return;
    }
    if (!choices?.length) onNext?.();
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  /* Discussion : Entree fait avancer la discussion, ou que soit le focus */
  useEffect(() => {
    if (!conversation) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      if (e.target instanceof HTMLElement && e.target.closest('.dialogue, .modal-backdrop, input, textarea')) return;
      e.preventDefault();
      advanceRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [conversation]);

  return (
    <section
      className={`dialogue ${compact ? 'dialogue--compact' : ''} ${glitched ? 'dialogue--glitched' : ''} ${side === 'right' ? 'dialogue--right' : ''} ${conversation ? 'dialogue--conversation' : ''}`}
      data-conversation={conversation || undefined}
      aria-live="polite"
      aria-label={`Dialogue avec ${speaker}`}
    >
      {!hidePortrait && (
        <div className="dialogue__portrait" aria-hidden="true">
          <PenguinGuide config={penguin} expression={expression} size={compact ? 92 : 132} idPrefix={side === 'right' ? 'dlg-other-' : 'dlg-'} />
        </div>
      )}
      <div className="dialogue__panel panel">
        <header className="dialogue__header">
          <span className="dialogue__speaker">{speaker}</span>
          {onClose && (
            <button className="btn btn--icon btn--ghost" onClick={onClose} aria-label="Fermer le dialogue">
              <Icon name="close" size={16} />
            </button>
          )}
        </header>
        <p
          className={`dialogue__text ${glitched ? 'glitch-text' : ''}`}
          onClick={advance}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              advance();
            }
          }}
        >
          {text.slice(0, shown)}
          {!done && <span className="dialogue__caret" aria-hidden="true" />}
        </p>
        {done && choices && choices.length > 0 && (
          <div className="dialogue__choices" role="group" aria-label="Choix de réponse">
            {choices.map((choice, i) => (
              <button
                key={choice.label}
                ref={i === 0 ? firstChoiceRef : undefined}
                className="dialogue__choice"
                onClick={() => onChoice?.(choice)}
              >
                <span className="dialogue__choice-index mono">{i + 1}</span>
                {choice.label}
              </button>
            ))}
          </div>
        )}
        {done && (!choices || choices.length === 0) && onNext && (
          <button ref={firstChoiceRef} className="dialogue__next" onClick={onNext} aria-label="Continuer">
            {conversation && remaining > 0 ? 'Suite' : conversation ? 'Terminer' : 'Continuer'} <Icon name="arrow-right" size={16} />
          </button>
        )}
      </div>
    </section>
  );
}
