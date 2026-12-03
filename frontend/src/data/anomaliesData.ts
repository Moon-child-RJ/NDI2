import type { AnomalyClue } from '../types/museum';

/* =====================================================================
   Defi CESI "Bug dans la matrice" : les 4 anomalies du musee.
   Les indices restent volontairement vagues pour ne pas gacher l'enquete.
   ===================================================================== */

export const ANOMALIES: AnomalyClue[] = [
  {
    id: 1,
    doorId: 10,
    hint: 'Un son trop fort peut faire dérailler même le plus digne des guides.',
    revealed:
      "Salle Rave (étage 2, porte 5) : les basses fréquences corrompent Tux-46, qui cite un « ERREUR_FLUX_1998 » alors que le musée couvre 2006-2046.",
  },
  {
    id: 2,
    doorId: 2,
    hint: "Une illustration d'époque porte sur elle un objet qui n'est pas de son époque.",
    revealed:
      "Le Monde dans la Poche (étage 1, porte 2) : sur l'illustration de 2007, un visiteur porte un casque de réalité mixte de 2042.",
  },
  {
    id: 3,
    doorId: 0,
    hint: 'Le hall compte les jours. Mais combien de jours compte un mois ?',
    revealed: "Hall d'entrée : toutes les 15 secondes, l'horloge affiche brièvement le 32 Décembre 2046.",
  },
  {
    id: 4,
    doorId: 9,
    hint: 'Sur un cartel du deuxième étage, le titre et le texte ne parlent pas de la même énergie.',
    revealed:
      "La Tuile Solaire Perpétuelle (étage 2, porte 4) : le titre évoque le solaire, mais le texte décrit une turbine hydraulique.",
  },
];

export const TOTAL_ANOMALIES = ANOMALIES.length;
