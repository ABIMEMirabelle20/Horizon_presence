# Module Administration (Horizon Présence)

Implémentation complète de l'espace Administration : 10 pages, mise en page, composants, graphiques, services simulés.
Point d'entrée dans l'application : `src/pages/admin/AdminSpace.jsx` (monte `HorizonAdminModule` sur `/admin/*`).
La page de connexion commune (`HorizonLogin`) vient aussi de ce module et est utilisée par `src/pages/auth/Login.jsx`.

> **Tout est simulé.** Aucun serveur n'est contacté : les données (élèves, cours, présences...) sont fictives, générées au premier chargement et enregistrées dans le `localStorage` du navigateur. Un bandeau « Mode démonstration » le rappelle dans la barre latérale.

## Pages

| Page | Route |
| --- | --- |
| Tableau de bord | `/admin/dashboard` |
| Élèves | `/admin/students` |
| Classes, matières, cours, enseignants | `/admin/classes` |
| Emploi du temps | `/admin/timetable` |
| Supervision des présences | `/admin/attendance` |
| Demandes et plaintes | `/admin/requests` |
| Notifications et alertes | `/admin/notifications` |
| Rapports (PDF) | `/admin/reports` |
| Profil | `/admin/profile` |
| Paramètres | `/admin/settings` |

## Structure

```
index.jsx                  HorizonAdminModule, HorizonLogin
routes/AdminRoutes.jsx     routes relatives des 10 pages
pages/admin/, pages/auth/  les pages
components/ui|layout|charts
context/                   contexts.js (objets), hooks.js (useAuth, useToast...), fournisseurs
services/                  couche API SIMULÉE : un fichier par domaine (mockDb.js = base fictive)
data/seed.js               jeu de données fictif
config/                    moduleConfig.js (chemins), navigation.js, theme.js
styles/                    theme.css (palette), tout sous .hp-admin (aucun conflit avec le reste de l'application)
```

## Charte graphique

Palette centralisée dans `styles/theme.css` : Blue Horizon `#5B9BD5`, Soft Blue `#A9CFE8`, Deep Navy `#183B56`, Light Blue `#EAF4FB`, Pale Blue `#F4F9FD`, succès `#28A879`, attention `#E9A23B`, erreur `#DC5B64`. Un mode sombre est disponible (Paramètres, Apparence et sécurité).

## Ce qui reste à brancher sur le backend

| Élément | Comportement actuel | À brancher sur |
| --- | --- | --- |
| Authentification | Comptes de test dans `src/context/AuthContext.jsx` | Endpoint de connexion Laravel |
| Toutes les données | Jeu fictif (`services/` + `data/seed.js`) | API REST (élèves, classes, cours, créneaux, séances, demandes...) |
| Notifications aux parents | Notification interne simulée | Service e-mail / SMS |
| Pièces justificatives | Noms de fichiers uniquement | Stockage de fichiers |
| Alertes d'absences répétées | Calculées à l'initialisation | Règle côté serveur selon les paramètres de seuil |
| Rapports PDF | Générés dans le navigateur | Éventuellement côté serveur |
| Photo de profil | Base64 dans le navigateur | Stockage de fichiers |

Les pages n'importent que `services/index.js` : **remplacer le corps d'un service par des appels HTTP ne modifie aucune page.** Exemple :

```js
// services/studentService.js
import { http } from './http'                                  // client axios/fetch avec le jeton d'authentification
export const listStudents = () => http.get('/students').then((r) => r.data)
```
Conserver la même forme de retour et lever `ServiceError(message, fieldErrors)` pour les erreurs de validation (422) : les formulaires affichent alors les erreurs par champ. Une fois tous les services branchés, supprimer `services/mockDb.js` et `data/seed.js`, et passer `demoBanner={false}` dans `AdminSpace.jsx`.

## Isolation des styles

Tout le CSS du module est préfixé par `.hp-admin` : il ne modifie ni n'est modifié par `index.css` ou les autres espaces. Le mode sombre utilise l'attribut `data-hp-theme` (sans effet hors du module). Éviter `!important` dans les styles globaux.
