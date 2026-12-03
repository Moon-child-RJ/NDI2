import { useEffect } from 'react';
import { FRAGMENTS_FOR_ARCHIVE, useMuseum } from '../../state/MuseumContext';
import { ANOMALIES } from '../../data/anomaliesData';
import { Icon } from '../common/Icon';
import { EmptyState } from '../brandak/EmptyState';
import './layout.css';

/* Inventaire du visiteur et carnet d'enquete (anomalies du defi CESI). */
export function NotebookModal() {
  const { visitor, toggle, resetVisit, go } = useMuseum();
  const close = () => toggle('notebookOpen', false);
  const found = visitor.foundAnomalies;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && toggle('notebookOpen', false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="notebook-title" onClick={close}>
      <div className="modal panel notebook" onClick={(e) => e.stopPropagation()}>
        <header className="modal__header">
          <div>
            <span className="eyebrow">Inventaire de {visitor.username}</span>
            <h2 id="notebook-title">Carnet d'enquête</h2>
          </div>
          <button className="btn btn--icon btn--ghost" onClick={close} aria-label="Fermer le carnet">
            <Icon name="close" />
          </button>
        </header>

        <section className="notebook__inventory">
          <div className="notebook__stat">
            <span className="mono">{visitor.memoryFragments}</span>
            <small>Fragments de mémoire</small>
          </div>
          <div className="notebook__stat">
            <span className="mono">{visitor.visitedDoors.length}/15</span>
            <small>Salles visitées</small>
          </div>
          <div className="notebook__stat">
            <span className="mono">{found.length}/{ANOMALIES.length}</span>
            <small>Anomalies signalées</small>
          </div>
        </section>

        <section className="notebook__archive">
          <h3>
            <Icon name="spark" size={18} /> Archive secrète
          </h3>
          {visitor.secretArchiveUnlocked ? (
            <blockquote className="notebook__quote">
              « Le futur n'est pas un endroit où l'on va, c'est un endroit que l'on construit. Ce musée n'existe pas encore :
              c'est à vous, Nuitudiants de 2026, de le remplir. » Archive personnelle de Tux-46, 31 décembre 2046.
            </blockquote>
          ) : (
            <p className="notebook__muted">
              Collectez {FRAGMENTS_FOR_ARCHIVE} Fragments de Mémoire en faisant percuter les paragraphes par Tux-46 (Bibliothèque Vivante
              du Web ou Mode Exploration Libre). Progression : {Math.min(visitor.memoryFragments, FRAGMENTS_FOR_ARCHIVE)}/
              {FRAGMENTS_FOR_ARCHIVE}.
            </p>
          )}
        </section>

        <section>
          <h3>
            <Icon name="alert" size={18} /> Anomalies temporelles
          </h3>
          <p className="notebook__muted">
            Depuis votre retour, certaines choses du musée ne sont plus à leur place. Quand vous en repérez une, cliquez dessus pour la
            consigner.
          </p>
          {found.length === 0 && (
            <EmptyState
              art="notebook"
              title="Aucune anomalie consignée"
              text="Observez les illustrations, les cartels, l'horloge du hall... et votre guide."
            />
          )}
          <ol className="notebook__list">
            {ANOMALIES.map((a) => {
              const isFound = found.includes(a.id);
              return (
                <li key={a.id} className={isFound ? 'is-found' : ''}>
                  <span className="notebook__index mono">{String(a.id).padStart(2, '0')}</span>
                  <span>{isFound ? a.revealed : `Indice : ${a.hint}`}</span>
                  {isFound && <Icon name="check" size={16} />}
                </li>
              );
            })}
          </ol>
        </section>

        <footer className="notebook__footer">
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => {
              resetVisit();
              go({ name: 'onboarding' });
            }}
          >
            <Icon name="refresh" size={14} /> Recommencer la visite
          </button>
        </footer>
      </div>
    </div>
  );
}
