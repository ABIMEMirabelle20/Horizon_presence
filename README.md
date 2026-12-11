# Horizon Présence – Frontend

Application web de gestion de la présence scolaire, développée avec **React, Vite et React Router**.

Le projet repose sur une seule application intégrant quatre espaces distincts :
- Administration
- Enseignants
- Élèves
- Parents

Chaque utilisateur accède automatiquement à l'espace correspondant à son rôle après authentification.

---

## 1. Installation et lancement du projet

### Prérequis

Avant de commencer, assurez-vous d'avoir installé :
- Node.js
- npm
- Le backend Laravel du projet Horizon Présence

### Démarrer le backend

L'API Laravel doit être accessible à l'adresse :

`http://127.0.0.1:8000`

Consultez le fichier `../backend/README.md` pour connaître les instructions d'installation et de démarrage du backend.

En développement, Vite redirige automatiquement les requêtes `/api` vers le serveur Laravel.

### Installer les dépendances et lancer le frontend

À la racine du dossier `frontend`, exécutez :

```bash
npm install
```

Pour démarrer le serveur de développement :

```bash
npm run dev
```

Le frontend sera accessible à l'adresse :

`http://localhost:5173`

Autres commandes utiles :

```bash
npm run lint
```
Vérifie le code et signale les éventuelles erreurs de lint.

```bash
npm run build
```
Génère la version de production de l'application.

---

## 2. Comptes de démonstration

Les comptes suivants sont créés par les seeders Laravel lors de l'initialisation de la base de données.

**Mot de passe commun :** `Horizon2026!`

| Espace | Adresse e-mail |
|---|---|
| Administration | `admin@horizon.test` |
| Enseignants | `prof@horizon.test` |
| Élèves | `eleve@horizon.test` |
| Parents | `parent@horizon.test` |

Les comptes de démonstration ne sont volontairement plus affichés sur la page de connexion.

Après authentification :
- L'utilisateur est automatiquement redirigé vers son espace.
- Chaque rôle dispose de ses propres autorisations.
- Un utilisateur ne peut pas accéder aux espaces réservés aux autres rôles.

**Important :** la commande `php artisan migrate:fresh --seed` recrée entièrement la base de données et supprime les données existantes avant d'exécuter les migrations et les seeders. Elle doit donc être utilisée uniquement lorsque cette réinitialisation est souhaitée.

---

## 3. Architecture du frontend

```text
src/
│
├── main.jsx
│
├── App.jsx
│
├── context/
│   ├── auth.js
│   └── AuthContext.jsx
│
├── routes/
│   ├── AppRoutes.jsx
│   ├── RequireRole.jsx
│   ├── TeacherRoutes.jsx
│   ├── StudentRoutes.jsx
│   ├── ParentRoutes.jsx
│   ├── safeImport.js
│   └── ComingSoon.jsx
│
├── layouts/
│   ├── TeacherLayout.jsx
│   ├── StudentLayout.jsx
│   └── ParentLayout.jsx
│
├── pages/
│   ├── auth/
│   │   └── Login.jsx
│   │
│   ├── admin/
│   │   └── AdminSpace.jsx
│   │
│   ├── teacher/
│   │   └── TeacherDashboard.jsx
│   │
│   ├── student/
│   │   └── StudentDashboard.jsx
│   │
│   └── parent/
│       └── ParentDashboard.jsx
│
├── modules/
│   └── horizon-admin/
│       └── Toute l'implémentation de l'espace Administration
│
├── components/
├── services/
└── assets/
```

### Rôle des principaux fichiers

| Fichier | Responsabilité |
|---|---|
| `main.jsx` | Point d'entrée de l'application React. |
| `App.jsx` | Contient le `BrowserRouter` et le `AuthProvider` uniques de l'application. |
| `context/auth.js` | Expose `useAuth()` et la correspondance entre les rôles et leurs pages d'accueil. |
| `context/AuthContext.jsx` | Gère l'authentification via l'API Laravel et le jeton Sanctum. |
| `routes/AppRoutes.jsx` | Centralise les routes des quatre espaces. |
| `routes/RequireRole.jsx` | Protège les routes selon l'authentification et le rôle de l'utilisateur. |
| `routes/*Routes.jsx` | Définit les routes propres aux espaces Enseignants, Élèves et Parents. |
| `pages/auth/Login.jsx` | Contient la page de connexion commune aux quatre espaces. |
| `modules/horizon-admin/` | Regroupe l'implémentation de l'espace Administration. |

---

## 4. Organisation des routes

| Adresse | Accès | Fichier d'entrée |
|---|---|---|
| `/login` | Public | `pages/auth/Login.jsx` |
| `/admin/*` | Administration | `pages/admin/AdminSpace.jsx` |
| `/teacher/*` | Enseignants | `routes/TeacherRoutes.jsx` |
| `/student/*` | Élèves | `routes/StudentRoutes.jsx` |
| `/parent/*` | Parents | `routes/ParentRoutes.jsx` |

