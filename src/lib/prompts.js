// Prompts envoyés à Albert, étape par étape. Modifier ici pour ajuster la démarche pédagogique.
import { ACTION_IDS, ACTIONS, bloomParId, etayageParId, parcoursParId } from './pedagogie';

export const VERSION_PROMPTS = 'v4.3';

const decrireReglage = (r) => {
  const b = bloomParId(r.bloom);
  return `niveau de Bloom visé ${b.id} – ${b.nom} (${b.verbes}), étayage ${etayageParId(r.etayage).nom.toLowerCase()}, ${r.nbItems} items`;
};

const bloc = (titre, contenu) => `${titre}\n"""\n${contenu}\n"""`;

const CONTEXTE = ({ source, notion, lecon, niveau }) => `${bloc('EXERCICE DE DÉPART', source)}

NOTION : ${notion || "à déduire de l'exercice de départ"}
CLASSE : ${niveau}

${bloc('LEÇON DE LA CLASSE', lecon || 'Aucune leçon fournie.')}`;

/** Analyse sous forme de texte, pour l'injecter dans les étapes suivantes. */
export function analyseEnTexte(a, parcours = null) {
  if (!a) return 'Aucune analyse préalable disponible : fais-la toi-même dans « raisonnement ».';
  const plan = parcours ? a.plans.find((p) => p.parcours === parcours) : null;
  const lignes = [
    `Objectif commun (à reprendre mot pour mot) : ${a.objectif}`,
    `Règle : ${a.regle}`,
    a.exceptions.length ? `Exceptions retenues pour ce niveau : ${a.exceptions.join(' ; ')}` : 'Exceptions : aucune à ce niveau.',
    a.prerequis.length ? `Prérequis : ${a.prerequis.join(' ; ')}` : '',
    a.erreurs_previsibles.length ? `Erreurs prévisibles des élèves : ${a.erreurs_previsibles.join(' ; ')}` : '',
    'Corpus vérifié (entrée → réponse juste [cas]) :',
    ...a.corpus.map((c) => `- ${c.entree} → ${c.sortie} [${c.cas}]${c.remarque ? ` (${c.remarque})` : ''}`),
    a.vigilance.length ? `Points de vigilance : ${a.vigilance.join(' ; ')}` : '',
  ];
  if (plan) {
    lignes.push(
      `Plan pour ce parcours : ${plan.intention}`,
      plan.types_items.length ? `Types d'items prévus : ${plan.types_items.join(' ; ')}` : '',
      `Étayage prévu : ${plan.etayage}`
    );
  }
  return lignes.filter(Boolean).join('\n');
}

/** Fiche sous forme de texte, numérotée comme sur la feuille. */
export function ficheEnTexte(fiche) {
  const l = [`Titre : ${fiche.titre}`, `Objectif : ${fiche.objectif}`, `Rappel : ${fiche.rappel || '(aucun)'}`];
  l.push(fiche.exemple ? `Exemple résolu : ${fiche.exemple.enonce} → ${fiche.exemple.reponse}` : 'Exemple résolu : (aucun)');
  l.push('Consigne :', ...fiche.consigne.map((e, n) => `  étape ${n + 1} [${ACTIONS[e.action] ?? e.action}] ${e.texte}`));
  l.push(
    'Items :',
    ...fiche.items.map(
      (it, n) =>
        `  item ${n + 1} (Bloom déclaré ${it.bloom}) énoncé : ${it.enonce} | réponse attendue : ${it.reponse} | coup de pouce : ${it.coup_de_pouce || '(aucun)'}`
    )
  );
  l.push(fiche.production ? `Production écrite : ${fiche.production.consigne} (${fiche.production.lignes} lignes)` : 'Production écrite : (aucune)');
  l.push(`Critères de réussite : ${fiche.criteres.join(' ; ')}`);
  return l.join('\n');
}

