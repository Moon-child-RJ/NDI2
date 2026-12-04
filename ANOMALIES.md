# ANOMALIES.md : Bug dans la Matrice

> Défi CESI Saint-Nazaire, « Bug dans la matrice ».
> **À ne consulter qu'après l'évaluation**, pour ne pas gâcher l'effet de découverte.

## Présentation rapide

Boss Time est un musée virtuel qui expose les réussites de l'Humanité entre 2006 et 2046. Le visiteur revient d'un voyage en 2046 et ses souvenirs s'effacent. Le musée lui-même est « contaminé » par ce voyage temporel : quelques détails ne sont plus à leur place.

Le visiteur peut les signaler. Chaque anomalie trouvée est consignée dans le **Carnet d'enquête** (icône carnet du HUD) et ravive sa Lucidité Mémorielle (+5). Le carnet donne un indice volontairement vague pour chaque anomalie pas encore trouvée, ce qui rend l'enquête jouable sans piéger le joueur. Les portes concernées passent au statut « Anomalie détectée » sur la mini-carte.

Pour éviter le « clic partout », chaque cartel de salle informative propose un discret lien « Signaler une incohérence sur ce cartel ». Un faux signalement coûte 2 points de lucidité et Popo répond qu'il ne voit rien d'anormal.

## Nombre exact d'anomalies : **4**

| # | Localisation | Type | Comment la signaler |
|---|---|---|---|
| 1 | Étage 2, porte 5 : *Contre-cultures, Raves et Libertés Sonores* | Narrative et visuelle | Cliquer sur Popo en plein bug, dans la salle ou sur la scène du sound system |
| 2 | Étage 1, porte 2 : *Le Monde dans la Poche* (2007) | Visuelle (anachronisme) | Cliquer sur le visiteur qui porte un casque dans l'illustration |
| 3 | Hall d'entrée (map) : horloge murale | Contradiction d'information | Cliquer sur l'horloge pendant qu'elle affiche la date impossible |
| 4 | Étage 2, porte 4 : *La Tuile Solaire Perpétuelle* | Contradiction texte et titre | Lien « Signaler une incohérence sur ce cartel » |

---

### Anomalie 1 : le guide qui bugge dans la salle Rave

- **Emplacement :** porte 5 de l'étage 2 (`frontend/src/components/doors/RaveBugRoomView.tsx` et `components/rooms/RoomGallery.tsx`). On la signale en cliquant sur Popo en plein bug, soit dans la salle jouable, soit au centre de la scène du sound system plus bas.
- **Description :** à l'entrée de la salle, la boucle Hard-Tech / Acid générée en Web Audio fait « déborder » la matrice. Popo passe en état `glitched` : aberration chromatique, tremblements, yeux en spirale, nom affiché `POPO // ERR`, et un message corrompu à l'entrée (affiché une seule fois, puis fermable). Il cite `ERREUR_FLUX_1998 : Mémoire non conforme au registre 2046`. Or **1998 est antérieur à la période couverte par le musée** (2006 à 2046).
- **Mécanisme narratif :** les basses fréquences perturbent le continuum temporel. Le Chrono-Sensor M-46 (salle de contrôle, étage 1, porte 5) enregistre d'ailleurs un pic d'anomalie dans son historique (`POST /api/iot/anomaly`), ce qui fait un indice croisé entre deux salles. En quittant la salle, la musique coupe net, le guide redevient normal et s'excuse de l'interférence.
- **Intention :** une anomalie spectaculaire mais cohérente avec le thème (la fête comme lieu d'expérimentation qui bouscule les codes). Elle met le joueur en alerte : « si le guide peut bugger, le musée aussi ».

### Anomalie 2 : le casque de réalité mixte de 2042 en 2007

- **Emplacement :** porte 2 de l'étage 1, illustration d'exposition « 2007 » (`frontend/src/components/doors/RoomArtifact.tsx`, `PocketWorldArtifact`).
- **Description :** l'illustration sépia montre la file d'attente devant une boutique le jour du lancement des smartphones tactiles. Les visiteurs portent des objets de 2007 : téléphone à clapet, casquette, écouteurs filaires, écharpe. Le quatrième visiteur porte un **casque de réalité mixte à visière** qui n'existera qu'en 2042.
- **Indices :** le cartel invite à « observer chaque visiteur : chacun porte son époque sur lui ». Popo trouve que l'illustration « a un petit quelque chose d'étrange ». Si on signale le cartel au lieu de l'image, il suggère de regarder plutôt l'illustration.
- **Intention :** un anachronisme visuel discret, qui demande d'observer et récompense l'esprit critique sur les sources.

### Anomalie 3 : le 32 Décembre 2046

- **Emplacement :** hall d'entrée, horloge murale à gauche de l'ascenseur (`frontend/src/components/map/MuseumMap.tsx`). On peut cliquer dessus, ou y amener Popo et appuyer sur `Entrée`.
- **Description :** l'horloge affiche la date du jour transposée en 2046. **Toutes les 15 secondes**, pendant environ 1,4 seconde, elle affiche la date impossible « 32 Décembre 2046 ». Un léger dédoublement RGB accompagne l'apparition.
- **Indice du carnet :** « Le hall compte les jours. Mais combien de jours compte un mois ? »
- **Intention :** une incohérence temporelle fugace, qu'on ne remarque qu'en restant attentif dans le hall. L'horloge n'est cliquable qu'au moment où la date est fausse.

### Anomalie 4 : la tuile solaire qui est une turbine

- **Emplacement :** porte 4 de l'étage 2 (`frontend/src/data/roomsData.ts`, salle id 9).
- **Description :** le cartel s'intitule **« La Tuile Solaire Perpétuelle »**, mais le sous-titre, le résumé, les deux sections et l'artefact interactif décrivent tous une **turbine hydraulique immergée** (pales lentes, courant de rivière, absence de barrage, « même sans soleil »).
- **Indices :** Popo hésite : « L'énergie qui coule de source... ou qui tombe du ciel ? Je ne sais plus. » Le carnet indique qu'un cartel du deuxième étage ne parle pas de la même énergie dans son titre et dans son texte.
- **Intention :** une contradiction purement textuelle, crédible pour un musée dont les archives se mélangent, qui pousse à lire attentivement plutôt qu'à survoler.

## Récapitulatif technique

- Liste et indices : `frontend/src/data/anomaliesData.ts`.
- État : `foundAnomalies` dans `MuseumContext` (persisté en localStorage et dans `Visitor.foundAnomalies` en base).
- Effets visuels : `frontend/src/styles/glitch.css`.
