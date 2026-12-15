# ISEN Event – Vie associative et événements

Application web permettant aux étudiants de consulter les associations et les événements de l'école,
de s'inscrire aux événements, et aux responsables autorisés de gérer les contenus depuis un back-office.

**Stack :** TypeScript · Node.js · Express 5 · MongoDB · Mongoose · EJS (ejs-mate) · Tailwind (CDN)

## Installation

Prérequis : Node.js 20+ et une base MongoDB (locale ou Atlas).

```bash
npm install
cp .env.example .env        # puis renseigner les valeurs (voir ci-dessous)
npm run seed                # (optionnel) données de démonstration – ⚠ vide les collections
npm run dev                 # serveur de développement : http://localhost:3000
```

| Variable         | Rôle                                                              |
|------------------|-------------------------------------------------------------------|
| `PORT`           | Port du serveur (3000 par défaut)                                 |
| `MONGODB_URI`    | Chaîne de connexion MongoDB                                       |
| `SESSION_SECRET` | Secret de signature des sessions (obligatoire en production)      |

Production : `npm run build` puis `npm start` (avec `NODE_ENV=production`).

### Comptes de démonstration (après `npm run seed`)

| Rôle                  | Email              | Mot de passe     |
|-----------------------|--------------------|------------------|
| Administrateur        | `admin@isen.fr`    | `Admin123!`      |
| Responsable (BDE)     | `manager@isen.fr`  | `Manager123!`    |
| Étudiant              | `etudiant@isen.fr` | `Etudiant123!`   |

## Architecture (MVC)

```
src/
├── app.ts                  Configuration Express (vues, session, sécurité, routes)
├── server.ts               Point d'entrée : connexion MongoDB puis démarrage
├── seed.ts                 Jeu de données de démonstration
├── config/                 db.ts (connexion), env.ts (variables d'environnement, fuseau)
├── models/                 Modèles Mongoose : User, Association, Event, Registration
├── controllers/            Logique des pages : auth, public, registration, admin
├── routes/                 public.ts (front), auth.ts, admin.ts (back-office)
├── middlewares/            auth (session, rôles, flash), render, errorHandler
├── services/               Règles métier : eventService (inscription, places), permissions
├── utils/                  errors, http (pagination, validation d'identifiants…)
└── types/                  Déclarations TypeScript (session, Express)
views/                      Vues EJS : layouts/, partials/, public/, auth/, admin/, errors/
public/                     Fichiers statiques : css/custom.css, js/app.js
```

Le front public (`routes/public.ts`, vues `public/`) est séparé du back-office
(`routes/admin.ts`, vues `admin/`, layout dédié).

## Modèle de données et relations

```
User ───────────────┐ (manager)
  role: student|manager|admin
  association ──────┼──▶ Association
                    │       name (unique), description, contact, logo, active
Registration        │              ▲
  user ─────────────┘              │ 1 association organise N événements
  event ──────────▶ Event ─────────┘
  createdAt (date d'inscription)    title, description, date, location,
  unique(user, event)               capacity, category, published, association
```

- `Event.association → Association` : association organisatrice (`populate` pour l'affichage).
- `Registration.user → User` et `Registration.event → Event` : table de liaison étudiant ↔ événement.
- `User.association → Association` : renseignée pour un responsable associatif (il ne gère que celle-ci).
- Les places restantes ne sont pas stockées : `remainingSeats = capacity − nombre d'inscriptions`
  (calculé par `withRemainingSeats`, donc toujours cohérent).

## Rôles et droits

| Action                                         | Étudiant | Responsable (manager)       | Admin |
|------------------------------------------------|:--------:|:---------------------------:|:-----:|
| Consulter associations/événements publiés      | ✔        | ✔                           | ✔     |
| S'inscrire / annuler / voir ses inscriptions   | ✔        | ✔                           | ✔     |
| Accéder au back-office                         | ✘        | ✔                           | ✔     |
| Créer / désactiver une association             | ✘        | ✘                           | ✔     |
| Modifier une association                       | ✘        | la sienne uniquement        | ✔     |
| Créer / modifier / publier / supprimer un événement, voir les inscrits | ✘ | ceux de son association | ✔ |

Les droits sont vérifiés **côté serveur** : middleware `requireRole` pour le rôle, puis
`canManageAssociation` dans chaque contrôleur pour l'appartenance (un manager qui forge une
requête vers l'événement d'une autre association reçoit un `403`).

## Règles métier

- Pas de double inscription (index unique `{user, event}` + vérification applicative).
- Capacité maximale respectée, y compris avec des inscriptions simultanées (contrôle a posteriori).
- Inscription possible uniquement à un événement **publié**, **non passé**, d'une association **active**.
- La capacité d'un événement ne peut pas être réduite sous le nombre d'inscrits.
- La suppression d'un événement supprime ses inscriptions (pas de données orphelines).
- Un manager ne peut ni changer l'association d'un événement, ni activer/désactiver une association.

## Sécurité

- Mots de passe hachés avec **bcrypt** (12 tours), jamais renvoyés par les requêtes (`select: false`).
- Sessions `express-session` stockées dans MongoDB (`connect-mongo`), cookie `httpOnly`, `sameSite=lax`
  (protège des requêtes POST venant d'un autre site), `secure` en production ; la session est
  régénérée à la connexion (anti *session fixation*).
- Rôle imposé à `student` à l'inscription : le champ n'est jamais lu depuis le formulaire.
- Entrées normalisées en chaînes (`str`) et `urlencoded` non étendu : protection contre l'injection NoSQL.
- Validations Mongoose (`required`, `min`, `enum`, `match`, `validate`) + messages en français.
- `helmet` (en-têtes HTTP), limitation des tentatives sur `/login` et `/register` (`express-rate-limit`).
- Messages de connexion identiques que l'email existe ou non.
- Échappement automatique du HTML par EJS (`<%= %>`) contre le XSS.

**Limite connue :** pas de jeton CSRF dans les formulaires (la protection repose sur `sameSite=lax`).

## Routes

**Public :** `GET /` · `/associations` · `/associations/:id` · `/events` (`?q=&association=&category=&page=`) · `/events/:id`
**Auth :** `GET/POST /register` · `GET/POST /login` · `POST /logout`
**Étudiant :** `POST /events/:id/register` · `POST /events/:id/unregister` · `GET /my-registrations`
**Back-office (`/admin`) :** tableau de bord · associations (liste, création, modification, activation) ·
événements (liste, création, modification, suppression, publication) · `GET /admin/events/:id/registrations`

## Organisation du travail

Branches : `main` (stable) · `develop` (intégration) · `feature/*` (une par fonctionnalité).
Messages de commit : `feat:`, `fix:`, `chore:`, `docs:`.
