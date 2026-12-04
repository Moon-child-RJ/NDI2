import type { DialogueTree, PenguinExpression } from '../types/museum';

/* =====================================================================
   Arbres de dialogues de Popo (style visual novel)
   {name} est remplace par le pseudonyme du visiteur.
   ===================================================================== */

export const GUIDE_NAME = 'Popo';

export const INTRO_DIALOGUE: DialogueTree = {
  start: {
    id: 'start',
    speaker: GUIDE_NAME,
    expression: 'happy',
    text:
      "Ah, vous voilà enfin, {name} ! Bienvenue à Boss Time, le Musée des Réussites de l'Humanité. Je suis Popo, conservateur en chef. Et pingouin, accessoirement.",
    choices: [
      { label: 'Où suis-je exactement ?', next: 'where', lucidity: 5 },
      { label: 'Je me souviens de tout, pas besoin de guide.', next: 'overconfident', lucidity: -5 },
    ],
  },
  where: {
    id: 'where',
    speaker: GUIDE_NAME,
    expression: 'neutral',
    text:
      "Vous revenez d'un voyage en 2046. Votre esprit a gardé l'empreinte de tout ce que l'Humanité a accompli entre 2006 et 2046... mais ces souvenirs s'effacent déjà.",
    next: 'stakes',
  },
  overconfident: {
    id: 'overconfident',
    speaker: GUIDE_NAME,
    expression: 'worried',
    text:
      "Vraiment ? Alors dites-moi en quelle année l'ascenseur spatial a été inauguré. ... Voilà. Les souvenirs du futur sont volatils, {name}. Ils s'effacent déjà.",
    next: 'stakes',
  },
  stakes: {
    id: 'stakes',
    speaker: GUIDE_NAME,
    expression: 'worried',
    text:
      "Regardez la jauge de Lucidité Mémorielle, en haut de l'écran. Chaque salle visitée la ravive. Si vous traînez, elle baisse. Le musée compte trois étages et quinze portes.",
    choices: [
      { label: 'Je veux sauver ces souvenirs. Allons-y.', next: 'motivated', lucidity: 10 },
      { label: 'Pourquoi devrais-je les sauver ?', next: 'why', lucidity: 3 },
      { label: 'Franchement, ça m’est égal.', next: 'indifferent', lucidity: -10 },
    ],
  },
  why: {
    id: 'why',
    speaker: GUIDE_NAME,
    expression: 'proud',
    text:
      "Parce que ces réussites ne sont pas encore arrivées. En les transmettant aux Nuitudiants de 2026, vous les aiderez à construire ce futur. Vous êtes notre seul pont entre les deux époques.",
    next: 'motivated',
  },
  indifferent: {
    id: 'indifferent',
    speaker: GUIDE_NAME,
    expression: 'worried',
    text:
      "Hmm. C'est souvent ce que disent les visiteurs juste avant d'oublier leur propre nom. Faites-moi confiance : une salle, une seule, et vous changerez d'avis.",
    next: 'customize',
  },
  motivated: {
    id: 'motivated',
    speaker: GUIDE_NAME,
    expression: 'happy',
    text: "Voilà qui me plaît ! Avant d'entrer dans le hall, une petite formalité de conservateur...",
    next: 'customize',
  },
  customize: {
    id: 'customize',
    speaker: GUIDE_NAME,
    expression: 'neutral',
    text: 'Souhaitez-vous personnaliser l’apparence de votre guide avant de débuter la visite ?',
    choices: [
      { label: 'Oui', next: 'after-custom', effect: 'open-customizer', lucidity: 2 },
      { label: 'Non', next: 'enter' },
    ],
  },
  'after-custom': {
    id: 'after-custom',
    speaker: GUIDE_NAME,
    expression: 'proud',
    text: "Magnifique. Je ne me suis jamais trouvé aussi élégant. Ce style me suivra dans toutes les salles.",
    next: 'enter',
  },
  enter: {
    id: 'enter',
    speaker: GUIDE_NAME,
    expression: 'happy',
    text:
      "Le hall d'entrée vous attend. Explorez les portes dans l'ordre que vous voulez, et ouvrez l'œil : depuis votre retour, certaines choses ici ne sont plus tout à fait... à leur place.",
    choices: [{ label: 'Entrer dans le hall', next: null, effect: 'enter-hall' }],
  },
};

/** Messages de la salle Rave : le guide est perturbe par les basses frequences. */
export const GLITCH_LINES: string[] = [
  'ERREUR_FLUX_1998 : Mémoire non conforme au registre 2046',
  'Bi3nv3nu3 d4ns l4 s4ll3... non... BIENVENUE... d4ns',
  'Les b4ss3s fréq... fréquences d3st4b1l1s3nt l4 m4tr1c3 t3mp0r3ll3',
  '>> SEGFAULT_TEMPOREL @ 0x2046 : souvenir introuvable',
  'J3 n3 su1s p4s un p1ngou1n. J3 su1s un p1ngou1n. J3 su1s...',
  'ERREUR_FLUX_1998 : horodatage antérieur à la création du musée',
];

/** Inversion et corruption aleatoire d'un texte pour l'etat glitched. */
export function corruptText(text: string, intensity = 0.25): string {
  const swaps: Record<string, string> = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7' };
  return text
    .split('')
    .map((ch) => {
      const lower = ch.toLowerCase();
      if (swaps[lower] && Math.random() < intensity) return swaps[lower];
      if (Math.random() < intensity / 6) return String.fromCharCode(0x2591 + Math.floor(Math.random() * 3));
      return ch;
    })
    .join('');
}

export const RAVE_EXIT_APOLOGY =
  "Pardon, pardon ! Ces basses fréquences ont complètement brouillé ma matrice. Je vous assure que je ne parle pas d'habitude en hexadécimal. Tout est rentré dans l'ordre.";

export const HALL_LINES: { expression: PenguinExpression; text: string }[] = [
  {
    expression: 'happy',
    text: "Bienvenue dans le grand hall de Boss Time ! Guidez-moi avec les flèches ou ZQSD, ou touchez le sol. Approchez une porte ou l'ascenseur et appuyez sur Entrée.",
  },
  {
    expression: 'neutral',
    text: "Cette horloge est réglée sur 2046. Elle n'a jamais manqué une seconde... enfin, je crois.",
  },
];

export const CORRIDOR_HINT =
  'Cette porte est verrouillée. Résolvez le petit mécanisme de la galerie pour entrer.';

export const LOW_LUCIDITY_LINE =
  "{name}, votre lucidité baisse dangereusement. Entrez dans une salle pour raviver vos souvenirs !";