const REGLES_LANGUE = (niveau) => `- Langue irréprochable : orthographe, accords, ponctuation et typographie française (« : » précédé d'une espace, guillemets « »).
- Terminologie des programmes de l'école : nom, déterminant, adjectif, verbe, pronom, groupe nominal, sujet, complément du verbe, complément de phrase, radical, terminaison, infinitif. Pas de « complément circonstanciel ».
- Phrases et exemples adaptés à des élèves de ${niveau} : vocabulaire courant, situations familières, aucun stéréotype.`;

// ---------------------------------------------------------------------------
// Étape 1 : analyse didactique
// ---------------------------------------------------------------------------

export function systemeAnalyse(niveau) {
  return `Tu es didacticien du français, spécialiste de l'étude de la langue à l'école élémentaire, et conseiller pédagogique. Avant que des fiches différenciées soient rédigées, tu analyses l'exercice de départ pour une classe de ${niveau}. Ton analyse servira de référence aux rédacteurs : elle doit être exacte, précise et vérifiée. Tu réponds uniquement avec l'objet JSON demandé.`;
}

export function utilisateurAnalyse(donnees) {
  const plans = donnees.parcours
    .map((r) => `- ${parcoursParId(r.type).nom} (« ${r.type} ») : ${decrireReglage(r)}. ${parcoursParId(r.type).description}`)
    .join('\n');
  return `${CONTEXTE(donnees)}

PARCOURS DEMANDÉS
${plans}

TA MISSION
1. Identifie la notion, les difficultés et les exceptions adaptées à la classe de ${donnees.niveau}. Vérifie chaque réponse du corpus. Ne développe pas de brouillon dans la réponse : « raisonnement » reste une chaîne vide ; donne directement l’analyse structurée.
2. « objectif » : un seul objectif, commun à tous les parcours, observable, qui commence par « Je suis capable de ».
3. « regle » : la règle exacte, formulée pour des élèves de ${donnees.niveau}. Si une leçon de la classe est fournie, reprends ses formulations.
4. « exceptions », « prerequis », « erreurs_previsibles », « vigilance » : listes courtes et concrètes.
5. « corpus » : 6 à 8 exemples courts dont la réponse est certaine, qui couvrent les cas réguliers, les exceptions retenues et quelques pièges. « entree » est ce que l'élève reçoit, « sortie » la réponse juste. N'y mets que des formes dont tu es absolument sûr : en cas de doute, écarte l'exemple.
6. « plans » : pour chaque parcours demandé, ce qui le distingue des autres (intention), les types d'items et l'étayage concret. Le parcours Défi doit exiger davantage que le Soutien ; le Soutien doit tout de même amener l'élève à appliquer la règle.

${REGLES_LANGUE(donnees.niveau)}`;
}

// ---------------------------------------------------------------------------
// Étape 2 : rédaction d'un parcours
// ---------------------------------------------------------------------------

export function systemeGeneration(niveau) {
  return `Tu es conseiller pédagogique en école élémentaire et spécialiste de l'étude de la langue. Tu rédiges une fiche d'exercices différenciée pour une classe de ${niveau}, imprimée au format A5 (une seule page). Tu t'appuies sur l'analyse didactique fournie, qui a été vérifiée.

Règles impératives :
${REGLES_LANGUE(niveau)}
- Chaque réponse attendue est juste et vérifiable. Si un item admet plusieurs réponses, donne-les toutes dans « reponse », séparées par « / ».
- L'énoncé d'un item ne contient jamais sa réponse. Les zones à compléter s'écrivent « …… ».
- La fiche tient sur une page A5 (environ 18 lignes de texte en tout) : consignes courtes. Les items sans zone « …… » reçoivent des lignes d'écriture : avec une production écrite, limite-toi à 4 items.
- Tutoie l'élève, consignes à l'impératif.
- Réponds uniquement avec l'objet JSON demandé, sans texte autour.`;
}

