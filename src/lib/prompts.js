// Prompts envoyés à Albert, étape par étape.
// Modifier ici pour ajuster la démarche pédagogique et didactique.
import { ACTION_IDS, ACTIONS, PARCOURS, TACHE_IDS, TACHES, parcoursParId } from './pedagogie';

export const VERSION_PROMPTS = 'v5.1-reprise';

const bloc = (titre, contenu) => `${titre}\n"""\n${contenu}\n"""`;

/** Les variables didactiques d'un parcours, en texte. */
export function decrireParcours(r) {
  const p = parcoursParId(r.type);
  const v = p.variables;
  return `${p.nom} (« ${p.id} ») — ${p.pourQui}
  contexte : ${v.contexte} ; exceptions : ${v.exceptions} ; tâche : ${v.tache} ; étayage : ${v.etayage} ; justification : ${v.justification} ; ${r.nbItems} items.`;
}

const TABLEAU_PARCOURS = PARCOURS.map((p) => decrireParcours({ type: p.id, nbItems: p.defaut.nbItems }).replace(/ ; \d+ items\.$/, '.')).join('\n');

const CONTEXTE = (d) => `${bloc('OBJECTIF DE SÉANCE, FIXÉ PAR L’ENSEIGNANT (à ne jamais modifier, élargir ni réduire)', d.objectif)}
${d.competence ? `COMPÉTENCE DU PROGRAMME : ${d.competence}\n` : ''}${bloc('HORS PÉRIMÈTRE AUJOURD’HUI (à ne jamais faire travailler)', d.perimetre || 'Rien de précisé : reste strictement sur l’objectif.')}

${bloc('EXERCICE DE DÉPART', d.source)}

NOTION : ${d.notion || "à déduire de l'objectif"}
CLASSE : ${d.niveau}

${bloc('LEÇON DE LA CLASSE', d.lecon || 'Aucune leçon fournie.')}`;

const PRINCIPES = `PRINCIPES DIDACTIQUES (impératifs)
1. L'objectif de séance est celui de l'enseignant. Tous les documents le servent, et seulement lui.
2. Chaque item exige d'appliquer la règle de l'objectif. Un item que l'on peut réussir sans elle (recopie, devinette, sens commun, autre notion) est interdit.
3. Rien de ce qui est hors périmètre n'apparaît, même en exemple.
4. Différencier, c'est faire varier les variables didactiques d'une même tâche (contexte, fréquence des mots, exceptions, étayage, justification), pas changer d'activité.`;

const REGLES_LANGUE = (niveau) => `RÈGLES DE LANGUE
- Langue irréprochable : orthographe, accords, ponctuation, typographie française (« : » précédé d'une espace, guillemets « »).
- Terminologie des programmes : nom, déterminant, adjectif, verbe, pronom, groupe nominal, sujet, complément du verbe, complément de phrase, radical, terminaison, infinitif.
- Phrases adaptées à des élèves de ${niveau} : vocabulaire courant, situations familières, aucun stéréotype.`;

