/* =====================================================================
   Defi Brandak : contenu des ecrans d'onboarding (gabarit
   illustration + titre + texte + indicateur de progression).
   ===================================================================== */

export type OnboardingIllustration = 'time-travel' | 'museum' | 'memory';

export interface OnboardingSlide {
  illustration: OnboardingIllustration;
  eyebrow: string;
  title: string;
  text: string;
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    illustration: 'time-travel',
    eyebrow: 'Étape 1 sur 3',
    title: 'Vous revenez de 2046',
    text:
      "Un prompt saisi au hasard dans une obscure IA vous a projeté vingt ans dans le futur. Vous en revenez avec la mémoire pleine d'inventions, de découvertes et d'aventures humaines.",
  },
  {
    illustration: 'museum',
    eyebrow: 'Étape 2 sur 3',
    title: 'Un musée de 3 étages et 15 portes',
    text:
      "Le Chrono-Musée expose les réussites de l'Humanité entre 2006 et 2046. Ouvrez les portes dans l'ordre que vous voulez : salles d'exposition, scènes animées, mini-jeux.",
  },
  {
    illustration: 'memory',
    eyebrow: 'Étape 3 sur 3',
    title: 'Vos souvenirs s’effacent',
    text:
      "Votre jauge de Lucidité Mémorielle baisse avec le temps. Chaque salle visitée la ravive. Et gardez l'œil ouvert : certaines choses ne sont plus à leur place.",
  },
];
