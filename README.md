# Chrono-Musée 2046

**Le Musée des Réussites de l'Humanité (2006 - 2046)** : Nuit de l'Info 2026, 20e édition.

![Aperçu](frontend/public/og-image.png)

> Vous avez saisi n'importe quoi dans le prompt d'une obscure IA et vous voilà projeté en 2046. De retour en 2026, vos souvenirs du futur s'effacent déjà. Guidé par **Tux-46**, pingouin conservateur en chef, explorez un musée virtuel de 3 étages et 15 portes pour raviver et sauvegarder les inventions, découvertes et aventures humaines de ces quarante années, et les transmettre aux Nuitudiants d'aujourd'hui.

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

Le sujet 2026 demande d'imaginer le musée des réussites de l'Humanité entre 2006 et 2046, « ouvert à toutes et tous », alors que nos souvenirs du futur s'effacent. Le Chrono-Musée en fait une expérience jouable :

| Mécanique | Lien avec le sujet |
|---|---|
| **Jauge de Lucidité Mémorielle** (HUD) | Les souvenirs s'effacent : la jauge baisse d'un point toutes les 30 s et la page se désature puis se floute quand elle est basse. Chaque salle visitée, chaque fragment ou anomalie trouvée la ravive. |
| **Visual novel avec Tux-46** | Introduction avec choix de réponses qui influencent la jauge, puis question obligatoire : *« Souhaitez-vous personnaliser l'apparence de votre guide avant de débuter la visite ? »* |
| **3 étages, 15 portes** | Étage 1 *L'Éveil Numérique et Collectif* (2006-2020), Étage 2 *Crises, Résilience et Ingéniosité* (2020-2035), Étage 3 *L'Harmonie Technologique et Sociale* (2035-2046). Exploration libre, dans n'importe quel ordre. |
| **Ouverture Point & Click** | Chaque porte fermée se déverrouille par une micro-interaction du couloir : tableau pivotant, horloge à aligner, statue d'inventeur à réveiller, badge holographique à scanner. |
| **Mini-carte** | Plan en coupe des 3 étages, statut en temps réel de chaque porte (Verrouillée, Déverrouillée, Visitée, Anomalie détectée), téléportation. |
| **Salles variées** | 7 salles cartel + artefact SVG interactif, 3 scènes animées (interfaces 2006-2046, forêt urbaine jour et nuit, ascenseur spatial), 5 salles de défis. |
| **Accessibilité** | Navigation complète au clavier, rôles ARIA, `prefers-reduced-motion` respecté, contrastes élevés, tableau de données pour le graphique IoT, commandes tactiles pour les mini-jeux. |
| **Résilience** | Si l'API est injoignable, le musée reste jouable : progression en localStorage, classement local, télémétrie simulée côté client. Un badge « Hors ligne » le signale dans le HUD. |

---

## 2. Les 5 défis partenaires

### Défi 1 : Le pingouin prend la page (ESIEA Paris / Kernel Panic Systems)

