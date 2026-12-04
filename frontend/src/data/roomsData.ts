import type { Floor, FloorId, LockPuzzleType, Room } from '../types/museum';

/* =====================================================================
   Contenu editorial de Boss Time
   3 etages, 15 portes. Toute la redaction des salles se modifie ici.
   ===================================================================== */

export const FLOORS: Floor[] = [
  {
    id: 1,
    title: "L'Éveil Numérique et Collectif",
    period: '2006 - 2020',
    description:
      "Le savoir se partage, les outils se libèrent et chacun devient un peu créateur. Le web social naît, le code s'ouvre, les ateliers de fabrication essaiment dans les villes.",
  },
  {
    id: 2,
    title: 'Crises, Résilience et Ingéniosité',
    period: '2020 - 2035',
    description:
      "Pandémie, canicules, pénuries : l'Humanité vacille mais invente. Vaccins à ARN messager conçus en moins d'un an, forêts urbaines, inventeurs de garage et cultures alternatives qui refusent de se taire.",
  },
  {
    id: 3,
    title: "L'Harmonie Technologique et Sociale",
    period: '2035 - 2046',
    description:
      "La technique se met au service du vivant et de la décision collective. Énergie propre, corps réparés, citoyens qui gouvernent ensemble : le futur que vous avez aperçu.",
  },
];

const PUZZLE_CYCLE: LockPuzzleType[] = ['painting', 'clock', 'statue', 'badge'];
const puzzleFor = (id: number): LockPuzzleType => PUZZLE_CYCLE[(id - 1) % PUZZLE_CYCLE.length];

type RoomDraft = Omit<Room, 'lockPuzzle'>;