### Routes des différents espaces

**Enseignants :**
- Dashboard
- Appel
- Classes
- Emploi du temps
- Rapports
- Profil

**Élèves :**
- Dashboard
- Scanner
- Emploi du temps
- Présences
- Absences
- Demandes
- Notifications
- Profil

**Parents :**
- Dashboard
- Enfants
- Assiduité
- Justification d'absence
- Notifications
- Profil

---

## 5. Guide de développement pour les binômes

Chaque binôme travaille sur son espace respectif : Enseignants, Élèves ou Parents.

### Étape 1 : Respecter les dossiers attribués

Chaque binôme doit travailler uniquement dans les dossiers correspondant à son espace :

- `pages/<espace>/`
- `layouts/<Espace>Layout.jsx`
- `routes/<Espace>Routes.jsx`

### Étape 2 : Créer le Dashboard

Créer le fichier correspondant à son espace :

- `TeacherDashboard.jsx`
- `StudentDashboard.jsx`
- `ParentDashboard.jsx`

Le composant doit être exporté par défaut avec `export default`.

Dès qu'un composant valide est disponible, il remplace automatiquement le message provisoire « En cours de développement ».

Aucune modification de `AppRoutes.jsx` n'est nécessaire pour cette étape.

### Étape 3 : Créer le Layout

Pour définir la mise en page commune de son espace (navigation, menu latéral, barre supérieure), chaque binôme doit créer son fichier Layout.

Le composant doit intégrer un `<Outlet />` à l'endroit où les pages doivent s'afficher.

### Étape 4 : Ajouter une nouvelle page

Créer le composant dans le dossier correspondant à son espace, puis déclarer sa route dans le fichier `routes/<Espace>Routes.jsx`.

Exemple :

```jsx
<Route path="presence" element={<Presence />} />
```

Cette route sera accessible à l'adresse :

`/teacher/presence`

### Étape 5 : Récupérer les informations de l'utilisateur connecté

Pour accéder aux informations de l'utilisateur et à la fonction de déconnexion :

```jsx
const { user, logout } = useAuth();
```

Le hook `useAuth()` est importé depuis :

```jsx
import { useAuth } from '../../context/auth';
```

Adapter le chemin d'importation selon l'emplacement du fichier.

---

## 6. Fichiers partagés : modifications centralisées

Certains fichiers sont communs à toute l'application.

Ils doivent être modifiés uniquement par le responsable du projet :

- `App.jsx`
- `routes/AppRoutes.jsx`
- `routes/RequireRole.jsx`
- `context/`
- `index.css`
- `package.json`

Si un binôme a besoin de modifier l'un de ces fichiers, il doit d'abord en faire la demande au responsable du projet ou proposer une Pull Request.

Cette organisation permet d'éviter les conflits entre les différentes branches.

---

## 7. Dépendances et bibliothèques

Avant d'ajouter une nouvelle bibliothèque, le binôme concerné doit en informer le groupe.

Après chaque récupération des dernières modifications avec Git (`git pull`), exécuter :

```bash
npm install
```

### Principales bibliothèques utilisées

| Bibliothèque | Utilisation |
|---|---|
| `react-router-dom` | Navigation et gestion des routes. |
| `framer-motion` | Animations et transitions. |
| `recharts` | Graphiques et visualisation des données. |
| `lucide-react` | Icônes. |
| `jspdf` | Génération de documents PDF. |
| `jspdf-autotable` | Création de tableaux dans les PDF. |
| `@fontsource-variable/inter` | Typographie Inter. |
| `@fontsource-variable/plus-jakarta-sans` | Typographie Plus Jakarta Sans. |

---

## 8. Gestion des branches Git

Le projet utilise une organisation en branches afin de faciliter le travail collaboratif.

### Organisation

```text
main
  └── develop
        ├── feature/administration
        ├── feature/enseignants
        ├── feature/eleves
        └── feature/parents
```

### Règles de collaboration

- `main` : branche stable contenant les versions validées du projet.
- `develop` : branche d'intégration des différentes fonctionnalités.
- `feature/administration` : développement de l'espace Administration.
- `feature/enseignants` : développement de l'espace Enseignants.
- `feature/eleves` : développement de l'espace Élèves.
- `feature/parents` : développement de l'espace Parents.

**Règle importante :** aucun membre ne doit pousser directement ses modifications sur `main`.

Les fonctionnalités doivent être développées sur leurs branches respectives, puis intégrées dans `develop` après vérification.

---

## 9. Connexion au backend Laravel

Le frontend communique avec le backend Laravel à travers une API REST.

### Authentification

Le fichier `services/api.js` centralise les requêtes HTTP avec Axios.

