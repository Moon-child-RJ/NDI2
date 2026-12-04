/* =====================================================================
   Salles jouables : decor et oeuvres exposees derriere chaque porte.
   Chaque salle a son theme (murs, sol, ambiance) et ses oeuvres liees
   aux inventions de son epoque. Les dates jusqu'a 2026 sont reelles ;
   au-dela, ce sont les souvenirs du futur rapportes de 2046.
   Pour modifier une salle : changer son theme ou ses oeuvres ici.
   ===================================================================== */

export type FloorStyle = 'wood' | 'tile' | 'carpet' | 'metal' | 'concrete' | 'grass' | 'neon' | 'marble';
export type Decor = 'skylight' | 'grid' | 'shelves' | 'pixels' | 'circuit' | 'leaves' | 'waves' | 'neon' | 'plasma' | 'stars' | 'cells';

export type ArtworkKind =
  | 'wiki' | 'arduino' | 'printer3d' | 'git'
  | 'smartphone' | 'apps' | 'gps' | 'touch'
  | 'html' | 'responsive' | 'wikidata' | 'mooc'
  | 'keyboard' | 'voice' | 'vr' | 'neural'
  | 'sensor' | 'satellite' | 'twin' | 'chip'
  | 'cargo-bike' | 'water-filter' | 'repair' | 'lamp'
  | 'tree' | 'roof-garden' | 'schoolyard' | 'bee'
  | 'vaccine' | 'laptop' | 'battery' | 'telescope'
  | 'turbine' | 'river' | 'fish' | 'tidal'
  | 'speaker' | 'vinyl' | 'flyer' | 'headphones'
  | 'tokamak' | 'magnet' | 'power-grid' | 'sun'
  | 'cable' | 'climber' | 'anchor' | 'earth'
  | 'bioprint' | 'stem-cell' | 'crispr' | 'heart'
  | 'ballot' | 'assembly' | 'budget' | 'scales'
  | 'pass' | 'register' | 'key' | 'trophy';

export interface Exhibit {
  id: string;
  title: string;
  year: string;
  /** Presentation de l'oeuvre, une ou deux phrases */
  text: string;
  /** Anecdote affichee en "Le saviez-vous ?" */
  fact: string;
  art: ArtworkKind;
  /** wall : tableau accroche ; vitrine : objet sur socle au milieu de la salle */
  place: 'wall' | 'vitrine';
}

export interface RoomTheme {
  wall: string;
  wallDark: string;
  floor: FloorStyle;
  decor: Decor;
  accent: string;
  /** Murs clairs : textes du decor en sombre */
  light?: boolean;
}

export interface RoomGallery {
  theme: RoomTheme;
  /** Nom affiche sur la borne qui ouvre l'installation (jeu, artefact, animation...) */
  installation: string;
  exhibits: Exhibit[];
}

