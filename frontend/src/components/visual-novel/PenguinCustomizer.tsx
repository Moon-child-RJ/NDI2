import { useState } from 'react';
import type { PenguinAccessory, PenguinConfig, PenguinHeadwear } from '../../types/museum';
import { PenguinGuide } from './PenguinGuide';
import { Icon } from '../common/Icon';
import './visual-novel.css';

/* =====================================================================
   Personnalisation initiale du guide Tux-46 (plumage, couvre-chef,
   accessoire). La configuration est sauvegardee et appliquee partout.
   ===================================================================== */

export const PLUMAGE_OPTIONS: { value: string; label: string }[] = [
  { value: '#1f2a44', label: 'Bleu nuit' },
  { value: '#14161f', label: 'Encre classique' },
  { value: '#5b3a8c', label: 'Améthyste' },
  { value: '#1f6f6a', label: 'Lagon' },
  { value: '#8c3a3a', label: 'Bordeaux' },
  { value: '#6b6f80', label: 'Ardoise' },
];

export const HEADWEAR_OPTIONS: { value: PenguinHeadwear; label: string; era: string }[] = [
  { value: 'none', label: 'Aucun', era: 'Sobre' },
  { value: 'monocle', label: 'Monocle et haut-de-forme', era: 'Conservateur' },
  { value: 'vr2035', label: 'Casque VR', era: '2035' },
  { value: 'cap2006', label: 'Casquette rétro', era: '2006' },
];

export const ACCESSORY_OPTIONS: { value: PenguinAccessory; label: string }[] = [
  { value: 'none', label: 'Aucun' },
  { value: 'bowtie', label: 'Nœud papillon' },
  { value: 'ecoscarf', label: 'Écharpe écologique' },
  { value: 'holobadge', label: 'Badge holographique' },
];

interface PenguinCustomizerProps {
  initial: PenguinConfig;
  onSave: (config: PenguinConfig) => void;
  onCancel: () => void;
}

export function PenguinCustomizer({ initial, onSave, onCancel }: PenguinCustomizerProps) {
  const [config, setConfig] = useState<PenguinConfig>(initial);
  const update = <K extends keyof PenguinConfig>(key: K, value: PenguinConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }));

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="customizer-title">
      <div className="modal panel customizer">
        <header className="modal__header">
          <div>
            <span className="eyebrow">Atelier du conservateur</span>
            <h2 id="customizer-title">Personnaliser Tux-46</h2>
          </div>
          <button className="btn btn--icon btn--ghost" onClick={onCancel} aria-label="Fermer">
            <Icon name="close" />
          </button>
        </header>

        <div className="customizer__layout">
          <div className="customizer__preview">
            <div className="customizer__pedestal">
              <PenguinGuide config={config} expression="proud" size={220} idPrefix="custom-" />
            </div>
            <p className="customizer__caption mono">TUX-46 / CONSERVATEUR EN CHEF</p>
          </div>

          <div className="customizer__controls">
            <fieldset className="customizer__group">
              <legend>Couleur du plumage</legend>
              <div className="customizer__swatches">
                {PLUMAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={`customizer__swatch ${config.plumage === opt.value ? 'is-active' : ''}`}
                    style={{ background: opt.value }}
                    onClick={() => update('plumage', opt.value)}
                    aria-pressed={config.plumage === opt.value}
                    aria-label={opt.label}
                    title={opt.label}
                  />
                ))}
              </div>
            </fieldset>

            <fieldset className="customizer__group">
              <legend>Couvre-chef</legend>
              <div className="customizer__options">
                {HEADWEAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={`customizer__option ${config.headwear === opt.value ? 'is-active' : ''}`}
                    onClick={() => update('headwear', opt.value)}
                    aria-pressed={config.headwear === opt.value}
                  >
                    <span>{opt.label}</span>
                    <small className="mono">{opt.era}</small>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="customizer__group">
              <legend>Accessoire</legend>
              <div className="customizer__options">
                {ACCESSORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={`customizer__option ${config.accessory === opt.value ? 'is-active' : ''}`}
                    onClick={() => update('accessory', opt.value)}
                    aria-pressed={config.accessory === opt.value}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="customizer__actions">
              <button className="btn btn--ghost" onClick={onCancel}>
                Annuler
              </button>
              <button className="btn btn--primary" onClick={() => onSave(config)}>
                <Icon name="check" size={16} /> Valider ce style
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