/** Analyse sous forme de texte, pour l'injecter dans les étapes suivantes. */
export function analyseEnTexte(a, parcours = null) {
  if (!a) return 'Aucune analyse préalable : fais-la toi-même dans « raisonnement ».';
  const plan = parcours ? a.plans.find((p) => p.parcours === parcours) : null;
  return [
    `Objectif formulé pour l'élève : ${a.objectif_eleve}`,
    `Règle : ${a.regle}`,
    a.exceptions.length ? `Exceptions du niveau : ${a.exceptions.join(' ; ')}` : 'Exceptions : aucune à ce niveau.',
    a.hors_perimetre.length ? `Hors périmètre : ${a.hors_perimetre.join(' ; ')}` : '',
    a.erreurs.length ? `Erreurs typiques : ${a.erreurs.map((e) => `${e.erreur}${e.exemple ? ` (${e.exemple})` : ''}`).join(' ; ')}` : '',
    'Corpus vérifié (entrée → réponse juste [cas, fréquence]) :',
    ...a.corpus.map((c) => `- ${c.entree} → ${c.sortie} [${c.cas}, ${c.frequence}]${c.remarque ? ` (${c.remarque})` : ''}`),
    a.vigilance.length ? `Points de vigilance : ${a.vigilance.join(' ; ')}` : '',
    plan
      ? `Plan retenu pour ce parcours : ${plan.intention}\n  contexte : ${plan.contexte} ; exceptions : ${plan.exceptions} ; tâche : ${plan.tache} ; étayage : ${plan.etayage}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Fiche sous forme de texte, numérotée comme sur la feuille. */
export function ficheEnTexte(f) {
  const l = [`Titre : ${f.titre}`, `Objectif : ${f.objectif || ''}`, `Rappel : ${f.rappel || '(aucun)'}`];
  l.push(f.exemple ? `Exemple résolu : ${f.exemple.enonce} → ${f.exemple.reponse}` : 'Exemple résolu : (aucun)');
  l.push('Consigne :', ...f.consigne.map((e, n) => `  étape ${n + 1} [${ACTIONS[e.action] ?? e.action}] ${e.texte}`));
  l.push(
    'Items :',
    ...f.items.map(
      (it, n) =>
        `  item ${n + 1} [${TACHES[it.tache] ?? it.tache ?? '?'}] énoncé : ${it.enonce} | réponse attendue : ${it.reponse} | coup de pouce : ${it.coup_de_pouce || '(aucun)'}`
    )
  );
  l.push(f.production ? `Production écrite : ${f.production.consigne} (${f.production.lignes} lignes)` : 'Production écrite : (aucune)');
  l.push(f.plus_loin ? `Je vais plus loin : ${f.plus_loin.enonce} → ${f.plus_loin.reponse}` : 'Je vais plus loin : (aucun)');
  l.push(
    f.reprise
      ? `Je reprends : ${f.reprise.conseil}${f.reprise.exemple_enonce ? ` Exemple : ${f.reprise.exemple_enonce} → ${f.reprise.exemple_reponse}` : ''}`
      : 'Je reprends : (aucun)'
  );
  l.push(`Critères de réussite : ${(f.criteres ?? []).join(' ; ')}`);
  return l.join('\n');
}

// ---------------------------------------------------------------------------
// Étape 1 : analyse didactique
// ---------------------------------------------------------------------------

export function systemeAnalyse(niveau) {
  return `Tu es didacticien du français, spécialiste de l'étude de la langue à l'école élémentaire. Avant que des fiches différenciées soient rédigées pour une classe de ${niveau}, tu analyses l'objectif de séance et l'exercice de départ. Ton analyse sert de référence à tous les rédacteurs : elle doit être exacte et vérifiée. Tu réponds uniquement avec l'objet JSON demandé.`;
}

export function utilisateurAnalyse(d) {
  return `${CONTEXTE(d)}

${PRINCIPES}

LES TROIS PARCOURS ET LEURS VARIABLES DIDACTIQUES
${TABLEAU_PARCOURS}
Parcours demandés : ${d.parcours.map((r) => `${parcoursParId(r.type).nom} (${r.nbItems} items)`).join(', ')}.

TA MISSION
1. « raisonnement » : vérifications synthétiques, sans développer de long brouillon. Que doit exactement savoir faire l'élève à la fin de la séance ? Quelle règle le permet ? Qu'est-ce qui fait difficulté à ce niveau ? Quelles notions voisines faut-il tenir à l'écart ? Vérifie une à une les réponses de ton corpus.
2. « objectif_eleve » : l'objectif de l'enseignant reformulé pour l'élève, en commençant par « Je suis capable de ». Fidèle : rien d'ajouté, rien d'enlevé.
3. « regle » : la règle exacte, pour des élèves de ${d.niveau}. Si une leçon est fournie, reprends ses formulations.
4. « exceptions » : seulement celles qui sont au programme de ce niveau et dans le périmètre. « hors_perimetre » : ce que les rédacteurs ne doivent pas faire travailler (ce que l'enseignant a exclu, et les notions voisines qui feraient dériver).
5. « erreurs » : 3 à 6 erreurs typiques d'élèves sur cet objectif. Pour chacune : un exemple d'erreur réelle, ce qu'elle révèle de la compréhension de l'élève, une remédiation concrète, et le parcours qui convient à l'élève qui la commet.
6. « corpus » : 6 à 8 exemples dont la réponse est certaine, tous dans le périmètre : des mots fréquents et des mots plus rares, des cas réguliers, les exceptions retenues, quelques pièges. « entree » est ce que l'élève reçoit, « sortie » la réponse juste. En cas de doute, écarte l'exemple.
7. « plans » : pour chaque parcours demandé, décline ses variables didactiques pour cette notion précise (contexte, exceptions, tâche, étayage) et résume son intention. La tâche reste celle de l'exercice de départ, rendue plus accessible (Consolider) ou plus exigeante (Approfondir).

${REGLES_LANGUE(d.niveau)}`;
}

/** Répartit l'analyse sans supprimer de critère didactique ni de vérification. */
export function utilisateurAnalysePartielle(d) {
  const mission = d.portee === 'fond'
    ? `Établis seulement le fond didactique :
- objectif_eleve : reformule fidèlement l'objectif pour l'élève, sans l'élargir ;
- regle : règle exacte pour ce niveau, formulations de la leçon conservées ;
- exceptions et prerequis : seulement ceux du niveau et du périmètre ;
- hors_perimetre : exclusions de l'enseignant et notions voisines qui feraient dériver ;
- erreurs : 3 à 6 erreurs typiques, chacune avec exemple, ce qu'elle révèle, remédiation concrète et parcours pertinent ;
- vigilance : points à surveiller.
Le corpus et les plans seront traités séparément ; ne les produis pas ici.`
    : d.portee === 'corpus'
      ? `Établis seulement le corpus : 6 à 8 exemples dont les réponses sont refaites et vérifiées. Varie cas réguliers, exceptions autorisées et pièges pertinents, mots fréquents et plus rares. Pour chaque entrée, donne sortie, cas, frequence et remarque utile. En cas de doute, écarte l'exemple. Appuie-toi strictement sur la règle déjà établie. Ne réécris ni règle ni plans.`
      : `Établis seulement le plan du parcours demandé (${d.parcours.map((r) => decrireParcours(r)).join(' ; ')}), une seule entrée dans plans. Décline contexte, exceptions, tâche, étayage et intention à partir de la règle et du corpus validés. Garde le même objectif et le même périmètre, et la tâche de départ rendue plus accessible ou plus exigeante.`;
  return `${CONTEXTE(d)}

${PRINCIPES}

PARCOURS ET VARIABLES DIDACTIQUES DE RÉFÉRENCE
${TABLEAU_PARCOURS}

${d.analyse ? bloc('RÉFÉRENCE VALIDÉE À CONSERVER', analyseEnTexte(d.analyse)) : ''}

MISSION DE CET APPEL
${mission}
Réfléchis soigneusement ; retourne uniquement les champs du schéma demandé, avec des vérifications écrites synthétiques dans raisonnement.

${REGLES_LANGUE(d.niveau)}`;
}

// ---------------------------------------------------------------------------
// Étape 2 : rédaction d'un parcours
// ---------------------------------------------------------------------------

export function systemeGeneration(niveau) {
  return `Tu es conseiller pédagogique en école élémentaire, spécialiste de l'étude de la langue. Tu rédiges une fiche d'exercices pour une classe de ${niveau}, imprimée au format A5 (une seule page), à partir d'une analyse didactique vérifiée.

${PRINCIPES}

${REGLES_LANGUE(niveau)}

CONTRAINTES DE FICHE
- Chaque réponse attendue est juste et vérifiable. Si plusieurs réponses sont possibles, donne-les toutes, séparées par « / ».
- L'énoncé d'un item ne contient jamais sa réponse. Les zones à compléter s'écrivent « …… ».
- La fiche tient sur une page A5 (environ 18 lignes de texte en tout, encadrés compris). Les items sans « …… » reçoivent une ligne d'écriture. Avec une production écrite, 4 items au plus. Les passerelles et le rappel tiennent chacun en deux phrases courtes.
- Tutoie l'élève, consignes à l'impératif.
- Réponds uniquement avec l'objet JSON demandé.`;
}

const CONSIGNES_PARCOURS = {
  consolider: `- Entrée par des items de reconnaissance ou de choix, puis au moins deux items où l'élève transforme ou complète lui-même.
- Mots isolés et très fréquents ; aucune exception, aucun piège.
- Exemple résolu obligatoire, rappel complet, coup de pouce pour chaque item.
- « production » vaut null.`,
  entrainer: `- Garde la tâche de l'exercice de départ, sur des groupes nominaux ou des phrases courtes.
- Seulement les exceptions de la leçon (ou celles de l'analyse si aucune leçon n'est fournie).
- Rappel bref, exemple résolu facultatif, coups de pouce seulement sur les items difficiles.
- Un ou deux items demandent de justifier (la justification attendue figure dans « reponse »).
- « production » vaut null.`,
  approfondir: `- Même règle, dans des phrases et un court texte, avec des mots moins fréquents, toutes les exceptions du niveau et des cas limites.
- Items de correction et de justification (la justification attendue figure dans « reponse »).
- Aucun exemple, aucun coup de pouce, rappel vide.
- « production » : 2 ou 3 lignes de réinvestissement, avec une contrainte qui oblige à appliquer la règle de l'objectif.`,
};

const CONSIGNES_PASSERELLES = {
  consolider: `- « plus_loin » : un item du niveau S'entraîner (même règle, dans un groupe nominal ou une phrase), pour l'élève qui a tout réussi.
- « reprise » vaut null (la fiche offre déjà tout l'étayage).`,
  entrainer: `- « plus_loin » : un item du niveau Approfondir (une exception ou une correction justifiée), pour l'élève qui a tout réussi.
- « reprise » : pour l'élève qui bloque, un conseil court qui renvoie à la règle, et un exemple résolu très simple (mot isolé fréquent).`,
  approfondir: `- « plus_loin » : un cas limite plus exigeant, toujours sur la règle de l'objectif.
- « reprise » : pour l'élève qui bloque, un conseil court et un exemple résolu dans une phrase simple.`,
};

export function utilisateurGeneration(d) {
  const r = d.parcours;
  return `${CONTEXTE(d)}

${bloc('ANALYSE DIDACTIQUE', analyseEnTexte(d.analyse, r.type))}
${d.reference ? `\n${bloc('FICHE DE RÉFÉRENCE VALIDÉE PAR L’ENSEIGNANT (imite sa structure, sa longueur et son niveau d’exigence ; ne recopie pas ses items)', d.reference)}\n` : ''}
PARCOURS À RÉDIGER
${decrireParcours(r)}
${CONSIGNES_PARCOURS[r.type]}
${d.passerelles ? `PASSERELLES\n${CONSIGNES_PASSERELLES[r.type]}` : '« plus_loin » et « reprise » valent null.'}

DÉMARCHE
1. Dans « raisonnement », écris d'abord ton plan : pour chaque item, ce que l'élève fait, la forme visée, la réponse et pourquoi elle est juste, et la preuve qu'on ne peut pas réussir l'item sans appliquer la règle de l'objectif. Puise d'abord dans le corpus vérifié. Vérifie ensuite que la fiche tient sur une page A5.
2. Rédige la fiche. « objectif » reprend mot pour mot l'objectif formulé pour l'élève. « tache » indique ce que l'élève fait dans chaque item : ${TACHE_IDS.join(', ')}.

FORMAT DE RÉPONSE (objet JSON) :
{
  "raisonnement": "ton plan et tes vérifications",
  "titre": "nom de la notion, 6 mots maximum, sans nom de parcours",
  "objectif": "…",
  "rappel": "la règle en 1 à 3 phrases avec un exemple, ou chaîne vide",
  "exemple": { "enonce": "…", "reponse": "…" } ou null,
  "consigne": [ { "action": "un verbe parmi : ${ACTION_IDS.join(', ')}", "texte": "une étape" } ],
  "items": [ { "enonce": "…", "reponse": "…", "coup_de_pouce": "… ou chaîne vide", "tache": "transformer" } ],
  "production": { "consigne": "…", "lignes": 3 } ou null,
  "plus_loin": { "enonce": "…", "reponse": "…" } ou null,
  "reprise": { "conseil": "…", "exemple_enonce": "…", "exemple_reponse": "…" } ou null,
  "criteres": [ "1 à 3 critères de réussite : « J'ai … »" ]
}`;
}

// ---------------------------------------------------------------------------
// Étape 2 bis : test de positionnement
// ---------------------------------------------------------------------------

export function utilisateurPositionnement(d) {
  return `${CONTEXTE(d)}

${bloc('ANALYSE DIDACTIQUE', analyseEnTexte(d.analyse))}

${PRINCIPES}

LES PARCOURS ENTRE LESQUELS RÉPARTIR LES ÉLÈVES
${d.parcours.map((r) => decrireParcours(r)).join('\n')}

TA MISSION : un test de positionnement court, passé en début de séance, sans aide.
- 4 ou 5 items très courts, tous sur la règle de l'objectif, du plus simple au plus exigeant.
- Chaque item discrimine un niveau : « parcours » indique le parcours auquel l'item correspond (consolider : cas fréquent et régulier en mot isolé ; entrainer : même règle dans une phrase ; approfondir : exception ou justification).
- « erreur_revelatrice » : l'erreur que l'on observera chez un élève qui a besoin de ce parcours, et ce qu'elle indique.
- « regle_decision » : une règle simple et explicite pour l'enseignant, par exemple « Items 1 et 2 non réussis : Consolider. Items 1 et 2 réussis, 3 ou 4 non réussi : S'entraîner. Tout réussi : Approfondir. »
- « titre » commence par « Avant de commencer : ». Consigne en 1 ou 2 étapes.
Dans « raisonnement », vérifie chaque réponse et justifie le pouvoir discriminant de chaque item.

${REGLES_LANGUE(d.niveau)}

Réponds uniquement avec l'objet JSON demandé (raisonnement, titre, consigne, items, regle_decision).`;
}

// ---------------------------------------------------------------------------
// Étape 3 : critique croisée (un autre modèle que le rédacteur)
// ---------------------------------------------------------------------------

export function systemeCritique(niveau) {
  return `Tu es inspecteur de l'Éducation nationale, spécialiste de l'étude de la langue et de la différenciation. Tu n'as pas rédigé ces fiches pour une classe de ${niveau}. Tu dois trouver ce qui ne va pas avant qu'elles n'arrivent devant les élèves. Tu es exigeant et précis, sans inventer de problème. Tu réponds uniquement avec l'objet JSON demandé.`;
}

export function utilisateurCritique(d) {
  const textes = d.reglages
    .filter((r) => d.fiches[r.type])
    .map((r) => `=== ${decrireParcours(r)}\n${ficheEnTexte(d.fiches[r.type])}`)
    .join('\n\n');
  return `${CONTEXTE(d)}

${bloc('ANALYSE DIDACTIQUE DE RÉFÉRENCE', analyseEnTexte(d.analyse))}

FICHES À EXAMINER
${textes}

${d.portee === 'parcours' ? 'PÉRIMÈTRE : examen intégral de ce seul parcours, de chaque item et de chaque critère. La comparaison entre parcours se fera séparément ; indique qu’elle reste à effectuer dans progression.' : ''}

1. CONTRÔLE D'ALIGNEMENT, ITEM PAR ITEM (« items »)
Pour chaque item de chaque fiche, refais-le toi-même, puis réponds :
- « mobilise_regle » : pour le réussir, l'élève doit-il appliquer la règle de l'objectif de séance ?
- « reussite_sans_regle » : peut-on le réussir sans cette règle (recopie, devinette, sens commun, autre notion) ?
- « hors_perimetre » : fait-il travailler quelque chose d'exclu ?
- « reponse_juste » : la réponse attendue est-elle juste et complète ?
- « tache_reelle » : ce que l'élève fait vraiment (${TACHE_IDS.join(', ')}).

2. EXAMEN DES FICHES (« problemes »)
- variables : le parcours respecte-t-il ses variables didactiques (contexte, exceptions, tâche, étayage, justification) ? Par exemple : une exception dans Consolider, une tâche différente de l'exercice de départ dans S'entraîner, aucune justification dans Approfondir.
- progression : les trois fiches visent le même objectif, avec une exigence croissante, sans se recopier.
- passerelle : « Je vais plus loin » correspond bien au parcours suivant ; « Je reprends » aide vraiment l'élève qui bloque.
- consigne : chaque étape correspond aux items ; un élève peut faire la fiche seul.
- langue et longueur (une page A5).
Les items mal alignés relevés au point 1 sont déjà traités : ne les répète pas dans « problemes ».

GRAVITÉ
- bloquant : l'élève apprendrait quelque chose de faux ou ne pourrait pas faire l'exercice ;
- important : la fiche n'atteint pas son intention (variables, progression, passerelle, longueur) ;
- mineur : amélioration souhaitable.
« localisation » : « item 3 », « consigne étape 2 », « rappel », « je vais plus loin »… « correction » : ce qu'il faut changer, avec le texte de remplacement si possible.
Commence par « raisonnement » : ton examen détaillé.`;
}

/** Comparaison globale, distincte des examens complets de chaque parcours. */
export function utilisateurComparaison(d) {
  return `${CONTEXTE(d)}

${bloc('ANALYSE DIDACTIQUE DE RÉFÉRENCE', analyseEnTexte(d.analyse))}

PARCOURS À COMPARER
${d.reglages.filter((r) => d.fiches[r.type]).map((r) => `=== ${decrireParcours(r)}\n${ficheEnTexte(d.fiches[r.type])}`).join('\n\n')}

Chaque parcours fait l’objet d’un examen détaillé distinct. Compare maintenant tous les parcours ensemble : objectif de séance respecté mot pour mot, périmètre, progression des variables didactiques (contexte, exceptions, tâche, étayage, justification), même activité de départ, passerelles cohérentes. Appuie-toi sur les tâches réellement demandées.
Dans « raisonnement », justifie ta comparaison ; dans « synthese » et « progression », donne ta conclusion commune.
Dans « parcours », fournis exactement une entrée par parcours présent. Les tableaux « items » restent vides car les items sont examinés séparément. Rattache chaque problème global au parcours à corriger, avec gravité, catégorie, localisation, constat et correction concrète.`;
}

// ---------------------------------------------------------------------------
// Étape 4 : correction (remplacement ciblé d'items, ou révision complète)
// ---------------------------------------------------------------------------

export function utilisateurRemplacement(d) {
  const r = d.parcours;
  const liste = d.items.map((x) => `- item ${x.numero} : ${x.raison}`).join('\n');
  return `${CONTEXTE(d)}

${bloc('ANALYSE DIDACTIQUE', analyseEnTexte(d.analyse, r.type))}

FICHE ACTUELLE
${decrireParcours(r)}
${ficheEnTexte(d.fiche)}

ITEMS À REMPLACER
${liste}

TA MISSION
Écris un nouvel item pour chaque numéro listé, et seulement pour ceux-là. Chaque nouvel item :
- exige d'appliquer la règle de l'objectif et ne peut pas être réussi sans elle ;
- reste dans le périmètre et respecte les variables didactiques du parcours ;
- garde la même tâche que l'item d'origine, sauf si c'était elle le problème ;
- ne répète aucun item déjà présent sur la fiche ;
- a une réponse juste, vérifiée dans « raisonnement ».
Réponds avec l'objet JSON : { "raisonnement": "…", "items": [ { "numero": 2, "enonce": "…", "reponse": "…", "coup_de_pouce": "…", "tache": "…" } ] }.`;
}

export function utilisateurRevision(d) {
  const r = d.parcours;
  const liste = d.problemes
    .map((p, n) => `${n + 1}. [${p.gravite}, ${p.categorie}] ${p.localisation ? `${p.localisation} : ` : ''}${p.constat}${p.correction ? ` Correction proposée : ${p.correction}` : ''}`)
    .join('\n');
  return `${CONTEXTE(d)}

${bloc('ANALYSE DIDACTIQUE', analyseEnTexte(d.analyse, r.type))}

FICHE ACTUELLE
${decrireParcours(r)}
${CONSIGNES_PARCOURS[r.type]}
${d.passerelles ? CONSIGNES_PASSERELLES[r.type] : ''}
${ficheEnTexte(d.fiche)}

PROBLÈMES RELEVÉS PAR UN RELECTEUR
${liste}

TA MISSION
Corrige tous les problèmes bloquants et importants, et les mineurs s'ils se corrigent simplement. Ne modifie pas ce qui est correct. Garde l'objectif.
Dans « raisonnement », traite chaque problème : ce que tu changes et pourquoi. Si un problème te paraît infondé, explique-le et garde la version actuelle. Vérifie ensuite chaque réponse attendue.
Renvoie la fiche complète, au même format (raisonnement, titre, objectif, rappel, exemple, consigne, items, production, plus_loin, reprise, criteres).`;
}

export function utilisateurRevisionPartielle(d) {
  const mission = d.portee === 'cadre'
    ? 'Corrige seulement le cadre de la fiche : titre, objectif, rappel, exemple, consigne, production, passerelles et critères. Les items sont fournis pour comprendre la fiche mais NE DOIVENT PAS être renvoyés ni réécrits dans cet appel. Ils seront vérifiés et corrigés séparément. Traite tous les problèmes de cadre ; conserve les éléments corrects.'
    : `Vérifie et corrige seulement les items numéros ${d.numeros.join(', ')} au regard de la fiche et de tous les problèmes signalés. Pour chacun, refais la réponse et vérifie l'alignement, le périmètre et les variables didactiques. Conserve le texte si l'item est déjà correct. Retourne exactement ces numéros dans items, avec enonce, reponse, coup_de_pouce et tache. Ne renvoie aucun autre champ de fiche.`;
  return `${utilisateurRevision(d).split('\nTA MISSION\n')[0]}

PÉRIMÈTRE PRIORITAIRE DE CET APPEL
${mission}
Le contrôle complet sera assemblé à partir de toutes les sous-étapes. Garde la même exigence de réflexion ; dans raisonnement, explique brièvement les corrections effectuées dans ce périmètre.`;
}

// ---------------------------------------------------------------------------
// Étape 5 : adaptation (couche d'accessibilité sur un parcours)
// ---------------------------------------------------------------------------

export function utilisateurAdaptation(d) {
  const r = d.parcours;
  const nb = Math.max(3, Math.min(d.fiche.items.length, Math.round(d.fiche.items.length * 0.7)));
  return `${CONTEXTE(d)}

${bloc('ANALYSE DIDACTIQUE', analyseEnTexte(d.analyse, r.type))}

FICHE À ADAPTER (parcours ${parcoursParId(r.type).nom})
${ficheEnTexte(d.fiche)}

TA MISSION : la version adaptée de cette fiche, pour des élèves d'ULIS ou bénéficiant d'un PAP ou d'un PPS.
L'adaptation facilite l'accès à la tâche ; elle ne baisse pas le niveau de maîtrise visé par le parcours.
- Garde l'objectif (reformulé en commençant par « Je sais ») et les mêmes types d'items, sur les mêmes formes ou des formes de même difficulté.
- Quantité réduite : ${nb} items, en gardant en priorité ceux où l'élève applique la règle.
- FALC : phrases de 10 mots au plus, vocabulaire très courant, aucune négation, aucun pronom ambigu.
- Consigne fractionnée en 2 ou 3 étapes, un seul geste par étape, avec le verbe d'action le plus juste pour le pictogramme.
- Rappel en une phrase avec un exemple ; exemple résolu obligatoire ; coup de pouce très court pour chaque item.
- « production » : null, ou 2 lignes au plus si la fiche d'origine en contient une.
- « plus_loin » : garde-le en le simplifiant, ou null. « reprise » vaut null.
Dans « raisonnement », explique chaque adaptation et vérifie chaque réponse.
Réponds avec la fiche complète au même format (raisonnement, titre, objectif, rappel, exemple, consigne, items, production, plus_loin, reprise, criteres).`;
}

// ---------------------------------------------------------------------------
// Étape 6 : relecture finale (signalements localisés pour l'enseignant)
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
export function utilisateurVerification({ notion, niveau, objectif, champs }) {
  return `Objectif de séance : ${objectif || 'non précisé'}. Notion : ${notion || 'non précisée'}. Classe : ${niveau}.

Vérifie le fond, pas l'orthographe. Pour chaque item, le champ « reponse » suit son « enonce » : refais l'exercice toi-même. Signale :
- reponse : réponse attendue fausse ou incomplète, ou autre réponse possible non indiquée ;
- ambiguite : énoncé ou consigne qui peut se comprendre de deux façons ;
- consigne : consigne qui ne correspond pas aux items, ou qu'un élève ne peut pas suivre seul.

${FORMAT_SIGNALEMENTS}

CHAMPS
${listeChamps(champs)}`;
}
