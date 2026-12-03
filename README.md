# Différenciateur pédagogique v4.3

Fiches d’exercices différenciées au format A5, générées avec **Albert API** (l’IA de l’État) à partir d’un exercice d’étude de la langue.

- Trois parcours au même objectif : **Soutien**, **Défi** et **Accessible** (ULIS, FALC, pictogrammes, gros caractères). Pour chacun, vous réglez le niveau de Bloom, l’étayage (fort, modéré, léger) et le nombre d’items.
- Tout reste modifiable : titre, objectif, rappel, exemple résolu, étapes de consigne avec pictogramme, items (énoncé, réponse, coup de pouce, niveau), production écrite sur lignes Seyès, critères de réussite.
- Une démarche réflexive en cinq étapes (voir plus bas) : analyse, rédaction, critique croisée, révision, relecture. Des contrôles sans IA s’y ajoutent : dépassement de la page A5, réponse manquante, item d’application absent, consignes FALC trop longues, écart entre le niveau de Bloom déclaré et le niveau estimé. Vous appliquez ou ignorez chaque point signalé.
- Impression en A5, ou deux A5 sur une feuille A4 paysage. Corrigés en option, sans fond coloré. Sur la fiche élève, le parcours peut être désigné par une forme (« Parcours rond ») plutôt que par « Soutien ».
- Import d’un exercice papier par photo (OCR Albert), ou depuis un PDF avec choix de la page et cadrage de l’exercice.

## Importer un exercice depuis un PDF

1. Dans « Exercice de départ », cliquez sur « Importer un PDF » et choisissez un document (30 Mo maximum).
2. Sélectionnez sa page avec le sélecteur ou les boutons précédent/suivant.
3. Cliquez sur « Cadrer l’exercice », puis tracez un rectangle autour de la consigne et des questions, avec la souris ou le doigt.
4. Déplacez le cadre ou ajustez ses coins. L’aperçu « Exercice cadré » montre ce qui sera envoyé. Les flèches du clavier déplacent le cadre ; Maj + flèches le redimensionne.
5. Cliquez sur « Lire l’exercice cadré ». Le texte reconnu remplace l’exercice de départ ; relisez-le avant de générer les parcours.

Le PDF est affiché localement avec PDF.js, y compris les documents scannés. Seule l’image de la zone sélectionnée est transmise à l’OCR Albert. Les PDF protégés par mot de passe doivent être déverrouillés avant l’import. Vous pouvez annuler l’import sans modifier le texte en cours.

Les fichiers du lecteur PDF (worker, polices et décodeurs) sont préparés automatiquement par `npm ci` via `scripts/prepare-pdfjs.mjs`, et servis depuis l’application. Aucun CDN externe n’est utilisé. Après une installation avec `--ignore-scripts`, lancez `npm run postinstall` avant de démarrer ou de compiler.

## La démarche réflexive

| Étape | Modèle | Ce qui se passe |
|---|---|---|
| 1. Analyse didactique | `gpt-oss-120b`, raisonnement modéré | Objectif commun, règle, exceptions retenues pour le niveau, erreurs prévisibles, 6 à 8 exemples dont la réponse est vérifiée, plan de chaque parcours. |
| 2. Rédaction | `gemma-4-31b-it`, mode réflexion | Un appel par parcours, en parallèle. Chaque fiche part de l’analyse, reprend l’objectif mot pour mot et puise dans les exemples vérifiés. Un brouillon de réflexion précède la fiche, puis il est retiré. |
| 3. Critique croisée | `gpt-oss-120b`, raisonnement élevé obligatoire | Un examen complet par parcours, puis une comparaison globale dans des appels séparés. Le critique refait chaque item et applique la grille : justesse, objectif, Bloom réel, étayage, FALC, progression, consignes, langue et longueur. Chaque problème est classé bloquant, important ou mineur. |
| 4. Révision | `gemma-4-31b-it`, mode réflexion | Les fiches qui ont un problème bloquant ou important sont corrigées par leur rédacteur, avec un compte rendu de chaque correction. |
| 5. Relecture finale | `gpt-oss-120b` et `ministral-3-8b` | L’un vérifie les réponses, les ambiguïtés et les consignes ; l’autre l’orthographe et la grammaire. Les points relevés vous sont proposés, rien n’est modifié sans vous. |

L’onglet « Analyse et démarche » montre chaque étape, la critique et les comptes rendus de révision. L’analyse y est modifiable : corrigez une règle, retirez un exemple douteux, puis cliquez sur « Rédiger à nouveau à partir de cette analyse ».

Deux modes au choix sous le bouton de génération :

- **Approfondie** : les cinq étapes, plusieurs minutes et 10 à 13 appels à Albert pour trois parcours (hors réparations éventuelles).
- **Rapide** : analyse, rédaction et relecture, environ 1 à 2 minutes.

Ces durées sont des estimations, à mesurer sur votre instance. Une démarche identique déjà menée est reprise du navigateur sans nouvel appel.

