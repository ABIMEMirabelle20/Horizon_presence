# Horizon Présence - Frontend

Application React (Vite, React Router) de gestion de présence scolaire. **Une seule application**, quatre espaces : Administration, Enseignants, Élèves, Parents.

## Lancer le projet

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint       # doit afficher 0 problème
npm run build      # build de production
```

## Comptes de test (authentification simulée)

Sur la page de connexion, un clic sur un compte remplit le formulaire. Mot de passe commun : `Horizon2026!`

| Espace | E-mail |
| --- | --- |
| Administration | `admin@horizon.test` |
| Enseignants | `prof@horizon.test` |
| Élèves | `eleve@horizon.test` |
| Parents | `parent@horizon.test` |

Chaque utilisateur est envoyé automatiquement vers l'espace de son rôle et ne peut pas ouvrir les autres.

## Architecture

```
src/
  main.jsx                      démarre React
  App.jsx                       le SEUL BrowserRouter + AuthProvider
  context/
    auth.js                     useAuth(), HOME_BY_ROLE (rôle -> page d'accueil)
    AuthContext.jsx             AuthProvider (authentification simulée, à remplacer par l'API)
  routes/
    AppRoutes.jsx               table des routes : une ligne par espace (fichier PARTAGÉ)
    RequireRole.jsx             garde : connecté + bon rôle
    TeacherRoutes.jsx           routes de l'espace Enseignants (appartient à son binôme)
    StudentRoutes.jsx           routes de l'espace Élèves (appartient à son binôme)
    ParentRoutes.jsx            routes de l'espace Parents (appartient à son binôme)
    safeImport.js, ComingSoon.jsx   affichent un message provisoire tant qu'une page est vide
  layouts/                      TeacherLayout, StudentLayout, ParentLayout (à écrire par chaque binôme)
  pages/
    auth/Login.jsx              connexion commune aux quatre espaces
    admin/AdminSpace.jsx        point d'entrée de l'espace Administration
    teacher/TeacherDashboard.jsx   (binôme Enseignants)
    student/StudentDashboard.jsx   (binôme Élèves)
    parent/ParentDashboard.jsx     (binôme Parents)
  modules/
    horizon-admin/              toute l'implémentation de l'Administration (voir son README)
  components/, services/, assets/   dossiers partagés (inchangés)
```

## Routes

| Adresse | Rôle | Fichier d'entrée |
| --- | --- | --- |
| `/login` | public | `pages/auth/Login.jsx` |
| `/admin/*` | admin | `pages/admin/AdminSpace.jsx` puis `modules/horizon-admin` |
| `/teacher/*` | teacher | `routes/TeacherRoutes.jsx` |
| `/student/*` | student | `routes/StudentRoutes.jsx` |
| `/parent/*` | parent | `routes/ParentRoutes.jsx` |

## Comment un binôme développe son espace (Enseignants, Élèves, Parents)

1. Travailler **uniquement** dans : `pages/<espace>/`, `layouts/<Espace>Layout.jsx` et `routes/<Espace>Routes.jsx`.
2. Écrire `TeacherDashboard.jsx` (ou `StudentDashboard.jsx`, `ParentDashboard.jsx`) avec un `export default`. Dès que le fichier exporte un composant, il remplace automatiquement le message « en cours de développement » : **aucune modification de `AppRoutes.jsx` n'est nécessaire**.
3. Pour une mise en page commune de l'espace (menu, barre supérieure) : écrire `layouts/<Espace>Layout.jsx` avec `export default` et un `<Outlet />` à l'endroit où les pages s'affichent.
4. Pour ajouter une page : créer le fichier dans `pages/<espace>/` puis ajouter une ligne dans `routes/<Espace>Routes.jsx` :
```jsx
<Route path="presence" element={<Presence />} />     // devient /teacher/presence
```
5. Récupérer l'utilisateur connecté avec `const { user, logout } = useAuth()` (import depuis `context/auth`).
6. Ne jamais importer un fichier d'un autre espace. Un composant utile à plusieurs espaces va dans `components/` après accord.

## Fichiers partagés (un seul responsable : le chef de projet)

`App.jsx`, `routes/AppRoutes.jsx`, `routes/RequireRole.jsx`, `context/`, `index.css`, `package.json`.
Besoin d'une modification ? La demander au responsable (message ou Pull Request) au lieu de modifier le fichier.

## Dépendances

Avant d'installer une nouvelle bibliothèque, l'annoncer au groupe. Après chaque `git pull`, lancer `npm install`.
Bibliothèques ajoutées pour l'Administration : `react-router-dom`, `framer-motion`, `recharts`, `lucide-react`, `jspdf`, `jspdf-autotable`, `@fontsource-variable/inter`, `@fontsource-variable/plus-jakarta-sans`.

## Branches Git

`main` (stable) <- `develop` (intégration) <- `feature/administration`, `feature/enseignants`, `feature/eleves`, `feature/parents`.
Ne jamais pousser directement sur `main`.

## Brancher le backend

L'authentification simulée est dans `context/AuthContext.jsx` ; les données de l'Administration passent par `modules/horizon-admin/services/` (simulées). Le client HTTP commun est à écrire dans `services/api.js`. Voir `src/modules/horizon-admin/README.md`.