Il prend notamment en charge :
- L'URL de base de l'API : `${VITE_API_URL}/api`.
- L'ajout automatique du jeton d'authentification dans les en-têtes.
- La gestion des erreurs API.
- La déconnexion automatique lorsqu'une réponse `401 Unauthorized` est reçue.

Le jeton Sanctum est stocké dans `localStorage` sous la clé :

`horizon-presence:token`

### Endpoints d'authentification

Le fichier `context/AuthContext.jsx` communique avec les endpoints suivants :

| Méthode | Endpoint | Fonction |
|---|---|---|
| POST | `/api/login` | Connexion. |
| GET | `/api/me` | Récupération de l'utilisateur connecté. |
| PUT | `/api/me` | Mise à jour du profil. |
| PUT | `/api/me/password` | Modification du mot de passe. |
| POST | `/api/logout` | Déconnexion. |

### Administration

Les services situés dans :

`modules/horizon-admin/services/`

communiquent avec les endpoints `/api/admin/*`.

Les fonctions existantes sont conservées afin de ne pas perturber le fonctionnement des pages.

### Enseignants, Élèves et Parents

Les services suivants assurent la communication avec l'API :

- `services/teacherService.js`
- `services/studentService.js`
- `services/parentService.js`

Chaque service charge les données initiales de son espace via :

- `/api/teacher/bootstrap`
- `/api/student/bootstrap`
- `/api/parent/bootstrap`

La fonction `load()` est appelée par le Layout avant l'affichage des pages.

Les opérations de modification et d'enregistrement sont ensuite effectuées via les endpoints correspondants.

---

## 10. Fonctionnement du système de présence par QR Code

Le système de présence permet aux enseignants d'enregistrer les présences des élèves à l'aide d'un QR Code ou d'un code numérique.

### Déroulement

**1. Ouverture de l'appel par l'enseignant**

L'enseignant ouvre une séance de présence depuis son espace.

Une requête est envoyée au backend :

`POST /api/teacher/sessions`

Le serveur génère :
- Un QR Code valable 120 secondes.
- Des codes numériques à 6 chiffres, renouvelés toutes les 40 secondes.

**2. Validation par l'élève**

Depuis son propre appareil, l'élève accède à la séance ouverte de sa classe.

Il peut ensuite valider sa présence :
- En scannant le QR Code.
- En saisissant le code numérique à 6 chiffres.

La validation est transmise au backend via :

`POST /api/student/scan`

**3. Actualisation des présences**

La liste des présences de l'enseignant est actualisée automatiquement toutes les 3 secondes.

**4. Notifications**

À la clôture de la séance, le système notifie :
- Les élèves absents.
- Leurs parents.
- L'administration.

### Services concernés

- `services/attendanceSession.js`
- `services/teacherService.js`
- `services/studentService.js`
- `services/notifications.js`

Les notifications permettent également de gérer les statuts lu et non lu, avec un enregistrement côté serveur.

---

## 11. Identité visuelle des espaces

Les espaces Enseignants, Élèves et Parents partagent une identité visuelle commune avec l'espace Administration.

Cette approche garantit une expérience utilisateur cohérente sur l'ensemble de la plateforme.

### Composants partagés

| Fichier | Fonction |
|---|---|
| `components/portal/ui.js` | Kit de composants et éléments d'interface. |
| `components/portal/PortalRoot.jsx` | Gestion du thème clair/sombre et des notifications. |
| `components/portal/PortalLayout.jsx` | Structure commune des espaces. |
| `components/portal/portal.css` | Styles spécifiques aux espaces, préfixés par `pt-`. |

Le composant `PortalLayout.jsx` prend notamment en charge :
- La barre latérale de navigation.
- La barre supérieure.
- La navigation par onglets sur mobile.

Chaque espace conserve son propre Layout, chargé de définir sa navigation.

### Gestion des données

Les fichiers suivants participent au fonctionnement des espaces :

- `services/*Service.js` : communication avec l'API.
- `services/mockStore.js` : magasin réactif en mémoire partagé entre les pages d'un même espace.
- `services/notifications.js` : gestion des notifications et de leur état de lecture.
- `services/attendanceSession.js` : gestion des séances de présence.

---

## 12. Configuration pour la production

En développement, le frontend utilise le proxy Vite pour communiquer avec le backend Laravel.

Lorsque le frontend et l'API sont hébergés sur des domaines différents, il est possible de définir l'adresse de l'API avec une variable d'environnement :

```env
VITE_API_URL=https://api.exemple.bj
```

Puis générer le build :

```bash
npm run build
```

Remplacer `https://api.exemple.bj` par l'adresse réelle du backend lors du déploiement.

---

**Horizon Présence – Une plateforme de gestion scolaire réunissant Administration, Enseignants, Élèves et Parents au sein d'une application unique.**