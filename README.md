# Différenciateur pédagogique v4

Fiches d’exercices différenciées au format A5, générées avec **Albert API** (l’IA de l’État) à partir d’un exercice d’étude de la langue.

- Trois parcours au même objectif : **Soutien**, **Défi** et **Accessible** (ULIS, FALC, pictogrammes, gros caractères). Pour chacun, vous réglez le niveau de Bloom, l’étayage (fort, modéré, léger) et le nombre d’items.
- Tout reste modifiable : titre, objectif, rappel, exemple résolu, étapes de consigne avec pictogramme, items (énoncé, réponse, coup de pouce, niveau), production écrite sur lignes Seyès, critères de réussite.
- Relecture automatique : un second modèle Albert signale les fautes, les réponses douteuses et les ambiguïtés. Des contrôles sans IA s’y ajoutent (dépassement de la page A5, réponse manquante, item d’application absent, consignes FALC trop longues). Vous appliquez ou ignorez chaque point.
- Impression en A5, ou deux A5 sur une feuille A4 paysage. Corrigés en option, sans fond coloré. Sur la fiche élève, le parcours peut être désigné par une forme (« Parcours rond ») plutôt que par « Soutien ».
- Import d’un exercice papier par photo (OCR Albert).

## Où sont les données ?

Il n’y a **aucune base de données**. Chaque enseignant a sa bibliothèque dans son propre navigateur, et les créations des collègues ne se mélangent pas. Pour sauvegarder ou transmettre des fiches, utilisez « Exporter » (une fiche) ou « Sauvegarder toute la bibliothèque », puis « Importer un fichier » chez le collègue.

Attention : vider les données du navigateur efface la bibliothèque. Faites une sauvegarde de temps en temps.

Le seul code côté serveur est un **relais sans mémoire** (`src/pages/api/`). Il transmet les demandes à Albert sans rien enregistrer. Il évite d’exposer une clé dans la page et de se heurter aux restrictions des navigateurs.

## Installation

Prérequis : Node.js 22.15 ou plus récent (Node.js 24 LTS recommandé).

```bash
npm ci
cp .env.example .env.local   # puis renseignez ALBERT_API_KEY (facultatif, voir plus bas)
npm run dev                  # http://localhost:3000
```

Le bouton « Voir des fiches d’exemple » fonctionne sans clé : il permet de tester l’éditeur et l’impression.

Les polices Public Sans et Atkinson Hyperlegible sont fournies par les dépendances locales : la compilation ne dépend pas de Google Fonts.

## Vérifications

```bash
npm test                     # données, imports et sécurité
npm run build                # compilation de production
npx playwright install chromium
npm run test:e2e             # parcours dans Chromium, après compilation
npm audit                    # vulnérabilités des dépendances
```

Les tests navigateur démarrent l’application sur le port 3100 et un faux service Albert sur le port 3101. Ils vérifient l’accès, les entrées invalides, l’absence de clé, l’édition, la bibliothèque, l’import/export, l’impression A5/A4 et les routes de génération, relecture et OCR avec une clé fictive. Ils ne consomment aucun quota. La génération réelle et la disponibilité des modèles doivent être confirmées avec une clé Albert valide.

Les exports PDF de vérification sont placés dans `test-results/`, ignoré par Git. Une installation existante de Chromium peut être utilisée avec `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

L’import valide l’ensemble du fichier avant de modifier la bibliothèque. Les routes Albert vérifient aussi le cookie d’accès côté serveur.

## Clés Albert : deux façons de faire

1. **Une clé sur le serveur** (`ALBERT_API_KEY`). Tous les collègues partagent votre quota. Définissez alors aussi `ACCESS_CODE` et communiquez ce code à vos collègues : sans lui, n’importe qui ayant l’adresse pourrait consommer votre quota.
2. **Une clé par enseignant**. Chacun colle la sienne dans « Réglages ». Elle reste dans son navigateur et n’accompagne que ses propres demandes. Vous pouvez alors ne définir aucune clé serveur.

Les deux peuvent coexister : la clé personnelle est prioritaire.

## Déploiement sur Vercel

1. Poussez le dossier sur GitHub, puis importez-le dans Vercel (Next.js est détecté).
2. Ajoutez les variables de `.env.example` dans les réglages du projet.
3. `vercel.json` place les fonctions à Paris (`cdg1`).

Une génération dure 20 à 40 secondes. Les routes déclarent une durée maximale de 120 s, accordée par le calcul « Fluid » de Vercel, activé par défaut sur les projets récents.

## Modèles utilisés

| Rôle | Variable | Valeur par défaut |
|---|---|---|
| Rédaction des fiches | `ALBERT_MODEL_GENERATION` | `gemma-4-31b-it` |
| Relecture | `ALBERT_MODEL_RELECTURE` | `ministral-3-8b-instruct-2512` |
| Photo → texte | `ALBERT_MODEL_OCR` | `lightonocr-3-4b` |

Le catalogue d’Albert évolue souvent. Si un modèle est retiré, remplacez l’identifiant par celui que renvoie `GET https://albert.api.etalab.gouv.fr/v1/models`, sans rien changer d’autre.

La sortie est contrainte par un schéma JSON. Si l’instance Albert ne l’accepte pas, l’application passe au mode `json_object`, puis au texte libre, et retient ce choix. Chaque réponse est validée (zod), avec une tentative de réparation automatique.

## Personnaliser

- **Prompts** : `src/lib/prompts.js`. Ils contiennent les règles de langue, la terminologie, les consignes par parcours et le format attendu.
- **Niveaux de Bloom, étayages, parcours, notions proposées** : `src/lib/pedagogie.js`.
- **Mise en page de la fiche A5** : `src/components/fiche/FicheA5.jsx` et la section « Fiche A5 » de `src/styles/globals.css`.
- **Police Luciole** pour les fiches : voir `public/fonts/LISEZMOI.txt`. Sans elle, Atkinson Hyperlegible est utilisée.
- **Grammalecte** (facultatif) : définissez `GRAMMALECTE_URL` vers un serveur `grammalecte-server.py`. La relecture vérifie alors aussi les consignes et les réponses. Elle ne vérifie pas les énoncés, qui peuvent contenir des erreurs volontaires.

## Arborescence

```
src/
  pages/
    index.js              Créer des fiches
    bibliotheque.js       Ma bibliothèque (navigateur)
    acces.js              Code d’accès (si ACCESS_CODE)
    api/generer.js        Relais Albert : une fiche par parcours
    api/relire.js         Relais Albert (+ Grammalecte) : relecture
    api/ocr.js            Relais Albert : photo → texte
    api/etat.js, api/acces.js
  components/
    creation/             Réglages, points à vérifier
    fiche/                Fiche A5, aperçu, éditeur, pictogrammes
    impression/           Options et zone d’impression
  lib/                    Albert, schémas, prompts, stockage local, contrôles
  middleware.js           Code d’accès
```