const CONSIGNES_PARCOURS = {
  soutien: `Parcours de soutien, pour les élèves qui ont besoin d'appui. Garde-fou : au moins deux items demandent d'appliquer la règle (Bloom 3 ou plus). Une exception n'apparaît dans les items que si elle figure dans « rappel ». « production » vaut null.`,
  defi: `Parcours de défi, pour les élèves qui maîtrisent la règle de base. Intègre des exceptions ou des cas limites et demande de justifier au moins une réponse (la justification attendue figure dans « reponse »). « production » : obligatoire si le niveau visé est 6 (Créer), sinon facultative ; 2 à 4 lignes, avec une contrainte d'écriture précise.`,
  accessible: `Parcours accessible (ULIS, besoins éducatifs particuliers), rédigé en FALC : phrases de 10 mots au plus, vocabulaire très courant, aucune négation, aucun pronom ambigu ; consigne en 2 ou 3 étapes, un seul verbe d'action par étape ; items très courts, un seul geste par item, au moins la moitié en application (Bloom 3) ; exemple résolu obligatoire ; coup de pouce très court pour chaque item ; « objectif » reformule l'objectif commun en commençant par « Je sais » ; « production » vaut null.`,
};

export function utilisateurGeneration(donnees) {
  const { parcours: r, analyse } = donnees;
  const p = parcoursParId(r.type);
  const b = bloomParId(r.bloom);
  const e = etayageParId(r.etayage);
  return `${CONTEXTE(donnees)}

${bloc('ANALYSE DIDACTIQUE', analyseEnTexte(analyse, r.type))}

PARCOURS À RÉDIGER : ${p.nom.toUpperCase()}
${CONSIGNES_PARCOURS[r.type]}
Niveau de Bloom visé : ${b.id} – ${b.nom} (${b.verbes}). ${b.consigne}
Au moins la moitié des items vise ce niveau ; les premiers peuvent viser un niveau inférieur pour entrer dans la tâche.
${e.consigne}
Nombre d'items : ${r.nbItems}.

DÉMARCHE
1. Dans « raisonnement », écris d'abord ton plan : pour chaque item, ce que l'élève fait réellement, la forme visée, la réponse et pourquoi elle est juste, son niveau de Bloom réel. Puise en priorité dans le corpus vérifié ; pour tout nouvel exemple, vérifie la réponse. Contrôle ensuite que la fiche tient sur une page A5.
2. Rédige la fiche. Reprends l'objectif commun mot pour mot${r.type === 'accessible' ? ' (reformulé en FALC, en commençant par « Je sais »)' : ''}.

FORMAT DE RÉPONSE (objet JSON) :
{
  "raisonnement": "ton plan et tes vérifications",
  "titre": "nom de la notion, 6 mots maximum, sans les mots soutien, défi ou accessible",
  "objectif": "…",
  "rappel": "la règle à retenir en 1 à 3 phrases avec un exemple, ou chaîne vide",
  "exemple": { "enonce": "un item résolu de la même forme que les items", "reponse": "sa réponse" } ou null,
  "consigne": [ { "action": "un verbe parmi : ${ACTION_IDS.join(', ')}", "texte": "une étape" } ],
  "items": [ { "enonce": "énoncé avec « …… »", "reponse": "réponse attendue", "coup_de_pouce": "indice court ou chaîne vide", "bloom": 3 } ],
  "production": { "consigne": "consigne d'écriture avec sa contrainte", "lignes": 3 } ou null,
  "criteres": [ "1 à 3 critères de réussite : « J'ai … »" ]
}`;
}

// ---------------------------------------------------------------------------
// Étape 3 : critique croisée (un autre modèle que le rédacteur)
// ---------------------------------------------------------------------------

export function systemeCritique(niveau) {
  return `Tu es inspecteur de l'Éducation nationale, spécialiste de l'étude de la langue et de la différenciation. Tu n'as pas rédigé ces fiches pour une classe de ${niveau}. Ton rôle est de trouver ce qui ne va pas avant qu'elles n'arrivent devant les élèves. Tu es exigeant et précis, sans inventer de problème. Tu réponds uniquement avec l'objet JSON demandé.`;
}