L’analyse attend jusqu’à 180 secondes la réponse du modèle principal. En cas de délai, d’indisponibilité ou de réponse inexploitable, elle tente une reprise avec le modèle de rédaction (ou `ALBERT_MODEL_ANALYSE_SECOURS`), avec le même schéma de validation. Les essais et réparations partagent un budget total de 270 secondes, inférieur aux 300 secondes de la fonction Vercel. Le journal indique quand le secours a été utilisé. Une clé absente/refusée ou un quota atteint arrête la démarche, sans nouvelle tentative.

La critique conserve un budget de 14 000 tokens par appel, avec un délai de 260 secondes et un budget total de 280 secondes incluant les réparations. Les examens individuels sont enchaînés pour limiter la pression sur le service, puis tous les parcours sont comparés ensemble. Un examen incomplet n’est pas considéré comme conforme. Une erreur laisse visibles les résultats obtenus et signale les contrôles non vérifiés.

Dans « Analyse et démarche », « Relancer la critique et la révision » reprend les fiches existantes, y compris vos modifications, sans nouvel appel d’analyse ni de rédaction. Les corrections suggérées peuvent ensuite entraîner une révision automatique des parcours concernés.

Pour la critique, le niveau de réflexion élevé est maintenu pendant les replis de format et la réparation JSON. Un refus des paramètres est signalé, sans passage automatique à une réflexion moindre ni à un autre modèle. Le critique doit être configuré avec un modèle différent du rédacteur. `ALBERT_REFLEXION=off` empêche donc la critique de s’exécuter. Les autres étapes conservent leur mécanisme de repli des paramètres non pris en charge.

## Où sont les données ?

Il n’y a **aucune base de données**. Chaque enseignant a sa bibliothèque dans son propre navigateur, et les créations des collègues ne se mélangent pas. Pour sauvegarder ou transmettre des fiches, utilisez « Exporter » (une fiche) ou « Sauvegarder toute la bibliothèque », puis « Importer un fichier » chez le collègue.

Attention : vider les données du navigateur efface la bibliothèque. Faites une sauvegarde de temps en temps.

Le seul code côté serveur est un **relais sans mémoire** (`src/pages/api/`). Il transmet les demandes à Albert sans rien enregistrer. Il évite d’exposer une clé dans la page et de se heurter aux restrictions des navigateurs.

## Installation

Prérequis : Node.js 24 LTS, également utilisée sur Vercel.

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

Les tests navigateur démarrent l’application sur le port 3100 et un faux service Albert sur le port 3101. Ils vérifient l’accès, les entrées invalides, l’absence de clé, l’édition, la bibliothèque, l’import/export, l’impression A5/A4, les cinq étapes de la démarche approfondie, le mode rapide, le cache, la modification de l’analyse et l’OCR avec une clé fictive. Ils ne consomment aucun quota. La génération réelle et la disponibilité des modèles doivent être confirmées avec une clé Albert valide.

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

Chaque étape est une route séparée, appelée depuis le navigateur : aucune fonction ne porte toute la démarche. Les routes déclarent une durée maximale de 300 s, accordée par le calcul « Fluid » de Vercel, activé par défaut sur les projets récents.

## Modèles utilisés

| Rôle | Variable | Valeur par défaut |
|---|---|---|
| Rédaction et révision | `ALBERT_MODEL_GENERATION` | `gemma-4-31b-it` |
| Analyse, critique, vérification des réponses | `ALBERT_MODEL_RAISONNEMENT` | `gpt-oss-120b` |
| Orthographe et grammaire | `ALBERT_MODEL_RELECTURE` | `ministral-3-8b-instruct-2512` |
| Photo → texte | `ALBERT_MODEL_OCR` | `lightonocr-3-4b` |

Le rédacteur et le critique doivent rester deux modèles différents : un modèle qui relit son propre travail valide souvent ses erreurs. Au palier « Expérimentation », `gpt-oss-120b` est limité à 10 requêtes par minute et 1 000 par jour, soit trois appels par démarche approfondie.

Le catalogue d’Albert évolue souvent. Si un modèle est retiré, remplacez l’identifiant par celui que renvoie `GET https://albert.api.etalab.gouv.fr/v1/models`, sans rien changer d’autre.

La sortie est contrainte par un schéma JSON. Si l’instance Albert ne l’accepte pas, l’application passe au mode `json_object`, puis au texte libre, et retient ce choix. Chaque réponse est validée (zod), avec une tentative de réparation automatique.

## Personnaliser

- **Prompts** : `src/lib/prompts.js`, une section par étape (analyse, rédaction, grille de critique, révision, relecture).
- **Enchaînement des étapes** : `src/lib/demarche.js`.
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
    api/analyser.js       Étape 1 : analyse didactique
    api/generer.js        Étape 2 : rédaction d’un parcours
    api/critiquer.js      Étape 3 : critique croisée
    api/reviser.js        Étape 4 : révision d’un parcours
    api/relire.js         Étape 5 : relecture finale (+ Grammalecte)
    api/ocr.js            Relais Albert : photo → texte
    api/etat.js, api/acces.js
  components/
    creation/             Réglages, analyse et démarche, points à vérifier
    fiche/                Fiche A5, aperçu, éditeur, pictogrammes
    impression/           Options et zone d’impression
  lib/                    Albert, schémas, prompts, stockage local, contrôles
  middleware.js           Code d’accès
```