- **Où :** étage 1, porte 3 *La Bibliothèque Vivante du Web*, et **Mode Exploration Libre** (icône manette du HUD) dans le hall et tous les couloirs.
- **Quoi :** Tux-46, avec sa personnalisation, quitte la boîte de dialogue et devient un personnage pilotable (Flèches ou ZQSD, Espace pour sauter, Échap pour le rappeler, boutons tactiles sur mobile).
- **Physique DOM** (`frontend/src/engine/domPhysics.ts`) : un moteur 2D léger relit toutes les 250 ms les vraies balises de la page avec `Element.getBoundingClientRect()` :
  - `<h1>`, `<h2>`, `<h3>` : plateformes solides (traversables par dessous) ;
  - `<aside>` et `[data-ladder]` : échelles (conteneurs verticaux) ;
  - `<button>` : ressorts qui propulsent le pingouin (avec animation d'écrasement) ;
  - `<p>` : percuter un paragraphe libère un **Fragment de Mémoire** à attraper. 5 fragments débloquent une **archive secrète** dans le carnet.
- En mode exploration libre, ce sont les couloirs eux-mêmes (titres de portes, boutons d'étage, paragraphes) qui deviennent le niveau.

### Défi 2 : Bug dans la Matrice (CESI Saint-Nazaire)

- **Salle principale :** étage 2, porte 5 *Contre-cultures, Raves et Libertés Sonores*. L'ambiance bascule en néon sombre, une boucle **Hard-Tech / Acid Techno** est synthétisée en direct en Web Audio (`frontend/src/services/audioEngine.ts`, 152 BPM : kick saturé, charleston, clap, ligne acide 303 avec glissandos et filtre résonant), avec volume et coupure accessibles et un visualiseur spectral.
- Tux-46 passe en état `glitched` (aberration chromatique, tremblements, yeux en spirale, dialogues corrompus de type `ERREUR_FLUX_1998`). En sortant, la musique coupe net, le guide redevient normal et s'excuse.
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

- **Où :** étage 2, porte 3 *Le Dédale des Archives Perdues*.
- **Jeu** (`frontend/src/components/games/LaserMazeGame.tsx`, logique dans `frontend/src/engine/mazeEngine.ts`) : labyrinthe 2D néon sur `<canvas>`, généré à chaque partie, piloté par un drone contre un chronomètre de 150 s.
- **Portes à effets :**
  - bleue : +150 pts et 5 s de bonus ;
  - rouge : commandes inversées pendant 5 s ;
  - violette : téléportation vers un autre secteur ;
  - grise « ? » : effet inconnu, l'apparence ne révèle pas l'effet ;
  - **portes cycliques** (anneau) : elles changent d'état toutes les 4 s ;
  - **séquence** : 3 portes bleues d'affilée donnent +300 pts et changent toutes les portes rouges en bleues pendant 8 s.
- **Laser** (Espace ou clic) : détruit les murs fissurés (raccourcis, +20 pts). Tirer sur un mur blindé coûte 3 s.
- **Classement persistant :** en fin de partie, saisie du pseudonyme, `POST /api/leaderboard` (PostgreSQL), Top 10 affiché avec un état vide illustré.

### Défi 5 : Des designs pro dans votre appli, sans designer (Brandak)

- **Onboarding** (`frontend/src/components/brandak/OnboardingScreen.tsx`) structuré selon les gabarits d'onboarding du kit : illustration, étape, titre, texte, pagination en pastilles, boutons Passer et Suivant, puis **carte de profil** visiteur.
- **États vides illustrés** (`EmptyState.tsx`) : classement vide, carnet sans anomalie, capteur sans mesure.
- **Badges de participation** dans la Salle du Conservateur.
- **Détournement créatif**, étage 3, porte 5 *La Salle du Conservateur* : génération dynamique d'un **Pass Officiel de Conservateur 2046** en SVG (`CuratorPassCard.tsx`) avec pseudonyme, rendu SVG du pingouin personnalisé, rang, portes explorées, anomalies, lucidité, **QR code de validation** (numéro de pass signé par somme de contrôle) et **export PNG ou SVG**.
- **Aperçu de partage :** balises `og:*` et `twitter:*` dans `frontend/index.html` et image `frontend/public/og-image.png` (1200x630).
- Les illustrations sont des composants SVG remplaçables : déposez les exports du kit Brandak dans `frontend/public/brandak/` et remplacez le contenu de `Illustrations.tsx` par des `<img>`.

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
│       ├── routes/           # visitorRoutes, leaderboardRoutes, iotRoutes
│       └── controllers/      # museumController : logique métier + validation Zod
└── frontend/                 # React 18 + Vite + TypeScript
    ├── nginx.conf            # Statique + reverse-proxy /api -> backend:3000
    ├── index.html            # Balises Open Graph
    └── src/
        ├── styles/           # variables.css (tokens), global.css, glitch.css
        ├── types/museum.ts   # Interfaces métier
        ├── data/             # roomsData (15 salles), dialoguesData, anomaliesData, onboardingData
        ├── state/            # MuseumContext : reducer, persistance, synchro API
        ├── engine/           # domPhysics.ts, mazeEngine.ts : logique pure sans rendu
        ├── services/         # api.ts (avec replis hors ligne), audioEngine.ts (Web Audio)
        └── components/
            ├── layout/       # TopHud, EntranceHall, MuseumCorridor, MiniMapModal, NotebookModal
            ├── visual-novel/ # PenguinGuide, PenguinCustomizer, DialogueBox, IntroScene
            ├── doors/        # RoomView, DoorLockPuzzle, InfoRoomView, AnimationRoomView, RaveBugRoomView, ...
            ├── games/        # PenguinDomGame, LaserMazeGame
            ├── iot/          # ChronoSensorTwin
            └── brandak/      # OnboardingScreen, CuratorPassCard, EmptyState, Illustrations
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
| Le fond d'un couloir ou du hall | `variables.css` | Remplacer `--decor-corridor-floor-1` (ou 2, 3, `--decor-hall`) par `url('/decors/etage1.jpg') center/cover`. |
| Le fond des portes | `frontend/src/components/layout/layout.css` | `.door--floor-1 .door__arch { --door-bg: url('/decors/porte.jpg'); }` (une seule propriété). |
| Les décors à côté des portes | `layout.css` | `.door__decor--painting { background-image: url(...) }` (classes `--painting`, `--clock`, `--statue`, `--badge`). |
| Le pingouin | `frontend/src/components/visual-novel/PenguinGuide.tsx` | Chaque partie est un groupe `<g id="tux-body">`, `tux-eyes`, `tux-beak`, `tux-wings`, `tux-belly`, `tux-headwear`, `tux-accessory`... Remplaçable par une `<image>` SVG. |
| Les options de personnalisation | `PenguinCustomizer.tsx` | Tableaux `PLUMAGE_OPTIONS`, `HEADWEAR_OPTIONS`, `ACCESSORY_OPTIONS`. |
| Le contenu des salles | `frontend/src/data/roomsData.ts` | Titre, année, textes, type de salle, artefact, mécanisme d'ouverture. |
| Les dialogues | `frontend/src/data/dialoguesData.ts` | Arbre `INTRO_DIALOGUE` (choix, effet sur la lucidité), lignes du bug, excuses. |
| Les effets de bug | `frontend/src/styles/glitch.css` | Animations `glitch-shake`, `glitch-slice`, ambiance `.rave-room`. |
| La musique | `frontend/src/services/audioEngine.ts` | `BPM`, `ACID_PATTERN`, `ACID_ACCENTS`, `ACID_SLIDES`. |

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
   | `ADMIN_TOKEN` | backend | jeton pour supprimer un score (`DELETE /api/leaderboard/:id`) |
   | `FRONTEND_PORT` | frontend | `80` |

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
| `GET` | `/api/leaderboard` | Top 10 du Dédale (score décroissant puis temps croissant) |
| `POST` | `/api/leaderboard` | Enregistrer `{ username, score, timeSeconds }`, renvoie le rang |
| `DELETE` | `/api/leaderboard/:id` | Modération (en-tête `x-admin-token`) |
| `GET` | `/api/iot/telemetry?limit=60&visitorId=` | Historique du Chrono-Sensor M-46 |
| `POST` | `/api/iot/anomaly` | Pic d'anomalie (déclenché par la salle Rave) |

Toutes les entrées sont validées avec Zod ; les erreurs renvoient `400 VALIDATION_ERROR`.

---

*Projet réalisé pour la Nuit de l'Info 2026. Les salles décrivant la période 2027-2046 sont de l'anticipation.*
