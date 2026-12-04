# Différenciateur pédagogique v5.1

Documents d’exercices différenciés au format A5, générés avec **Albert API** (l’IA de l’État) à partir d’un **objectif de séance** et d’un exercice d’étude de la langue.

## Conception pédagogique

**Tout part de votre objectif.** Vous écrivez ce que l’élève doit savoir faire à la fin de la séance, et ce qui est hors périmètre. L’IA ne le reformule ni ne l’élargit : chaque étape le reçoit tel quel, et chaque item est contrôlé par rapport à lui.

**Trois parcours définis par le degré de maîtrise**, pas par un niveau de Bloom. Ils gardent la tâche de l’exercice de départ ; ce sont les **variables didactiques** qui changent :

| | Consolider (rond) | S’entraîner (triangle) | Approfondir (carré) |
|---|---|---|---|
| L’élève… | ne maîtrise pas encore la procédure | l’applique avec des erreurs | la maîtrise |
| Contexte | mots isolés, très fréquents | groupes nominaux, phrases courtes | phrases, court texte, mots moins fréquents |
| Exceptions | aucune | celles de la leçon | toutes celles du niveau, cas limites |
| Tâche | reconnaître ou choisir, puis transformer | celle de l’exercice de départ | corriger, justifier, réinvestir à l’écrit |
| Étayage | exemple résolu, rappel, coup de pouce | rappel bref, quelques coups de pouce | aucun |

**L’adaptation est une couche, pas un parcours.** Pour chaque parcours, une case « Version adaptée en plus » produit la même fiche en FALC, avec consigne fractionnée, pictogrammes, gros caractères et quantité réduite (ULIS, PAP, PPS). Le niveau de maîtrise visé ne baisse pas. Sur la fiche élève, la version adaptée porte le même repère que son parcours.

**Ce qui accompagne les fiches :**
- un **test de positionnement** de 4 ou 5 items, avec une règle de répartition des élèves ;
- des **passerelles** sur chaque fiche : « Je reprends » pour l’élève qui bloque, « Je vais plus loin » vers le parcours suivant ;
- un **guide de l’enseignant** imprimable : objectif, règle, répartition, **lecture des erreurs** (ce que révèle chaque erreur typique, quelle remédiation, quel parcours) ;
- des **fiches de référence** : dans la bibliothèque, « Utiliser comme modèle » fait de vos meilleures fiches un modèle pour les notions proches.

## La démarche, étape par étape

| Étape | Modèle | Ce qui se passe |
|---|---|---|
| 1. Analyse didactique | `gpt-oss-120b`, raisonnement modéré (réglage conservé) | Règle, exceptions du niveau, hors périmètre, erreurs typiques, 6 à 8 exemples vérifiés, plan de chaque parcours décliné en variables. |
| 2. Rédaction | `gemma-4-31b-it`, mode réflexion | Les trois parcours et le test, en parallèle. Chaque rédacteur doit prouver, dans son brouillon, que chaque item exige la règle. |
| 3. Critique croisée | `gpt-oss-120b`, raisonnement élevé | Un examen complet par parcours, puis une comparaison globale dans des appels séparés. Pour chaque item : la règle est-elle mobilisée ? Peut-on réussir sans elle ? Hors périmètre ? Réponse juste ? Puis examen des variables, de la progression, des passerelles. |
| 4. Correction | `gemma-4-31b-it` | Les items mal alignés sont **remplacés un à un**, sans toucher au reste. Une fiche qui pose un problème plus large est révisée entièrement. |
| 5. Adaptation | `gemma-4-31b-it` | Versions adaptées des parcours cochés. |
| 6. Relecture finale | `gpt-oss-120b` et `ministral-3-8b` | Justesse des réponses et ambiguïtés d’un côté, orthographe de l’autre. Rien n’est modifié sans vous. |

Après la génération, chaque item porte un bouton **« Hors objectif »** : indiquez pourquoi (facultatif) et seul cet item est réécrit.

Deux modes : **Approfondie** (6 étapes, plusieurs minutes, un nombre variable d’appels distincts selon les parcours, corrections et versions adaptées, hors réparations JSON) et **Rapide** (sans critique ni correction, 1 à 3 minutes). Ces durées sont des estimations à mesurer sur votre instance.

## Où sont les données ?

Il n’y a **aucune base de données**. Chaque enseignant a sa bibliothèque dans son propre navigateur, et les créations des collègues ne se mélangent pas. Pour sauvegarder ou transmettre des fiches, utilisez « Exporter » (une fiche) ou « Sauvegarder toute la bibliothèque », puis « Importer un fichier » chez le collègue.

Attention : vider les données du navigateur efface la bibliothèque. Faites une sauvegarde de temps en temps.

Le seul code côté serveur est un **relais sans mémoire** (`src/pages/api/`). Il transmet les demandes à Albert sans rien enregistrer. Il évite d’exposer une clé dans la page et de se heurter aux restrictions des navigateurs.

## Import PDF et vérification

L’import PDF conserve le choix de la page, le cadrage de l’exercice à la souris, au clavier ou au toucher, puis l’OCR de la seule zone choisie. PDF.js est préparé automatiquement lors de `npm install`. Les polices sont servies localement.

```bash
npm test
npm run build
npm run test:e2e
```

Les tests utilisent un faux service Albert pour vérifier les routes et l’interface sans consommer de quota. Ils couvrent les durées, le niveau de réflexion, les erreurs, les reprises, l’import des anciennes séances, le remplacement ciblé et l’impression.

## Installation

```bash
npm install
cp .env.example .env.local   # puis renseignez ALBERT_API_KEY (facultatif, voir plus bas)
npm run dev                  # http://localhost:3000
```

