CAHIER DES CHARGES DU PROJET D'ORGANISATION D'EVENEMENT 

*Projet fil rouge 2026-2027 – Cours de Développement Web (TypeScript / Node.js / Express / MongoDB / Mongoose)*

Équipe : Matthieu Giorgi, Matéo Burger – Décembre 2026*

 1. Le projet

On va faire un site web pour la vie associative de l'école. L'idée, c'est d'avoir tout au même endroit au lieu de chercher les infos sur Insta ou dans les groupes WhatsApp. Les étudiants peuvent voir les associations et les événements, et s'inscrire. Les responsables d'asso gèrent leurs événements depuis un back-office.

 2. Les utilisateurs

| Rôle | Ce qu'il peut faire |

 Visiteur | Voir les assos et les événements, créer un compte ou se connecter
 Étudiant | Pareil, plus s'inscrire à un événement, annuler et voir ses inscriptions 
 Responsable d'asso | Gérer uniquement les événements de son asso et voir les inscrits 
 Admin | Tout gérer 

 3. Ce que le site doit faire

/Site public\

- Inscription, connexion et déconnexion (avec une session)
- Liste des associations et des événements
- Recherche et filtres sur les événements (mot-clé, catégorie, date)
- Fiche détaillée d'un événement
- S'inscrire à un événement, annuler, et page « Mes inscriptions »

/Back-office\

- Associations : créer, modifier, activer ou désactiver
- Événements : créer, modifier, supprimer, publier
- Voir la liste des inscrits d'un événement
- Gérer les utilisateurs et leurs rôles (admin seulement)

/Côté serveur\ :
 CRUD complet sur les 4 objets, routes protégées et vérification des droits.

 4. Règles à respecter

- Pas de double inscription au même événement
- Pas d'inscription si l'événement est complet
- Seuls les événements publiés (et les assos actives) sont visibles
- Un responsable ne peut toucher qu'à son asso
- Un étudiant ne peut annuler que ses propres inscriptions
- Un email = un seul compte

 5. Les données (Mongoose)

On aura 4 collections :

- User : prénom, nom, email (unique), mot de passe (haché), rôle (student, manager, admin), association (pour les responsables)
- Association : nom, description, email de contact, logo, actif (oui/non)
- Event : titre, description, date, lieu, capacité, catégorie, publié (oui/non), association organisatrice
- Registration : utilisateur, événement, date d'inscription, statut (confirmée ou annulée)

Les relations : une asso a plusieurs événements, un événement a plusieurs inscriptions, et un utilisateur a plusieurs inscriptions. Donc entre utilisateurs et événements c'est du plusieurs-à-plusieurs, qui passe par Registration. On mettra un index unique sur (user, event) pour empêcher les doublons et on utilisera `populate()` pour récupérer les données liées.

 6. Technos et organisation du code

TypeScript, Node.js avec Express, EJS pour les vues, MongoDB avec Mongoose, et un peu de CSS (peut-être Bootstrap). Le code suit le modèle MVC :

```
src/
  models/
  controllers/   (public/ et admin/)
  routes/        (public/ et admin/)
  middlewares/
  views/         (public/, admin/, partials/)
  app.ts
```

Le back-office est séparé du site public et accessible sur `/admin`.

 7. Sécurité

- Mots de passe hachés avec bcrypt
- Middlewares pour vérifier que l'utilisateur est connecté et qu'il a le bon rôle
- Validation des données envoyées par les formulaires
- Le fichier `.env` n'est pas mis sur Git

 8. Organisation du groupe

On utilise Git (GitHub ou GitLab) avec une branche par fonctionnalité, et on relit les merge requests entre nous. La feuille de route est gérée avec des issues ou un tableau Kanban, et on tient un journal de suivi après chaque séance.

Répartition prévue : Matthieu s'occupe du Backend, Matéo du Front end, cahier des charges.

 9. Ce qu'on rendra

- Le code sur Git
- Le schéma des données et des relations
- Un README (installation et lancement)
- La feuille de route et le journal de suivi
- La présentation finale