const DRAFTS: RoomDraft[] = [
  /* ------------------------- ETAGE 1 ------------------------- */
  {
    id: 1,
    floor: 1,
    position: 1,
    kind: 'info',
    title: 'La Révolution Open-Source et les FabLabs',
    year: '2006 - 2015',
    subtitle: 'Quand le code et les machines sont devenus des biens communs',
    summary:
      "Des millions de bénévoles ont prouvé qu'un logiciel, une encyclopédie ou une imprimante 3D pouvaient être construits ensemble, en public, et appartenir à tout le monde.",
    sections: [
      {
        heading: 'Le code comme bien commun',
        body:
          "À la fin des années 2000, les forges de code collaboratives rendent la contribution aussi simple qu'un clic. Systèmes d'exploitation libres, navigateurs, bases de données : l'infrastructure du monde numérique repose désormais sur des projets que n'importe qui peut lire, corriger et améliorer.",
      },
      {
        heading: 'Les ateliers de quartier',
        body:
          "Inspirés du MIT, les FabLabs ouvrent dans les écoles, les médiathèques et les zones rurales. Découpeuses laser, imprimantes 3D et cartes électroniques libres permettent de réparer plutôt que jeter, et de prototyper une idée en un week-end.",
      },
      {
        heading: 'Ce qu’en dit 2046',
        body:
          "Les historiens considèrent cette période comme la naissance de la « culture de la contribution », qui rendra possibles les grands chantiers collaboratifs des décennies suivantes.",
      },
    ],
    artifact: 'open-source',
    guideLine:
      "Ici, tout a commencé par un partage. Regardez ce mur de commits : chaque point lumineux est une personne qui a choisi d'aider.",
  },
  {
    id: 2,
    floor: 1,
    position: 2,
    kind: 'info',
    title: 'Le Monde dans la Poche',
    year: '2007',
    subtitle: "L'arrivée des smartphones tactiles grand public",
    summary:
      "En 2007, l'écran tactile multipoint entre dans les poches. En quelques années, la moitié de l'Humanité accède à internet, à la cartographie et à la photographie depuis un seul objet.",
    sections: [
      {
        heading: 'Un objet, mille usages',
        body:
          "Téléphone, appareil photo, GPS, baladeur et navigateur fusionnent. Les applications deviennent une nouvelle économie et des services autrefois réservés aux grandes villes arrivent dans les villages les plus isolés.",
      },
      {
        heading: 'Une révolution sociale',
        body:
          "Paiement mobile en Afrique de l'Est, alertes sismiques, apprentissage à distance : les usages les plus transformateurs sont souvent nés là où on ne les attendait pas.",
      },
      {
        heading: "L'illustration d'époque",
        body:
          "L'illustration ci-contre, réalisée pour une exposition de 2007, montre la file d'attente devant une boutique le jour du lancement. Observez bien les détails : chaque visiteur porte son époque sur lui.",
      },
    ],
    artifact: 'pocket-world',
    guideLine:
      "2007... je me souviens des files d'attente. Enfin, je crois. Cette illustration a un petit quelque chose d'étrange, non ?",
  },
  {
    id: 3,
    floor: 1,
    position: 3,
    kind: 'dom-game',
    title: 'La Bibliothèque Vivante du Web',
    year: '2006 - 2020',
    subtitle: 'Les balises HTML qui ont tissé la mémoire du monde',
    summary:
      "Le web est une immense bibliothèque écrite en HTML. Dans cette salle, les balises ne sont plus seulement du texte : elles deviennent le terrain de jeu de Popo.",
    sections: [
      {
        heading: 'Le web 2.0 et les encyclopédies ouvertes',
        body:
          "Blogs, wikis et réseaux sociaux transforment chaque lecteur en auteur. Une encyclopédie rédigée par des bénévoles dépasse en taille toutes les encyclopédies imprimées réunies.",
      },
      {
        heading: 'HTML5, la page devient application',
        body:
          "Vidéo, audio, canvas et géolocalisation entrent dans le standard. Le navigateur devient une plateforme universelle, accessible sur tous les appareils et à toutes les personnes, y compris grâce aux lecteurs d'écran.",
      },
      {
        heading: 'Archiver pour ne pas oublier',
        body:
          "Des fondations archivent des centaines de milliards de pages. Sans elles, une grande partie de la mémoire de cette époque aurait disparu, comme vos propres souvenirs aujourd'hui.",
      },
    ],
    guideLine:
      "Psst. Et si je sortais de ma boîte de dialogue ? Les titres font de très bonnes plateformes, vous savez.",
    challenge: 'Défi ESIEA Paris : Le pingouin prend la page',
  },
  {
    id: 4,
    floor: 1,
    position: 4,
    kind: 'animation',
    title: 'Quarante Ans d’Interfaces',
    year: '2006 - 2046',
    subtitle: 'Du clavier physique au geste et à la voix',
    summary:
      "Faites glisser le curseur du temps pour voir l'écran se transformer : boutons, tactile, voix, réalité mixte, puis interfaces ambiantes qui se font oublier.",
    sections: [
      {
        heading: 'La disparition progressive de l’interface',
        body:
          "Chaque génération d'interface a cherché à réduire la distance entre l'intention et l'action. En 2046, la meilleure interface est celle qu'on ne remarque plus, mais qui reste lisible et contrôlable par tous.",
      },
    ],
    scene: 'interfaces',
    guideLine: 'Faites défiler les années. Mon premier écran avait des boutons qui faisaient « clic ».',
  },
  {
    id: 5,
    floor: 1,
    position: 5,
    kind: 'iot',
    title: 'Salle de Contrôle : le Chrono-Sensor M-46',
    year: '2046',
    subtitle: 'Le jumeau numérique du capteur qui veille sur le musée',
    summary:
      "Des boîtiers connectés sont scellés dans les murs du musée. Ils mesurent la stabilité du continuum temporel, la densité des souvenirs et la résonance acoustique des salles.",
    sections: [
      {
        heading: 'Pourquoi un capteur temporel ?',
        body:
          "Un musée de souvenirs du futur est fragile : chaque visite modifie légèrement la ligne du temps. Le M-46 alerte les conservateurs dès qu'une salle perturbe la matrice.",
      },
    ],
    guideLine: 'Voici le cœur technique du musée. Si quelque chose se dérègle quelque part, le M-46 le saura.',
    challenge: 'Défi EPSI Lille : Ctrl+Alt+Lab',
  },

  /* ------------------------- ETAGE 2 ------------------------- */
  {
    id: 6,
    floor: 2,
    position: 1,
    kind: 'info',
    title: "Concours Lépine 2025 : l'Ingéniosité de Garage",
    year: '2025',
    subtitle: 'Les inventeurs indépendants face aux crises',
    summary:
      "Fondé en 1901, le Concours Lépine continue de récompenser des inventeurs du quotidien. L'édition 2025 est restée dans les mémoires pour ses objets frugaux, réparables et utiles en situation de crise.",
    sections: [
      {
        heading: 'Inventer avec peu',
        body:
          "Filtres à eau en céramique imprimée, attelles modulaires, récupérateurs de chaleur pour cuisines collectives : les lauréats imaginaires de cette salle incarnent une ingéniosité sobre, pensée pour être fabriquée localement.",
      },
      {
        heading: 'De la médaille au bien commun',
        body:
          "Plusieurs inventeurs choisissent de publier leurs plans sous licence libre. Ce geste, rare à l'époque, deviendra la norme dans les années 2030.",
      },
    ],
    artifact: 'lepine',
    guideLine: 'Un tournevis, un peu de récup et beaucoup d’audace. Voilà ce qui a sauvé bien des quartiers.',
  },
  {
    id: 7,
    floor: 2,
    position: 2,
    kind: 'animation',
    title: 'La Forêt Urbaine de 2030',
    year: '2030',
    subtitle: 'Des îlots de fraîcheur au cœur des villes',
    summary:
      "Face aux canicules, les villes plantent des micro-forêts denses sur les parkings et les cours d'école. Faites passer la scène du jour à la nuit pour observer la vie qui s'y installe.",
    sections: [
      {
        heading: 'Quelques degrés qui sauvent des vies',
        body:
          "Les mesures de l'époque montrent jusqu'à plusieurs degrés de différence entre une rue minérale et une rue arborée lors des vagues de chaleur. La forêt devient une infrastructure de santé publique.",
      },
    ],
    scene: 'urban-forest',
    guideLine: 'Écoutez... on entend presque les grillons. Cliquez sur le soleil pour faire tomber la nuit.',
  },
  {
    id: 8,
    floor: 2,
    position: 3,
    kind: 'maze',
    title: 'La Chambre Forte des Archives Oubliées',
    year: '2020 - 2035',
    subtitle: 'Le Labyrinthe des Archives Oubliées',
    summary:
      "Pour protéger les grandes découvertes de 2020 à 2035 contre les failles temporelles, les conservateurs de 2046 les ont enfermées dans un dédale laser sécurisé. Votre pingouin, équipé d'un scanneur laser, doit atteindre le terminal central au plus vite, en ramassant les fragments de mémoire et en franchissant les sas énergétiques.",
    sections: [],
    guideLine: 'Les sas changent de couleur toutes les quatre secondes. Et surtout, ne tirez pas sur le marbre renforcé !',
    challenge: 'Défi LaserGame Evolution : Dédale emagresal of ze night',
  },
  {
    id: 9,
    floor: 2,
    position: 4,
    kind: 'info',
    // Anomalie 4 (defi CESI) : le titre evoque une invention solaire,
    // mais tout le texte decrit une turbine hydraulique.
    title: 'La Tuile Solaire Perpétuelle',
    year: '2031',
    subtitle: "Produire de l'électricité sans barrage ni rupture de rivière",
    summary:
      "Immergée au fond des rivières, une turbine hydraulique lente et silencieuse produit de l'électricité jour et nuit, sans bloquer le passage des poissons ni des sédiments.",
    sections: [
      {
        heading: 'Une roue à aubes réinventée',
        body:
          "Ses pales larges tournent à moins de vingt tours par minute, portées par le simple courant. Une seule turbine alimente un village de trois cents habitants, toute l'année, même sans soleil.",
      },
      {
        heading: 'Le génie de la simplicité',
        body:
          "Pas de barrage, pas de lac artificiel : l'eau continue son chemin. Les communautés riveraines installent et entretiennent elles-mêmes leurs machines, assemblées en coopératives locales.",
      },
    ],
    artifact: 'hydro-turbine',
    guideLine: "Une de mes inventions préférées. L'énergie qui coule de source... ou qui tombe du ciel ? Je ne sais plus.",
  },
  {
    id: 10,
    floor: 2,
    position: 5,
    kind: 'rave',
    title: 'Contre-cultures, Raves et Libertés Sonores',
    year: '2006 - 2046',
    subtitle: 'Quand la fête devient laboratoire',
    summary:
      "Free-parties, sound systems autogérés, collectifs de musique électronique : ces espaces ont inventé des formes d'organisation, de solidarité et de création sonore qui ont irrigué toute la culture.",
    sections: [
      {
        heading: 'Des sound systems autogérés',
        body:
          "Les collectifs construisent eux-mêmes leurs murs d'enceintes, partagent leurs schémas de câblage et organisent la sécurité et la prévention par les pairs. Une ingénierie du son entièrement collaborative.",
      },
      {
        heading: 'Hard-tech et acid : le son comme matière',
        body:
          "Synthétiseurs analogiques détournés, boîtes à rythmes saturées, lignes de basse acides : la techno la plus dure invente des textures que l'industrie musicale reprendra des années plus tard.",
      },
      {
        heading: 'Libertés et réduction des risques',
        body:
          "Les associations de réduction des risques nées dans ces fêtes inventent des pratiques de santé communautaire reprises ensuite par les services publics. La fête devient un lieu d'expérimentation sociale.",
      },
    ],
    guideLine: 'Oh, cette salle vibre... Les basses fréquences me font un drôle d’effet. Restez près de moi.',
    challenge: 'Défi CESI Saint-Nazaire : Bug dans la matrice',
  },

  /* ------------------------- ETAGE 3 ------------------------- */
  {
    id: 11,
    floor: 3,
    position: 1,
    kind: 'info',
    title: 'La Fusion Propre',
    year: '2039',
    subtitle: "Une étoile apprivoisée pour alimenter les villes",
    summary:
      "Après des décennies de recherche internationale, le premier réacteur à fusion raccordé au réseau produit durablement plus d'énergie qu'il n'en consomme, sans émission de carbone.",
    sections: [
      {
        heading: 'Trente ans de patience',
        body:
          "Aimants supraconducteurs à haute température, modélisation du plasma par simulation, coopération entre des dizaines de pays : la fusion est le fruit d'une patience collective rare.",
      },
      {
        heading: 'Une énergie à partager',
        body:
          "Les brevets clés sont mutualisés au sein d'un consortium public. Les régions les plus touchées par le changement climatique sont équipées en priorité.",
      },
    ],
    artifact: 'fusion',
    guideLine: 'Approchez votre curseur du plasma. Il ne mord pas, il ronronne.',
  },
  {
    id: 12,
    floor: 3,
    position: 2,
    kind: 'animation',
    title: "L'Ascenseur Spatial",
    year: '2044',
    subtitle: "Monter vers l'orbite sans fusée",
    summary:
      "Un câble ultra-résistant relie une plateforme océanique à une station orbitale. Lancez la cabine et observez l'atmosphère s'amincir au fil de l'ascension.",
    sections: [
      {
        heading: "L'espace pour tous",
        body:
          "Le coût d'accès à l'orbite est divisé par cent. Les satellites d'observation du climat se multiplient et les premières classes d'écoliers visitent la station.",
      },
    ],
    scene: 'space-elevator',
    guideLine: 'Attachez vos ceintures. Enfin, symboliquement : la montée dure trois jours.',
  },
  {
    id: 13,
    floor: 3,
    position: 3,
    kind: 'info',
    title: 'La Médecine Régénérative',
    year: '2037',
    subtitle: 'Réparer le corps plutôt que le remplacer',
    summary:
      "Bio-impression de tissus, thérapies cellulaires et organoïdes personnalisés permettent de réparer un cœur abîmé ou une moelle épinière lésée, sans liste d'attente.",
    sections: [
      {
        heading: 'Les organoïdes, cartes de nos corps',
        body:
          "Chaque patient dispose de mini-organes cultivés à partir de ses propres cellules. Les traitements sont testés sur eux avant d'être administrés.",
      },
      {
        heading: "L'éthique en premier",
        body:
          "Des comités citoyens participent aux décisions sur l'usage de ces technologies, pour qu'elles restent accessibles et non réservées à quelques-uns.",
      },
    ],
    artifact: 'regenerative',
    guideLine: "Ce cœur imprimé bat vraiment. Enfin, dans l'exposition, il bat en CSS.",
  },
  {
    id: 14,
    floor: 3,
    position: 4,
    kind: 'info',
    title: 'La Gouvernance Citoyenne de 2046',
    year: '2046',
    subtitle: 'Décider ensemble, à toutes les échelles',
    summary:
      "Assemblées citoyennes tirées au sort, budgets participatifs et outils de délibération ouverts : en 2046, chaque habitant peut proposer, débattre et voter sur les choix qui le concernent.",
    sections: [
      {
        heading: 'Le tirage au sort réhabilité',
        body:
          "Inspirées des conventions citoyennes des années 2020, les assemblées tirées au sort deviennent permanentes et disposent d'un véritable pouvoir de proposition.",
      },
      {
        heading: 'Des outils ouverts et vérifiables',
        body:
          "Les plateformes de délibération sont libres, auditées publiquement et accessibles hors ligne. Le vote reste un acte humain, éclairé par l'information plutôt que par l'algorithme.",
      },
    ],
    artifact: 'citizen-assembly',
    guideLine: 'Votre avis compte ici. Littéralement : cliquez sur les sièges pour former l’assemblée.',
  },
  {
    id: 15,
    floor: 3,
    position: 5,
    kind: 'curator',
    title: 'La Salle du Conservateur',
    year: '2046',
    subtitle: 'Votre Pass Officiel de Conservateur',
    summary:
      "Vous avez sauvé une partie des souvenirs du futur. Le musée vous remet votre Pass Officiel de Conservateur 2046, à garder et à partager.",
    sections: [],
    guideLine: 'Le moment que je préfère. Vous voilà officiellement gardien de nos souvenirs.',
    challenge: 'Défi Brandak : Des designs pro dans votre appli, sans designer',
  },
];

export const ROOMS: Room[] = DRAFTS.map((draft) => ({ ...draft, lockPuzzle: puzzleFor(draft.id) }));

export const TOTAL_DOORS = ROOMS.length;
export const RAVE_ROOM_ID = 10;
export const DOM_GAME_ROOM_ID = 3;
export const IOT_ROOM_ID = 5;
export const MAZE_ROOM_ID = 8;
export const CURATOR_ROOM_ID = 15;

/** Bonus : le toit-terrasse s'ouvre quand toutes les salles ont ete visitees */
export const allRoomsVisited = (visited: number[]): boolean => ROOMS.every((r) => visited.includes(r.id));

export const getRoom = (id: number): Room | undefined => ROOMS.find((r) => r.id === id);
export const roomsOfFloor = (floor: FloorId): Room[] => ROOMS.filter((r) => r.floor === floor);
export const getFloor = (id: FloorId): Floor => FLOORS.find((f) => f.id === id) ?? FLOORS[0];