export const GALLERIES: Record<number, RoomGallery> = {
  1: {
    theme: { wall: '#3b4a5c', wallDark: '#26313e', floor: 'wood', decor: 'grid', accent: '#ffb347' },
    installation: "L'atelier partagé",
    exhibits: [
      {
        id: 'wiki',
        title: "L'encyclopédie que tout le monde écrit",
        year: '2006',
        text: "En mars 2006, la Wikipédia anglophone franchit le million d'articles, tous rédigés et relus par des bénévoles.",
        fact: "N'importe qui peut corriger une page : c'est ce qui a fait sa force, et ses débats.",
        art: 'wiki',
        place: 'wall',
      },
      {
        id: 'arduino',
        title: 'La carte électronique libre',
        year: '2005',
        text: "Née en Italie, la carte Arduino rend l'électronique accessible aux artistes, aux écoles et aux bricoleurs du monde entier.",
        fact: 'Ses plans sont publiés librement : chacun peut fabriquer sa propre carte.',
        art: 'arduino',
        place: 'vitrine',
      },
      {
        id: 'reprap',
        title: "L'imprimante qui s'imprime",
        year: '2008',
        text: "Le projet RepRap conçoit une imprimante 3D capable de fabriquer une partie de ses propres pièces. Les FabLabs s'en emparent.",
        fact: "Le rêve : une machine qui se copie, pour que la fabrication appartienne à tous.",
        art: 'printer3d',
        place: 'wall',
      },
      {
        id: 'git',
        title: 'Coder à mille mains',
        year: '2005 - 2008',
        text: 'Git puis les forges en ligne permettent à des milliers de développeurs de collaborer sur le même code sans se marcher dessus.',
        fact: 'Chaque branche du dessin est une idée testée en parallèle avant de rejoindre le tronc.',
        art: 'git',
        place: 'wall',
      },
    ],
  },
  2: {
    theme: { wall: '#ece7df', wallDark: '#cdc5b8', floor: 'tile', decor: 'skylight', accent: '#0a84ff', light: true },
    installation: 'La vitrine du téléphone',
    exhibits: [
      {
        id: 'smartphone',
        title: 'Un écran, zéro clavier',
        year: '2007',
        text: "Le premier iPhone popularise l'écran tactile multipoint : un seul objet remplace le téléphone, le baladeur et l'appareil photo.",
        fact: 'Le pincement à deux doigts pour zoomer devient un geste universel en quelques mois.',
        art: 'smartphone',
        place: 'wall',
      },
      {
        id: 'apps',
        title: 'Les boutiques d’applications',
        year: '2008',
        text: "L'App Store puis Android Market ouvrent les téléphones aux développeurs du monde entier : des millions d'applications suivront.",
        fact: 'Un étudiant peut désormais publier un logiciel lu par toute la planète.',
        art: 'apps',
        place: 'wall',
      },
      {
        id: 'touch',
        title: 'Le geste comme langage',
        year: '2007 - 2010',
        text: 'Glisser, pincer, tapoter : le doigt devient la souris, et les enfants apprennent à toucher les écrans avant de savoir lire.',
        fact: "Beaucoup d'enfants de 2010 ont essayé de « zoomer » sur des magazines papier.",
        art: 'touch',
        place: 'vitrine',
      },
      {
        id: 'gps',
        title: 'La carte dans la poche',
        year: '2008',
        text: 'Le GPS intégré aux téléphones transforme la façon de se déplacer : plus besoin de carte routière, la ville se lit en direct.',
        fact: 'Le point bleu qui avance sur la carte est devenu le repère de toute une génération.',
        art: 'gps',
        place: 'wall',
      },
    ],
  },
  3: {
    theme: { wall: '#5a3a2a', wallDark: '#3b2519', floor: 'carpet', decor: 'shelves', accent: '#e2bd72' },
    installation: 'Le grand rayonnage du Web',
    exhibits: [
      {
        id: 'html5',
        title: 'HTML5, la langue du Web',
        year: '2014',
        text: 'Le W3C publie la recommandation HTML5 : vidéo, son et dessin entrent dans les pages sans greffon.',
        fact: 'La balise <video> a remplacé des années de lecteurs propriétaires.',
        art: 'html',
        place: 'wall',
      },
      {
        id: 'responsive',
        title: "Un site pour tous les écrans",
        year: '2010',
        text: "Le « responsive design » propose qu'une même page s'adapte à l'ordinateur, à la tablette et au téléphone.",
        fact: 'Le terme vient d’un article publié en 2010 par le designer Ethan Marcotte.',
        art: 'responsive',
        place: 'wall',
      },
      {
        id: 'wikidata',
        title: 'La mémoire structurée',
        year: '2012',
        text: 'Wikidata rassemble des millions de faits reliés entre eux, lisibles aussi bien par les humains que par les machines.',
        fact: 'Chaque élément porte un identifiant commençant par Q, comme une cote de bibliothèque.',
        art: 'wikidata',
        place: 'vitrine',
      },
      {
        id: 'mooc',
        title: "L'université ouverte",
        year: '2012',
        text: 'Les cours en ligne ouverts à tous (MOOC) explosent : des centaines de milliers d’élèves suivent le même cours.',
        fact: "Le New York Times a baptisé 2012 « l'année des MOOC ».",
        art: 'mooc',
        place: 'wall',
      },
    ],
  },
  4: {
    theme: { wall: '#1d1f2e', wallDark: '#11121b', floor: 'metal', decor: 'pixels', accent: '#64d2ff' },
    installation: 'Le projecteur des interfaces',
    exhibits: [
      {
        id: 'keyboard',
        title: 'Le clavier physique',
        year: '2006',
        text: 'Touches qui cliquent, raccourcis appris par cœur : en 2006, on tape encore tout, même sur les téléphones.',
        fact: "La disposition AZERTY date du XIXe siècle et a survécu à toutes les révolutions.",
        art: 'keyboard',
        place: 'wall',
      },
      {
        id: 'voice',
        title: 'Parler aux machines',
        year: '2011',
        text: "Les assistants vocaux arrivent dans les téléphones : on demande la météo à voix haute, et la machine répond.",
        fact: 'En 2046, la voix est devenue l’interface la plus utilisée par les personnes âgées.',
        art: 'voice',
        place: 'wall',
      },
      {
        id: 'vr',
        title: 'Entrer dans l’image',
        year: '2016',
        text: 'Les casques de réalité virtuelle grand public permettent de visiter un musée ou une planète sans bouger de chez soi.',
        fact: 'Les premiers utilisateurs tendaient souvent la main pour toucher des objets qui n’existaient pas.',
        art: 'vr',
        place: 'vitrine',
      },
      {
        id: 'neural',
        title: "L'interface neuronale douce",
        year: '2041',
        text: "Souvenir du futur : un bandeau léger lit les intentions de mouvement et rend l'ordinateur accessible aux personnes paralysées.",
        fact: 'Son premier message public tenait en deux mots : « Bonjour, monde ».',
        art: 'neural',
        place: 'wall',
      },
    ],
  },
  5: {
    theme: { wall: '#0f2230', wallDark: '#08151e', floor: 'metal', decor: 'circuit', accent: '#30d158' },
    installation: 'Le pupitre du Chrono-Sensor',
    exhibits: [
      {
        id: 'sensor',
        title: 'Le Chrono-Sensor M-46',
        year: '2046',
        text: 'Ce capteur mesure en continu la stabilité temporelle, la densité mémorielle et le niveau sonore du musée.',
        fact: 'Il a détecté chaque visite de la salle Rave comme une secousse dans le temps.',
        art: 'sensor',
        place: 'vitrine',
      },
      {
        id: 'satellites',
        title: 'Internet tombé du ciel',
        year: '2019',
        text: 'Les constellations de satellites en orbite basse apportent Internet aux régions isolées, au prix d’un ciel plus encombré.',
        fact: 'Les astronomes ont dû inventer des filtres pour effacer leurs traînées des photos.',
        art: 'satellite',
        place: 'wall',
      },
      {
        id: 'twin',
        title: 'Le jumeau numérique',
        year: '2030',
        text: 'Chaque bâtiment possède une copie virtuelle qui simule l’énergie, la chaleur et les foules avant de toucher au réel.',
        fact: 'Le musée lui-même a été testé en jumeau numérique avant son ouverture.',
        art: 'twin',
        place: 'wall',
      },
      {
        id: 'chip',
        title: 'La puce qui pense en impulsions',
        year: '2038',
        text: 'Inspirées du cerveau, les puces neuromorphiques traitent les capteurs en consommant cent fois moins qu’un processeur classique.',
        fact: 'Elle dort tant que rien ne bouge, comme un chat de garde.',
        art: 'chip',
        place: 'wall',
      },
    ],
  },
  6: {
    theme: { wall: '#6b6f75', wallDark: '#4b4f55', floor: 'concrete', decor: 'grid', accent: '#ffd60a' },
    installation: "L'établi des inventeurs",
    exhibits: [
      {
        id: 'cargo',
        title: 'Le vélo-cargo solaire',
        year: '2025',
        text: 'Un vélo-cargo dont le toit en panneaux souples recharge l’assistance électrique pendant les livraisons.',
        fact: 'Inventé dans un garage, il transporte l’équivalent de trois caddies de courses.',
        art: 'cargo-bike',
        place: 'vitrine',
      },
      {
        id: 'filter',
        title: "Le filtre à eau en argile",
        year: '2025',
        text: "Un filtre en terre cuite et charbon végétal rend l'eau potable sans électricité, pour quelques euros.",
        fact: 'Sa recette tient sur une seule page, volontairement laissée libre de droits.',
        art: 'water-filter',
        place: 'wall',
      },
      {
        id: 'repair',
        title: "L'outil réparable",
        year: '2025',
        text: "Une perceuse vendue avec ses plans et ses pièces détachées : elle se répare avec un simple tournevis.",
        fact: 'Les ateliers de réparation de quartier en ont fait leur mascotte.',
        art: 'repair',
        place: 'wall',
      },
      {
        id: 'lamp',
        title: 'La lampe à gravité',
        year: '2025',
        text: 'Un sac de sable qui descend lentement fait tourner une dynamo et éclaire une pièce pendant une demi-heure.',
        fact: 'Aucune pile, aucun câble : il suffit de remonter le poids.',
        art: 'lamp',
        place: 'wall',
      },
    ],
  },
  7: {
    theme: { wall: '#2f5a3c', wallDark: '#1d3d27', floor: 'grass', decor: 'leaves', accent: '#a3e635' },
    installation: 'La serre animée',
    exhibits: [
      {
        id: 'miyawaki',
        title: 'La micro-forêt de quartier',
        year: '2020 - 2030',
        text: 'Des forêts denses plantées sur quelques centaines de mètres carrés poussent dix fois plus vite qu’une plantation classique.',
        fact: 'La méthode vient du botaniste japonais Akira Miyawaki.',
        art: 'tree',
        place: 'wall',
      },
      {
        id: 'roofs',
        title: 'Les toits qui respirent',
        year: '2030',
        text: 'Toits végétalisés et jardins suspendus rafraîchissent les immeubles et retiennent l’eau des orages.',
        fact: "Sous un toit végétal, il peut faire plusieurs degrés de moins en pleine canicule.",
        art: 'roof-garden',
        place: 'wall',
      },
      {
        id: 'oasis',
        title: 'Les cours d’école oasis',
        year: '2018',
        text: 'Paris remplace le bitume de cours d’école par de la terre, des arbres et des fontaines pour créer des îlots de fraîcheur.',
        fact: 'Le week-end, certaines cours ouvrent aux habitants du quartier.',
        art: 'schoolyard',
        place: 'vitrine',
      },
      {
        id: 'bees',
        title: 'Les abeilles des toits',
        year: '2030',
        text: 'Ruches urbaines et prairies fleuries ramènent les pollinisateurs au cœur des villes.',
        fact: 'Les ruches des villes souffrent souvent moins des pesticides que celles des champs.',
        art: 'bee',
        place: 'wall',
      },
    ],
  },
  8: {
    theme: { wall: '#2b2f45', wallDark: '#1a1d2c', floor: 'metal', decor: 'grid', accent: '#38e1ff' },
    installation: 'Le labyrinthe laser',
    exhibits: [
      {
        id: 'mrna',
        title: 'Le vaccin à ARN messager',
        year: '2020',
        text: 'Conçus en moins d’un an, les vaccins à ARN messager changent la lutte contre la pandémie et ouvrent une nouvelle médecine.',
        fact: 'Le prix Nobel de médecine 2023 a récompensé les recherches qui les ont rendus possibles.',
        art: 'vaccine',
        place: 'wall',
      },
      {
        id: 'remote',
        title: 'Le bureau à la maison',
        year: '2020',
        text: 'En quelques semaines, des millions de personnes apprennent à travailler et à étudier en visioconférence.',
        fact: 'La phrase la plus prononcée de l’année : « Tu es en muet ».',
        art: 'laptop',
        place: 'wall',
      },
      {
        id: 'webb',
        title: "L'œil le plus lointain",
        year: '2021',
        text: 'Le télescope spatial James Webb, lancé le 25 décembre 2021, photographie les premières galaxies de l’Univers.',
        fact: 'Son miroir doré a dû se déplier dans l’espace comme un origami.',
        art: 'telescope',
        place: 'vitrine',
      },
      {
        id: 'sodium',
        title: 'La batterie au sel',
        year: '2023',
        text: 'Les batteries sodium-ion arrivent dans les voitures : moins chères, sans lithium, et plus sûres face au froid.',
        fact: 'Le sodium est l’un des éléments les plus abondants sur Terre.',
        art: 'battery',
        place: 'wall',
      },
    ],
  },
  9: {
    theme: { wall: '#1f4f66', wallDark: '#14384a', floor: 'tile', decor: 'waves', accent: '#5ac8fa' },
    installation: 'La maquette de la centrale',
    exhibits: [
      {
        id: 'turbine',
        title: 'La turbine au fil de l’eau',
        year: '2031',
        text: 'Posée dans le courant, cette turbine produit de l’électricité sans barrage ni retenue.',
        fact: 'Elle tourne assez lentement pour que les poissons la traversent sans danger.',
        art: 'turbine',
        place: 'vitrine',
      },
      {
        id: 'river',
        title: 'La rivière libre',
        year: '2031',
        text: 'Sans barrage, la rivière garde ses sédiments et ses crues naturelles, essentielles aux berges et aux champs.',
        fact: 'Plusieurs anciens barrages ont été démontés pour rendre leur cours aux rivières.',
        art: 'river',
        place: 'wall',
      },
      {
        id: 'fish',
        title: 'La passe à poissons',
        year: '2031',
        text: 'Une échelle d’eau en escalier permet aux saumons et aux anguilles de remonter vers leurs frayères.',
        fact: 'Une caméra compte les poissons qui passent, comme un tourniquet de métro.',
        art: 'fish',
        place: 'wall',
      },
      {
        id: 'tidal',
        title: "L'hydrolienne",
        year: '2033',
        text: 'Ses pales sous-marines captent les courants de marée, aussi prévisibles qu’un calendrier.',
        fact: 'On connaît la production de chaque jour des années à l’avance.',
        art: 'tidal',
        place: 'wall',
      },
    ],
  },
  10: {
    theme: { wall: '#16061f', wallDark: '#0a0310', floor: 'neon', decor: 'neon', accent: '#ff2e88' },
    installation: 'Le dancefloor du sound system',
    exhibits: [
      {
        id: 'speaker',
        title: 'Le mur de son',
        year: '2006 - 2046',
        text: 'Les sound systems empilent les enceintes en murs entiers : la fête se monte et se démonte partout, entre amis.',
        fact: 'Chaque collectif peint ses enceintes à ses couleurs, comme des blasons.',
        art: 'speaker',
        place: 'vitrine',
      },
      {
        id: 'vinyl',
        title: 'Le retour du vinyle',
        year: '2007 - 2020',
        text: 'Alors que la musique se dématérialise, les DJ et les fans relancent les disques vinyles et leurs pochettes géantes.',
        fact: 'En 2020, aux États-Unis, les vinyles se vendent mieux que les CD pour la première fois depuis les années 1980.',
        art: 'vinyl',
        place: 'wall',
      },
      {
        id: 'flyer',
        title: 'Le flyer',
        year: '2006',
        text: 'Imprimé à la photocopieuse puis partagé sur les réseaux, le flyer donne rendez-vous et cultive le mystère.',
        fact: "Certains flyers ne donnaient qu'un numéro de téléphone à appeler le soir même.",
        art: 'flyer',
        place: 'wall',
      },
      {
        id: 'ears',
        title: 'Protéger ses oreilles',
        year: '2010 - 2046',
        text: 'Bouchons moulés et casques adaptés se répandent : danser toute la nuit sans perdre l’ouïe devient la règle.',
        fact: 'Les meilleurs bouchons baissent le volume sans étouffer les aigus.',
        art: 'headphones',
        place: 'wall',
      },
    ],
  },
  11: {
    theme: { wall: '#2a1640', wallDark: '#160a24', floor: 'metal', decor: 'plasma', accent: '#ff9f0a' },
    installation: 'Le cœur du réacteur',
    exhibits: [
      {
        id: 'tokamak',
        title: 'Le tokamak',
        year: '2039',
        text: 'Souvenir du futur : un anneau magnétique confine un plasma plus chaud que le cœur du Soleil et alimente enfin le réseau.',
        fact: 'Le mot tokamak vient d’un acronyme russe des années 1950.',
        art: 'tokamak',
        place: 'vitrine',
      },
      {
        id: 'magnet',
        title: 'L’aimant supraconducteur',
        year: '2030',
        text: 'Des aimants supraconducteurs à haute température rendent les réacteurs bien plus compacts.',
        fact: 'Refroidis à l’extrême, ils transportent le courant sans aucune perte.',
        art: 'magnet',
        place: 'wall',
      },
      {
        id: 'sun',
        title: 'Une étoile en bouteille',
        year: '2039',
        text: 'La fusion reproduit la réaction qui fait briller les étoiles, sans déchets à vie longue ni risque d’emballement.',
        fact: 'Un verre d’eau de mer contient de quoi produire beaucoup d’énergie par fusion.',
        art: 'sun',
        place: 'wall',
      },
      {
        id: 'grid',
        title: 'Le réseau apaisé',
        year: '2042',
        text: 'Fusion, soleil, vent et stockage se complètent sur un réseau piloté en temps réel.',
        fact: 'Les pylônes de 2042 servent aussi de nichoirs à faucons.',
        art: 'power-grid',
        place: 'wall',
      },
    ],
  },
  12: {
    theme: { wall: '#070b1e', wallDark: '#03050f', floor: 'metal', decor: 'stars', accent: '#bf5af2' },
    installation: 'Le hublot de la cabine',
    exhibits: [
      {
        id: 'cable',
        title: 'Le ruban de carbone',
        year: '2044',
        text: 'Un ruban de nanotubes de carbone, plus fin qu’une feuille, relie la Terre à une station en orbite.',
        fact: 'À poids égal, il est des dizaines de fois plus résistant que l’acier.',
        art: 'cable',
        place: 'wall',
      },
      {
        id: 'climber',
        title: 'La cabine grimpeuse',
        year: '2044',
        text: 'Des cabines électriques montent le long du ruban en quelques jours, sans fusée ni explosion.',
        fact: 'Le voyage est si lent qu’on y emporte des livres et des jeux de société.',
        art: 'climber',
        place: 'vitrine',
      },
      {
        id: 'anchor',
        title: 'L’ancrage océanique',
        year: '2043',
        text: 'Le pied de l’ascenseur est une plateforme flottante sur l’équateur, qui peut se déplacer pour éviter les tempêtes.',
        fact: 'Les dauphins y ont élu domicile dès la première année.',
        art: 'anchor',
        place: 'wall',
      },
      {
        id: 'earth',
        title: 'La Terre vue d’en haut',
        year: '2044',
        text: 'Les premiers passagers racontent le même choc : une planète bleue, fragile, sans frontières visibles.',
        fact: 'Les astronautes appellent ce choc « l’effet de surplomb ».',
        art: 'earth',
        place: 'wall',
      },
    ],
  },
  13: {
    theme: { wall: '#e8f3f1', wallDark: '#c3dcd7', floor: 'tile', decor: 'cells', accent: '#ff6b81', light: true },
    installation: 'Le laboratoire vivant',
    exhibits: [
      {
        id: 'ips',
        title: 'Les cellules reprogrammées',
        year: '2006',
        text: 'Shinya Yamanaka transforme des cellules adultes en cellules souches capables de devenir n’importe quel tissu.',
        fact: 'Cette découverte lui vaut le prix Nobel de médecine en 2012.',
        art: 'stem-cell',
        place: 'wall',
      },
      {
        id: 'crispr',
        title: 'Les ciseaux génétiques',
        year: '2012',
        text: 'Emmanuelle Charpentier et Jennifer Doudna décrivent CRISPR-Cas9, un outil pour corriger l’ADN avec précision.',
        fact: 'Elles reçoivent le prix Nobel de chimie en 2020.',
        art: 'crispr',
        place: 'wall',
      },
      {
        id: 'bioprint',
        title: 'La bio-imprimante',
        year: '2035',
        text: 'Souvenir du futur : des imprimantes déposent des cellules couche par couche pour fabriquer peau, cartilage et vaisseaux.',
        fact: 'L’encre de ces imprimantes est faite des propres cellules du patient.',
        art: 'bioprint',
        place: 'vitrine',
      },
      {
        id: 'heart',
        title: 'Le cœur réparé',
        year: '2037',
        text: 'Un patch de muscle cardiaque cultivé répare un cœur après un infarctus, sans greffe ni donneur.',
        fact: 'Le patch bat tout seul dans sa boîte avant même d’être posé.',
        art: 'heart',
        place: 'wall',
      },
    ],
  },
  14: {
    theme: { wall: '#6b2737', wallDark: '#481824', floor: 'wood', decor: 'skylight', accent: '#e2bd72' },
    installation: "L'hémicycle des citoyens",
    exhibits: [
      {
        id: 'convention',
        title: 'La convention tirée au sort',
        year: '2019',
        text: 'La Convention citoyenne pour le climat réunit 150 personnes tirées au sort pour proposer des mesures au pays.',
        fact: 'Ses membres avaient de 16 à 80 ans et venaient de toute la France.',
        art: 'assembly',
        place: 'wall',
      },
      {
        id: 'budget',
        title: 'Le budget participatif',
        year: '2014',
        text: 'Paris lance son budget participatif : les habitants proposent et votent des projets pour leur quartier.',
        fact: 'Les idées les plus votées vont des jardins aux fontaines à eau pétillante.',
        art: 'budget',
        place: 'wall',
      },
      {
        id: 'ballot',
        title: 'Le vote délibératif',
        year: '2046',
        text: 'En 2046, on ne vote qu’après avoir écouté les arguments de chaque camp, résumés de façon neutre.',
        fact: "Le bulletin comporte une case « je veux encore en débattre ».",
        art: 'ballot',
        place: 'vitrine',
      },
      {
        id: 'scales',
        title: 'La balance des générations',
        year: '2046',
        text: 'Une assemblée siège au nom des générations futures et peut demander de revoir une loi.',
        fact: 'Ses membres les plus jeunes ont quinze ans.',
        art: 'scales',
        place: 'wall',
      },
    ],
  },
  15: {
    theme: { wall: '#2f565c', wallDark: '#20403f', floor: 'marble', decor: 'skylight', accent: '#e2bd72' },
    installation: 'Le bureau du conservateur',
    exhibits: [
      {
        id: 'pass',
        title: 'Le Pass du Conservateur',
        year: '2046',
        text: 'Chaque visiteur qui sauve les souvenirs du futur reçoit son pass personnel, à son nom et aux couleurs de son guide.',
        fact: 'Le QR code du pass contient le numéro signé de votre visite.',
        art: 'pass',
        place: 'vitrine',
      },
      {
        id: 'register',
        title: 'Le registre des visiteurs',
        year: '2006 - 2046',
        text: 'Ce grand livre garde la trace de tous les Nuitudiants qui ont traversé le musée.',
        fact: 'Certaines pages sont signées par des pingouins.',
        art: 'register',
        place: 'wall',
      },
      {
        id: 'records',
        title: 'La galerie des records',
        year: '2046',
        text: 'Les meilleurs temps du Labyrinthe des Archives Oubliées sont gravés ici, avec leur fantôme holographique.',
        fact: 'Le record se bat en affrontant le fantôme de son détenteur.',
        art: 'trophy',
        place: 'wall',
      },
      {
        id: 'key',
        title: 'La clé du toit',
        year: '2046',
        text: 'Une clé dorée ouvre le rooftop du musée. Elle ne se révèle qu’aux visiteurs qui ont franchi les quinze portes.',
        fact: 'On raconte qu’une fête de pingouins y dure toute la nuit.',
        art: 'key',
        place: 'wall',
      },
    ],
  },
};