export function utilisateurCritique({ fiches, reglages, analyse, portee, ...contexte }) {
  const textes = reglages
    .filter((r) => fiches[r.type])
    .map((r) => `=== PARCOURS ${parcoursParId(r.type).nom.toUpperCase()} (« ${r.type} ») : ${decrireReglage(r)} ===\n${ficheEnTexte(fiches[r.type])}`)
    .join('\n\n');
  return `${CONTEXTE(contexte)}

${bloc('ANALYSE DIDACTIQUE DE RÉFÉRENCE', analyseEnTexte(analyse))}

FICHES À EXAMINER
${textes}

${portee === 'parcours' ? 'PÉRIMÈTRE : examine intégralement ce seul parcours, chaque item et chaque critère ci-dessous. La comparaison entre parcours fera l’objet d’un appel distinct. Dans « progression », indique seulement que cette comparaison reste à effectuer.' : ''}

GRILLE D'EXAMEN
1. Justesse : refais toi-même chaque item et compare avec la réponse attendue. « reponse_juste » vaut false si la réponse est fausse, incomplète, ou si une autre réponse est possible sans être mentionnée.
2. Objectif : chaque fiche sert l'objectif commun, sans dériver vers une autre notion.
3. Bloom : pour chaque item, « bloom_reel » est le niveau de ce que l'élève fait vraiment, pas celui du verbe de la consigne. Signale si moins de la moitié des items atteint le niveau visé, ou si le Soutien n'a aucun item d'application.
4. Étayage : exemple résolu, rappel et coups de pouce conformes au réglage.
5. FALC (parcours accessible seulement) : phrases courtes, un geste par étape, vocabulaire simple.
6. Progression : le Défi exige davantage que le Soutien ; les fiches ne se recopient pas.
7. Consigne : chaque étape correspond à ce que demandent les items ; un élève peut faire la fiche seul.
8. Langue : orthographe, grammaire, terminologie.
9. Longueur : la fiche tient sur une page A5.

GRAVITÉ
- bloquant : l'élève apprendrait quelque chose de faux ou ne pourrait pas faire l'exercice (réponse fausse, règle erronée, consigne incompréhensible) ;
- important : la fiche n'atteint pas son intention (niveau de Bloom, étayage, FALC, progression, longueur) ;
- mineur : amélioration souhaitable.
« verdict » vaut « a_reviser » dès qu'il y a un problème bloquant ou important.
« localisation » : « item 3 », « consigne étape 2 », « rappel »… « correction » : ce qu'il faut changer, avec le texte de remplacement quand c'est possible.
Commence par « raisonnement » : ton examen détaillé, item par item.`;
}

/** Comparaison globale, distincte des examens complets de chaque parcours. */
export function utilisateurComparaison({ fiches, reglages, analyse, ...contexte }) {
  return `${CONTEXTE(contexte)}

${bloc('ANALYSE DIDACTIQUE DE RÉFÉRENCE', analyseEnTexte(analyse))}

PARCOURS À COMPARER
${reglages.map((r) => `=== PARCOURS ${parcoursParId(r.type).nom.toUpperCase()} (« ${r.type} ») : ${decrireReglage(r)} ===\n${ficheEnTexte(fiches[r.type])}`).join('\n\n')}

Chaque parcours fait déjà l’objet d’un examen détaillé distinct. Ta mission est maintenant la comparaison globale : objectif réellement commun, différence des tâches cognitives, exigence du Défi par rapport au Soutien, étayage, cohérence du parcours Accessible, variété des exercices. Appuie-toi sur les tâches réellement demandées et sur l’analyse, sans assimiler le niveau de Bloom au seul verbe de consigne.
Examine tous les parcours ensemble avec le même niveau d’exigence. Dans « raisonnement », justifie ta comparaison. Dans « synthese » et « progression », donne ta conclusion commune.
Dans « parcours », fournis exactement une entrée par parcours présent. Les tableaux « items » restent vides car les items sont examinés séparément. Rattache chaque problème global au parcours à corriger, avec gravité, catégorie, localisation, constat et correction concrète. Un problème important ou bloquant impose le verdict « a_reviser ».`;
}