Le bouton « Voir des fiches d’exemple » fonctionne sans clé : il permet de tester l’éditeur et l’impression.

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
| Rédaction, test, correction, adaptation | `ALBERT_MODEL_GENERATION` | `gemma-4-31b-it` |
| Analyse, critique, vérification des réponses | `ALBERT_MODEL_RAISONNEMENT` | `gpt-oss-120b` |
| Orthographe et grammaire | `ALBERT_MODEL_RELECTURE` | `ministral-3-8b-instruct-2512` |
| Photo → texte | `ALBERT_MODEL_OCR` | `lightonocr-3-4b` |

Le rédacteur et le critique doivent rester deux modèles différents : un modèle qui relit son propre travail valide souvent ses erreurs. Les quotas dépendent du compte Albert et peuvent limiter la génération ; une erreur de clé ou de quota interrompt les étapes suivantes.

Le catalogue d’Albert évolue souvent. Si un modèle est retiré, remplacez l’identifiant par celui que renvoie `GET https://albert.api.etalab.gouv.fr/v1/models`, sans rien changer d’autre.

La sortie est contrainte par un schéma JSON. Si l’instance Albert ne l’accepte pas, l’application passe au mode `json_object`, puis au texte libre, et retient ce choix. Chaque réponse est validée (zod), avec une tentative de réparation automatique.

Les réglages Albert sont conservés :
- Analyse : règle et erreurs typiques, corpus vérifié, puis un plan par parcours dans des appels indépendants. 180 s par tentative principale, 270 s au total, 6 500 tokens, effort `medium`, avec reprise bornée sur le modèle de secours en cas d’indisponibilité (clé ou quota non relancés).
- Rédaction, remplacement, adaptation et positionnement : délai de 180 s, budget total de 270 s, mode réflexion du rédacteur.
- Révision : le cadre de la fiche, puis tous les items par groupes de deux, sont vérifiés dans des appels distincts, avec les mêmes 180 s / 270 s, 10 000 tokens et le même mode réflexion. Les champs hors du périmètre d’un appel sont conservés par le serveur.
- Critique : un examen par parcours, puis une comparaison globale ; 260 s par appel, 280 s de budget total par requête et 14 000 tokens. Effort `high` obligatoire, y compris pendant une réparation JSON. Aucun passage automatique à une réflexion moindre ni à un autre modèle.
- Relecture : délai de 180 s et budget de 250 s, avec vérification de fond en effort `medium`.

Les sorties validées de l’analyse sont enregistrées dans le navigateur : après une interruption, « Générer les documents » reprend les sous-étapes manquantes. La rédaction ne démarre plus sans analyse complète. Une modification de l’objectif ou des réglages invalide cette reprise.

Les fiches apparaissent et sont sauvegardées dans le brouillon dès leur rédaction, avant la fin des contrôles. Elles restent consultables pendant les appels ; l’édition est suspendue pendant les révisions pour éviter d’écraser une modification. Après une erreur, « Analyse et démarche → Reprendre les corrections interrompues » réutilise la critique et reprend les groupes d’items manquants. Un brouillon plus récent est restauré même pour une séance déjà enregistrée dans la bibliothèque.

Le découpage limite la quantité de travail portée par une requête ; il ne rend pas Albert instantané et n’empêche pas une indisponibilité du fournisseur. Les tests simulent les interruptions et les reprises, sans mesurer la latence réelle avec une clé utilisateur.

Les fonctions restent limitées à 300 s. Seules les sous-étapes validées sont mémorisées ; les contrôles non aboutis sont affichés comme non vérifiés. Un délai dépassé, une indisponibilité ou un quota rencontré pendant la révision suspend les appels suivants pour rendre la main immédiatement après les appels déjà engagés. « Analyse et démarche → Relancer la critique et la correction » conserve les fiches et reprend les contrôles sans refaire l’analyse ni la rédaction. Les versions adaptées sont recalculées si leur fiche de base est corrigée.

Pour les étapes autres que la critique, les paramètres de réflexion refusés conservent leur mécanisme de repli. `ALBERT_REFLEXION=off` empêche la critique de s’exécuter.

Les projets enregistrés avec une version précédente (parcours Soutien, Défi, Accessible) s’ouvrent toujours : ils sont convertis en Consolider, Approfondir et Consolider adapté. Leurs anciens comptes rendus sont conservés dans les données exportées (`historiqueV4`). Renseignez alors l’objectif de séance avant de régénérer.

## Personnaliser

- **Parcours et variables didactiques** : `src/lib/pedagogie.js`. Les prompts les relisent automatiquement.
- **Prompts** : `src/lib/prompts.js`, une section par étape (analyse, rédaction, test, critique, remplacement, révision, adaptation, relecture).
- **Enchaînement des étapes** : `src/lib/demarche.js`.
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
    api/positionner.js    Étape 2 : test de positionnement
    api/critiquer.js      Étape 3 : critique croisée et alignement item par item
    api/remplacer.js      Étape 4 : remplacement ciblé d’items (et bouton « Hors objectif »)
    api/reviser.js        Étape 4 : révision complète d’une fiche
    api/adapter.js        Étape 5 : version adaptée d’un parcours
    api/relire.js         Étape 6 : relecture finale (+ Grammalecte)
    api/ocr.js            Relais Albert : photo → texte
    api/etat.js, api/acces.js
  components/
    creation/             Réglages, analyse et démarche, points à vérifier
    fiche/                Fiche A5, aperçu, éditeur, pictogrammes
    impression/           Options d’impression, guide de l’enseignant
  lib/                    Albert, schémas, prompts, stockage local, contrôles
  middleware.js           Code d’accès
```
