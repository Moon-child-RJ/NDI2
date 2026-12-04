# Boss Time

**Le Musée des Réussites de l'Humanité (2006 - 2046)** : Nuit de l'Info 2026, 20e édition.

![Aperçu](frontend/public/og-image.png)

> Vous avez saisi n'importe quoi dans le prompt d'une obscure IA et vous voilà projeté en 2046. De retour en 2026, vos souvenirs du futur s'effacent déjà. Guidé par **Popo**, pingouin conservateur en chef, explorez un musée virtuel de 3 étages et 15 portes pour raviver et sauvegarder les inventions, découvertes et aventures humaines de ces quarante années, et les transmettre aux Nuitudiants d'aujourd'hui.

## Sommaire

1. [Le projet et le sujet](#1-le-projet-et-le-sujet)
2. [Les 5 défis partenaires](#2-les-5-défis-partenaires)
3. [Architecture technique](#3-architecture-technique)
4. [Guide de personnalisation visuelle](#4-guide-de-personnalisation-visuelle)
5. [Lancer le projet](#5-lancer-le-projet)
6. [Déployer sur Hyperfluid](#6-déployer-sur-hyperfluid)
7. [API REST](#7-api-rest)

---

## 1. Le projet et le sujet

Le sujet 2026 demande d'imaginer le musée des réussites de l'Humanité entre 2006 et 2046, « ouvert à toutes et tous », alors que nos souvenirs du futur s'effacent. Boss Time en fait une expérience jouable :

| Mécanique | Lien avec le sujet |
|---|---|
| **Jauge de Lucidité Mémorielle** (HUD) | Les souvenirs s'effacent : la jauge baisse d'un point toutes les 30 s et la page se désature puis se floute quand elle est basse. Chaque salle visitée, chaque fragment ou anomalie trouvée la ravive. |
| **Écran de lancement** | Splash du pack Brandak affiché 3 secondes, le temps de joindre l'API du musée. |
| **Map jouable** | Juste après le dialogue et le relooking de Popo, on bascule sur la map du hall. Toute la visite se fait en déplaçant Popo : flèches ou ZQSD, `Entrée` pour interagir, clic ou toucher sur le sol, croix tactile sur mobile. L'ascenseur mène aux galeries des 3 étages et se pilote au clavier (flèches puis `Entrée`, ou `T`, `H`, `1`, `2`, `3`). Depuis le plan, cliquer une porte amène Popo directement devant elle. |
| **Ambiance jazz** | Trio jazz swing synthétisé en direct (walking bass, ride, balais, accords Rhodes, vibraphone) dans le hall et les galeries. |
| **Une musique et une ambiance par salle** | Chaque salle a son propre morceau généré en direct (chiptune, lo-fi, funk de garage, dub aquatique, nappes spatiales, clavecin...) et ses particules animées (poussière dorée, pages, pixels, feuilles, bulles, étincelles, étoiles). Le style joué s'affiche dans la salle ; le jazz reprend en sortant. |
| **Visual novel avec Popo** | Introduction avec choix de réponses qui influencent la jauge, puis question obligatoire : *« Souhaitez-vous personnaliser l'apparence de votre guide avant de débuter la visite ? »* |
| **3 étages, 15 portes** | Étage 1 *L'Éveil Numérique et Collectif* (2006-2020), Étage 2 *Crises, Résilience et Ingéniosité* (2020-2035), Étage 3 *L'Harmonie Technologique et Sociale* (2035-2046). Exploration libre, dans n'importe quel ordre. |
| **Ouverture Point & Click** | Chaque porte fermée se déverrouille par une micro-interaction de la galerie : tableau pivotant, horloge à aligner, statue d'inventeur à réveiller, badge holographique à scanner. |
| **Mini-carte** | Plan en coupe des 3 étages, statut en temps réel de chaque porte (Verrouillée, Déverrouillée, Visitée, Anomalie détectée), téléportation. |
| **Salles jouables** | Derrière chaque porte, une salle à thème (murs, sol, décor et couleur propres) où Popo circule librement. Chacune expose 4 œuvres liées aux inventions de son époque : 3 tableaux et 1 vitrine, soit 60 œuvres illustrées en SVG. `Entrée` devant une œuvre ouvre sa fiche (texte, année, « Le saviez-vous ? ») ; observer les 4 œuvres d'une salle ravive la lucidité. Une borne « Installation » descend vers le contenu interactif de la salle. |
| **Salles variées** | Sous chaque salle jouable : 7 salles cartel + artefact SVG interactif, 3 scènes animées (interfaces 2006-2046, forêt urbaine jour et nuit, ascenseur spatial), 5 salles de défis. |
| **Bonus : le toit-terrasse** | Une fois les 15 salles visitées, l'ascenseur (touche `T`) et le plan ouvrent le toit : grande fête de nuit au-dessus de la ville, avec 11 pingouins qui dansent sur **Bongololo** (afro house), joué en boucle depuis `frontend/public/audio/bongololo.mp3`. On discute avec chaque invité : la conversation alterne entre Popo (à gauche) et le pingouin (à droite) dans la barre du bas, `Entrée` pour la réplique suivante. La cabine du DJ lance le show lumière. |
| **Accessibilité** | Navigation complète au clavier, rôles ARIA, `prefers-reduced-motion` respecté, contrastes élevés, tableau de données pour le graphique IoT, commandes tactiles pour les mini-jeux. |
| **Résilience** | Si l'API est injoignable, le musée reste jouable : progression en localStorage, classement local, télémétrie simulée côté client. Un badge « Hors ligne » le signale dans le HUD. |

---

## 2. Les 5 défis partenaires

### Défi 1 : Le pingouin prend la page (ESIEA Paris / Kernel Panic Systems)

- **La map du musée** (`frontend/src/components/map/MuseumMap.tsx`, moteur pur `frontend/src/engine/mapMovement.ts`) : après sa discussion avec le visiteur et son relooking, Popo apparaît dans le hall et **on ne se déplace plus que sur la map**. Hall et galeries sont des scènes en HTML et CSS (verrière, murs bleu canard, corniches dorées, marbre, socles cramoisis) où Popo marche en 2,5D : collisions AABB contre les socles, échelle selon la profondeur, caméra qui le suit. Les portes, l'ascenseur, l'horloge et la carte de Popo sont des points d'intérêt (`Entrée` ou clic : Popo marche jusqu'au point puis interagit).
- **Plateformer DOM :** étage 1, porte 3 *La Bibliothèque Vivante du Web*. Popo, avec sa personnalisation, quitte la boîte de dialogue et devient un personnage pilotable (Flèches ou ZQSD, Espace pour sauter, Échap pour le rappeler, boutons tactiles sur mobile).
- **Physique DOM** (`frontend/src/engine/domPhysics.ts`) : un moteur 2D léger relit toutes les 250 ms les vraies balises de la page avec `Element.getBoundingClientRect()` :
  - `<h1>`, `<h2>`, `<h3>` : plateformes solides (traversables par dessous) ;
  - `<aside>` et `[data-ladder]` : échelles (conteneurs verticaux) ;
  - `<button>` : ressorts qui propulsent le pingouin (avec animation d'écrasement) ;
  - `<p>` : percuter un paragraphe libère un **Fragment de Mémoire** à attraper. 5 fragments débloquent une **archive secrète** dans le carnet.

### Défi 2 : Bug dans la Matrice (CESI Saint-Nazaire)

- **Salle principale :** étage 2, porte 5 *Contre-cultures, Raves et Libertés Sonores*. L'ambiance bascule en néon sombre, une boucle **Hard-Tech / Acid Techno** est synthétisée en direct en Web Audio (`frontend/src/services/audioEngine.ts`, 152 BPM : kick saturé, charleston, clap, ligne acide 303 avec glissandos et filtre résonant), avec volume et coupure accessibles et un visualiseur spectral.
- Popo passe en état `glitched` (aberration chromatique, tremblements, yeux en spirale, dialogues corrompus de type `ERREUR_FLUX_1998`). En sortant, la musique coupe net, le guide redevient normal et s'excuse, puis le jazz du musée reprend 1,5 s plus tard.
- **3 anomalies discrètes supplémentaires** dans le reste du musée, plus un **carnet d'enquête** avec indices.
- **Livrable :** voir [`ANOMALIES.md`](ANOMALIES.md) (4 anomalies, localisation, description, intention). À lire **après** l'évaluation.

### Défi 3 : Ctrl+Alt+Lab, objet connecté imaginaire (EPSI Lille / myDiL)

- **Où :** étage 1, porte 5 *Salle de Contrôle : le Chrono-Sensor M-46*.
- **L'objet :** un boîtier IoT scellé dans les murs du musée qui mesure la stabilité du continuum temporel.
- **Jumeau numérique** (`frontend/src/components/iot/ChronoSensorTwin.tsx`) :
  - schéma SVG du boîtier avec écran et LED d'état dynamiques (PWR, LINK qui clignote à chaque trame, ALRT) ;
  - 3 capteurs en temps réel avec jauges : *Stabilité Temporelle (%)*, *Densité Mémorielle (TB/s)*, *Résonance Acoustique (dB)* ;
  - historique interactif (survol avec info-bulle, onglet par capteur, vue tableau) lu sur `GET /api/iot/telemetry`. Le backend génère une mesure toutes les `IOT_TICK_MS` ms et la stocke dans PostgreSQL ;
  - console des trames MQTT simulées, boutons Calibrer et Suspendre le flux, batterie et uptime.
- **Interaction croisée :** visiter la salle Rave envoie `POST /api/iot/anomaly`. L'historique du M-46 affiche alors un **pic d'anomalie** annoté « salle Rave » et la LED d'alerte s'allume.

### Défi 4 : Dédale emagresal of ze night (LaserGame Evolution)

- **Où :** étage 2, porte 3 *La Chambre Forte des Archives Oubliées*.
- **Histoire :** pour protéger les découvertes de 2020 à 2035 des failles temporelles, les conservateurs de 2046 les ont enfermées dans un dédale laser. Le pingouin du visiteur (avec ses accessoires), armé d'un scanneur laser, doit rejoindre le **terminal central** au plus vite en ramassant des fragments de mémoire.
- **Fichiers isolés :** rendu et interface dans `frontend/src/components/games/LaserMazeGame.tsx` et `laser-maze.css` (palette des murs et des sas dans la constante `PALETTE`), règles dans `frontend/src/engine/laserMaze.ts` (constante `RULES`), sons dans `frontend/src/services/mazeSounds.ts`.
- **Carte 2D vue de dessus** sur `<canvas>`, grille de 20 x 15 cases : bleu nuit, néon cyan, murs en marbre holographique. La carte est fixe (graine 2046) pour que tout le monde joue le même dédale et que le fantôme reste pertinent. Chronomètre de 120 s.
- **Sas temporels** : ils changent d'état toutes les 4 s et après chaque passage. Certains sont **brouillés** (gris, « ? ») et cachent leur effet.
  - **Cyan** (flux stable) : +150 points et accélération pendant 3 s ;
  - **Rouge** (inversion cognitive) : haut et bas, gauche et droite inversés pendant 5 s, avec alarme sonore et alerte visuelle ;
  - **Violet** (saut quantique) : téléportation vers un autre sas violet ;
  - **Doré** (séquence secrète) : franchir Cyan, puis Rouge, puis Doré rend tous les sas visibles et positifs pendant 10 s (+500 points). La progression s'affiche dans le HUD.
- **Laser** (`Espace` ou clic) : les **grilles instables** cèdent en 2 tirs et ouvrent un raccourci vers le terminal (+20). Le **marbre renforcé** (bordure dorée et rivets) renvoie le rayon et coûte 3 s au chronomètre.
- **Rejouer à volonté** : en fin de partie, le bouton *Rejouer* prend le focus et `Entrée`, `Espace` ou `R` relancent une partie neuve, sans souris.
- **Sons synthétisés** en Web Audio : tir, impacts, alarme d'inversion, téléportation, révélation, fragments, victoire.
- **Score** = points collectés + (temps restant x 10), vérifié côté serveur. Le pseudo est pré-rempli avec celui choisi à l'entrée du musée, puis `POST /api/scores/lasergame`. Le **Top 10 des Conservateurs** (`GET /api/scores/lasergame`) s'affiche à côté du plateau.
- **Bonus :**
  - **Drones patrouilleurs** : 2 drones font des allers-retours dans les plus longs couloirs et tirent un laser lent toutes les 2 s, vers vous s'ils vous voient (-50 points). Un tir de scanneur les neutralise 2,5 s.
  - **Mode Duo** en local : un second pingouin apparaît dans le coin opposé (J1 aux flèches et `Entrée` pour tirer, J2 à `ZQSD` et `Espace`). Le premier arrivé au terminal remporte le bonus de temps.
  - **Replay fantôme** : le trajet du joueur est enregistré toutes les 100 ms et sauvegardé en base avec le score (`ghostPath`). Le fantôme holographique du meilleur score solo (`GET /api/scores/lasergame/ghost`) rejoue sa course pendant la vôtre.

### Défi 5 : Des designs pro dans votre appli, sans designer (Brandak)

- **Pack Brandak utilisé tel quel :** écran de lancement (`SplashScreen.tsx`, 3 s minimum pendant la connexion à l'API), icône d'application (HUD, onboarding, `manifest.webmanifest`, `apple-touch-icon`) et favicon, dans `frontend/public/brand/`.
- **QR code au style du pack** (`BrandQrCode.tsx`) : modules arrondis, repères en anneaux bleu marine, logo lune au centre, correction d'erreur H. Utilisé sur le pass du conservateur et la carte de Popo.
- **Carte de présentation de Popo** (`PopoProfileCard.tsx`) d'après le gabarit de carte profil : nom, badge, QR code du site, portrait de Popo dans la tenue choisie, logo et adresse du site. Elle est accrochée dans le hall (cadre doré à droite de l'ascenseur) et s'exporte en PNG.
- **Onboarding** (`frontend/src/components/brandak/OnboardingScreen.tsx`) structuré selon les gabarits d'onboarding du kit : illustration, étape, titre, texte, pagination en pastilles, boutons Passer et Suivant, puis **carte de profil** visiteur.
- **États vides illustrés** (`EmptyState.tsx`) : classement vide, carnet sans anomalie, capteur sans mesure.
- **Badges de participation** dans la Salle du Conservateur.
- **Détournement créatif**, étage 3, porte 5 *La Salle du Conservateur* : génération dynamique d'un **Pass Officiel de Conservateur 2046** en SVG (`CuratorPassCard.tsx`) avec pseudonyme, rendu SVG du pingouin personnalisé, rang, portes explorées, anomalies, lucidité, **QR code de validation** (numéro de pass signé par somme de contrôle) et **export PNG ou SVG**.
- **Aperçu de partage :** balises `og:*` et `twitter:*` dans `frontend/index.html` et image `frontend/public/og-image.png` (1200x630).
- Les illustrations d'onboarding restent des composants SVG remplaçables : déposez d'autres exports du kit dans `frontend/public/brand/` et remplacez le contenu de `Illustrations.tsx` par des `<img>`.

---

## 3. Architecture technique

```text
.
├── docker-compose.yml        # db (Postgres 16) + backend (Express) + frontend (Nginx)
├── .env.example
├── ANOMALIES.md              # Livrable défi CESI
├── backend/                  # API REST Node 20 + Express + Prisma (TypeScript)
│   ├── prisma/schema.prisma  # Visitor, MazeScore, TelemetryLog
│   ├── prisma/migrations/    # Migrations SQL appliquées au démarrage
│   └── src/
│       ├── index.ts          # Serveur, CORS, healthcheck, ticker IoT
│       ├── routes/           # visitorRoutes, laserScoreRoutes, leaderboardRoutes, iotRoutes
│       └── controllers/      # museumController : logique métier + validation Zod
└── frontend/                 # React 18 + Vite + TypeScript
    ├── nginx.conf            # Statique + reverse-proxy /api -> backend:3000
    ├── index.html            # Balises Open Graph
    └── src/
        ├── styles/           # variables.css (tokens), global.css, glitch.css
        ├── types/museum.ts   # Interfaces métier
        ├── data/             # roomsData (15 salles), galleryData (thèmes et 60 œuvres), dialoguesData, anomaliesData, onboardingData
        ├── state/            # MuseumContext : reducer, persistance, synchro API
        ├── engine/           # mapMovement.ts, domPhysics.ts, laserMaze.ts : logique pure sans rendu
        ├── services/         # api.ts (avec replis hors ligne), audioEngine.ts (Web Audio), roomSynth.ts (musique des salles)
        └── components/
            ├── layout/       # TopHud, MiniMapModal, NotebookModal
            ├── map/          # MuseumMap : hall et galeries jouables, useWalker : déplacement réutilisable
            ├── rooms/        # RoomGallery : salle jouable à thème, Artwork : les 60 œuvres en SVG, RoomAmbience : particules
            ├── rooftop/      # RooftopParty : fête des pingouins sur le toit
            ├── scenery/      # MuseumBackdrop : décor de galerie en SVG
            ├── visual-novel/ # PenguinGuide, PenguinCustomizer, DialogueBox, IntroScene
            ├── doors/        # RoomView, DoorLockPuzzle, InfoRoomView, AnimationRoomView, RaveBugRoomView, ...
            ├── games/        # PenguinDomGame, LaserMazeGame (+ laser-maze.css)
            ├── iot/          # ChronoSensorTwin
            └── brandak/      # SplashScreen, OnboardingScreen, BrandQrCode, PopoProfileCard, CuratorPassCard, ...
```

**Séparation logique et présentation :**

- toute la logique métier vit dans `state/`, `engine/`, `services/` et `data/` (aucun style) ;
- les composants ne font qu'afficher l'état et appeler des actions ;
- chaque dossier de composants a sa feuille CSS (`layout.css`, `doors.css`, ...) qui n'utilise **que** les variables de `variables.css`.

**Choix techniques :** React + Vite pour un build rapide et un rendu fluide ; aucune dépendance graphique lourde (SVG et Canvas natifs, Web Audio natif), seule dépendance front ajoutée : `qrcode`. Côté serveur : Express, Prisma et Zod pour la validation.

---

## 4. Guide de personnalisation visuelle

| Je veux changer... | Fichier | Comment |
|---|---|---|
| Couleurs, polices, rayons, ombres | `frontend/src/styles/variables.css` | Modifier `--bg-primary`, `--accent-gold`, `--accent-holo`, `--accent-glitch`, `--font-display`, `--font-body`, etc. Tout le site suit. |
| Le style général (verre, façon Apple) | `variables.css` | `--glass-bg`, `--glass-blur`, `--radius-*`. Les boutons primaires sont blancs, les panneaux en verre dépoli. |
| Le décor de la map | `frontend/src/components/map/map.css` | `.map-wall`, `.map-floor`, `.map-painting--N`, `.map-pedestal__block` : un `background` chacun, remplaçable par une image. Teinte des murs par étage : `.museum-map--level-2 { --wall: ... }`. |
| La disposition de la map | `MuseumMap.tsx` | `HALL_LAYOUT` et `FLOOR_LAYOUT` : position des portes, de l'ascenseur, des socles (obstacles) et des tableaux. |
| Le décor de l'accueil | `frontend/src/components/scenery/MuseumBackdrop.tsx` | Galerie en SVG (inspirée de l'image de référence) affichée derrière l'onboarding et l'introduction. |
| Les portes de la map | `map.css` | `.map-door__leaf` (battants) et `.map-door__arch` (cadre). |
| Le pingouin | `frontend/src/components/visual-novel/PenguinGuide.tsx` | Chaque partie est un groupe `<g id="popo-body">`, `popo-eyes`, `popo-beak`, `popo-wings`, `popo-belly`, `popo-headwear`, `popo-accessory`... Remplaçable par une `<image>` SVG. |
| Les options de personnalisation | `PenguinCustomizer.tsx` | Tableaux `PLUMAGE_OPTIONS`, `HEADWEAR_OPTIONS`, `ACCESSORY_OPTIONS`. |
| Le contenu des salles | `frontend/src/data/roomsData.ts` | Titre, année, textes, type de salle, artefact, mécanisme d'ouverture. |
| Le décor et les œuvres d'une salle jouable | `frontend/src/data/galleryData.ts` | `theme` (couleurs du mur, sol `wood`/`tile`/`metal`..., décor `skylight`/`neon`/`stars`...) et `exhibits` (titre, année, texte, anecdote, illustration, mur ou vitrine). Styles dans `components/rooms/rooms.css`. |
| Une illustration d'œuvre | `frontend/src/components/rooms/Artwork.tsx` | Un dessin SVG par `ArtworkKind`, en encre et couleur d'accent de la salle. |
| Le toit-terrasse | `frontend/src/components/rooftop/RooftopParty.tsx` | Tableau `DANCERS` (nom, position, plumage, pas de danse, réplique), styles dans `rooftop.css`. |
| Les dialogues | `frontend/src/data/dialoguesData.ts` | Arbre `INTRO_DIALOGUE` (choix, effet sur la lucidité), lignes du bug, excuses. |
| Les effets de bug | `frontend/src/styles/glitch.css` | Animations `glitch-shake`, `glitch-slice`, ambiance `.rave-room`. |
| La musique d'une salle | `frontend/src/data/roomMusicData.ts` | Un preset par salle : style, tempo, accords, basse, mélodie, nappe, batterie (motifs `x...`) et écho. |
| Les discussions du toit | `RooftopParty.tsx` | `TALKS` : les répliques de Popo et de chaque invité. |
| La musique | `frontend/src/services/audioEngine.ts` | Jazz : `JAZZ_BPM`, `JAZZ_PROGRESSION` (fondamentale et voicing de chaque mesure). Rave : `BPM`, `ACID_PATTERN`, `ACID_ACCENTS`, `ACID_SLIDES`. Rooftop : `ROOFTOP_TRACK_URL` (remplacer le fichier dans `frontend/public/audio/` pour changer de morceau). |

---

## 5. Lancer le projet

### Prérequis

- Node.js 20 ou plus, npm
- PostgreSQL 16 (en local) **ou** Docker et Docker Compose

### Développement local (sans Docker)

```bash
# 1. Base de données
createdb chronomusee

# 2. Backend
cd backend
npm install
export DATABASE_URL="postgresql://<user>:<password>@localhost:5432/chronomusee?schema=public"
npx prisma migrate deploy
npm run dev            # API sur http://localhost:3000

# 3. Frontend (autre terminal)
cd frontend
npm install
npm run dev            # http://localhost:5173, /api est relayé vers :3000
```

Le frontend fonctionne aussi seul (`npm run dev` sans backend) : il passe en mode hors ligne.

### Stack complète avec Docker Compose

```bash
cp .env.example .env   # adapter POSTGRES_PASSWORD et DATABASE_URL
docker compose up -d --build
# http://localhost (port FRONTEND_PORT, 80 par défaut)
```

- `db` : `postgres:16-alpine`, volume persistant `pgdata`, healthcheck `pg_isready`.
- `backend` : build multi-stage Node 20 Alpine, `prisma migrate deploy` exécuté automatiquement au démarrage, port interne 3000.
- `frontend` : build Vite servi par `nginx:alpine` sur le port 80, reverse-proxy `/api/*` vers `http://backend:3000`. Un seul point d'entrée, donc pas de CORS.

---

## 6. Déployer sur Hyperfluid

1. **Pousser le dépôt** (ou les images construites) vers Hyperfluid et déclarer le projet multi-conteneurs à partir de `docker-compose.yml`.
2. **Port exposé :** seul le service `frontend` doit être publié, sur le port HTTP **80** (variable `FRONTEND_PORT`). `backend` et `db` restent internes.
3. **Variables d'environnement** (dans l'interface Hyperfluid, jamais dans le dépôt) :

   | Variable | Service | Exemple |
   |---|---|---|
   | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | db | `chrono`, *secret*, `chronomusee` |
   | `DATABASE_URL` | backend | `postgresql://chrono:<secret>@db:5432/chronomusee?schema=public` |
   | `IOT_TICK_MS` | backend | `5000` |
   | `ADMIN_TOKEN` | backend | jeton pour supprimer un score (`DELETE /api/scores/lasergame/:id`) |
   | `FRONTEND_PORT` | frontend | `80` |
   | `VITE_PUBLIC_URL` | frontend (build) | adresse publique du site, affichée et encodée dans le QR de la carte de Popo (sinon : origine du site, ou nuitdelinfo.com en local) |

4. **Persistance :** attacher un volume persistant au chemin `/var/lib/postgresql/data` du service `db` (volume nommé `pgdata`). Les migrations Prisma sont idempotentes et rejouées à chaque démarrage du backend.
5. **Santé :** `GET /api/health` renvoie `{"status":"ok","database":"up"}` ; il est utilisable comme sonde de disponibilité.
6. Si Hyperfluid fournit sa propre base PostgreSQL managée, supprimer le service `db` et renseigner `DATABASE_URL` avec l'URL fournie.

---

## 7. API REST

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/health` | État du serveur et de la base |
| `POST` | `/api/visitors` | Créer un visiteur `{ username, penguinConfig }` |
| `GET` | `/api/visitors/:id` | Lire un profil |
| `PATCH` | `/api/visitors/:id` | Sauver personnalisation, portes, anomalies, lucidité (les listes sont fusionnées) |
| `GET` | `/api/scores/lasergame` | Top 10 des Conservateurs (score décroissant puis temps croissant) |
| `POST` | `/api/scores/lasergame` | Enregistrer `{ username, points, timeLeft, score, mode, ghostPath? }` (score = points + timeLeft x 10), renvoie le rang |
| `GET` | `/api/scores/lasergame/ghost` | Trajet du meilleur score solo pour le replay fantôme |
| `DELETE` | `/api/scores/lasergame/:id` | Modération (en-tête `x-admin-token`) |
| `GET` `POST` | `/api/leaderboard` | Ancienne route du classement, conservée pour compatibilité |
| `GET` | `/api/iot/telemetry?limit=60&visitorId=` | Historique du Chrono-Sensor M-46 |
| `POST` | `/api/iot/anomaly` | Pic d'anomalie (déclenché par la salle Rave) |

Toutes les entrées sont validées avec Zod ; les erreurs renvoient `400 VALIDATION_ERROR`.

---

*Projet réalisé pour la Nuit de l'Info 2026. Les salles décrivant la période 2027-2046 sont de l'anticipation.*