// ---------------------------------------------------------------------------
// Étape 4 : révision d'un parcours d'après la critique
// ---------------------------------------------------------------------------

export function utilisateurRevision({ fiche, problemes, parcours: r, analyse, ...contexte }) {
  const liste = problemes
    .map((p, n) => `${n + 1}. [${p.gravite}, ${p.categorie}] ${p.localisation ? `${p.localisation} : ` : ''}${p.constat}${p.correction ? ` Correction proposée : ${p.correction}` : ''}`)
    .join('\n');
  return `${CONTEXTE(contexte)}

${bloc('ANALYSE DIDACTIQUE', analyseEnTexte(analyse, r.type))}

FICHE ACTUELLE, PARCOURS ${parcoursParId(r.type).nom.toUpperCase()} (${decrireReglage(r)})
${ficheEnTexte(fiche)}

PROBLÈMES RELEVÉS PAR UN RELECTEUR
${liste}

TA MISSION
Corrige tous les problèmes bloquants et importants, et les mineurs s'ils se corrigent simplement. Ne modifie pas ce qui est correct. Garde l'objectif commun.
Dans « raisonnement », traite chaque problème : ce que tu changes et pourquoi. Si un problème te paraît infondé, explique-le et garde la version actuelle. Vérifie ensuite chaque réponse attendue de la fiche corrigée.
Renvoie la fiche complète, au même format que la fiche d'origine (objet JSON avec raisonnement, titre, objectif, rappel, exemple, consigne, items, production, criteres).`;
}

// ---------------------------------------------------------------------------
// Étape 5 : relecture finale (signalements localisés pour l'enseignant)
// ---------------------------------------------------------------------------

const listeChamps = (champs) => champs.map((c) => `[${c.id}] (${c.parcours}, ${c.nature}) ${c.texte}`).join('\n');

const FORMAT_SIGNALEMENTS = `Pour chaque problème : « id » du champ, « type », « extrait » (copie exacte de quelques mots du passage fautif), « suggestion » (le passage corrigé qui remplace l'extrait, ou chaîne vide), « explication » (une phrase).
Si tout est correct, renvoie {"signalements": []}.`;

export function systemeRelecture(niveau) {
  return `Tu relis des fiches d'exercices de français pour des élèves de ${niveau}. Tu signales uniquement les problèmes réels et tu ne cites pas les champs corrects. Tu ne réécris pas les fiches. Tu réponds uniquement avec l'objet JSON demandé.`;
}

/** Orthographe et grammaire : confié au petit modèle. */
export function utilisateurOrthographe({ notion, niveau, champs }) {
  return `Notion travaillée : ${notion || 'non précisée'}. Classe : ${niveau}.

Signale seulement :
- orthographe : faute d'orthographe ou d'accord ;
- grammaire : phrase incorrecte ou ponctuation fautive ;
- niveau : mot trop difficile pour la classe.
Attention : les énoncés (« enonce ») d'un exercice de correction contiennent des erreurs volontaires ; ne les signale pas. Les zones « …… » sont normales.

${FORMAT_SIGNALEMENTS}

CHAMPS
${listeChamps(champs)}`;
}

/** Justesse et clarté : confié au modèle qui raisonne. */
export function utilisateurVerification({ notion, niveau, champs }) {
  return `Notion travaillée : ${notion || 'non précisée'}. Classe : ${niveau}.

Vérifie le fond, pas l'orthographe. Pour chaque item, le champ « reponse » suit son « enonce » : refais l'exercice toi-même. Signale :
- reponse : réponse attendue fausse ou incomplète, ou autre réponse possible non indiquée ;
- ambiguite : énoncé ou consigne qui peut se comprendre de deux façons ;
- consigne : consigne qui ne correspond pas aux items, ou qu'un élève ne peut pas suivre seul.

${FORMAT_SIGNALEMENTS}

CHAMPS
${listeChamps(champs)}`;
}
