// Prompts envoyés à Albert. Modifier ici pour ajuster le comportement pédagogique.
import { ACTION_IDS, bloomParId, etayageParId, parcoursParId } from './pedagogie';

export const VERSION_PROMPTS = 'v4.0';

export function systemeGeneration(niveau) {
  return `Tu es conseiller pédagogique en école élémentaire et spécialiste de l'étude de la langue (grammaire, orthographe, conjugaison, lexique). Tu conçois des fiches d'exercices différenciées pour une classe de ${niveau}, imprimées au format A5 (une seule page).

Règles impératives :
1. Langue irréprochable : orthographe, accords, ponctuation et typographie française (« : » précédé d'une espace, guillemets « »). Relis chaque phrase avant de répondre.
2. Chaque réponse attendue est juste et vérifiable. Si un item admet plusieurs réponses, donne-les toutes dans « reponse », séparées par « / ».
3. L'énoncé d'un item ne contient jamais sa réponse. Les zones à compléter s'écrivent « …… ».
4. Terminologie des programmes de l'école : nom, déterminant, adjectif, verbe, pronom, groupe nominal, sujet, complément du verbe, complément de phrase, radical, terminaison, infinitif. N'emploie pas « complément circonstanciel ».
5. Phrases et exemples adaptés à des élèves de ${niveau} : vocabulaire courant, situations familières, aucun stéréotype.
6. Tous les parcours visent le même objectif d'apprentissage que l'exercice de départ. Seuls le niveau cognitif visé et l'étayage changent.
7. La fiche tient sur une page A5 (environ 18 lignes de texte en tout) : consignes courtes, aucun texte superflu. Les items sans zone « …… » reçoivent des lignes d'écriture : avec une production écrite, limite-toi à 4 items.
8. Tutoie l'élève et écris les consignes à l'impératif.
9. Réponds uniquement avec l'objet JSON demandé, sans texte autour.`;
}

const CONSIGNES_PARCOURS = {
  soutien: `Parcours de soutien, pour les élèves qui ont besoin d'appui sur cette notion.
Garde-fou : quel que soit le niveau visé, au moins deux items demandent d'appliquer la règle (bloom 3 ou plus), sinon l'élève n'atteindrait jamais l'objectif.
Pas de piège : une exception n'apparaît dans les items que si elle est écrite dans « rappel ».
« production » vaut null.`,
  defi: `Parcours de défi, pour les élèves qui maîtrisent déjà la règle de base.
Intègre des exceptions ou des cas limites et demande de justifier au moins une réponse (la justification attendue figure dans « reponse »).
« production » : obligatoire si le niveau visé est 6 (Créer), sinon facultative ; 2 à 4 lignes, avec une contrainte d'écriture précise qui mobilise la règle.`,
  accessible: `Parcours accessible, pour des élèves d'ULIS ou à besoins éducatifs particuliers, rédigé en FALC (facile à lire et à comprendre) :
- phrases de 10 mots au plus, vocabulaire très courant, aucune négation, aucun pronom ambigu ;
- consigne en 2 ou 3 étapes, un seul verbe d'action par étape ;
- items très courts, un seul geste par item, au moins la moitié en application (bloom 3) ;
- exemple résolu obligatoire, coup de pouce très court pour chaque item ;
- « objectif » commence par « Je sais » ; « production » vaut null.`,
};

export function utilisateurGeneration({ source, notion, lecon, niveau, parcours }) {
  const p = parcoursParId(parcours.type);
  const b = bloomParId(parcours.bloom);
  const e = etayageParId(parcours.etayage);
  const objectif = parcours.type === 'accessible' ? '« Je sais »' : '« Je suis capable de »';

  return `EXERCICE DE DÉPART
"""
${source}
"""

NOTION : ${notion || "à déduire de l'exercice de départ"}
CLASSE : ${niveau}

LEÇON DE RÉFÉRENCE ${lecon ? '(reprends ces formulations telles quelles dans « rappel »)' : ''}
"""
${lecon || 'Aucune leçon fournie : formule la règle de façon simple et exacte.'}
"""

PARCOURS À CONCEVOIR : ${p.nom.toUpperCase()}
${CONSIGNES_PARCOURS[parcours.type]}

Niveau de Bloom visé : ${b.id} – ${b.nom} (${b.verbes}). ${b.consigne}
Au moins la moitié des items vise ce niveau ; les premiers items peuvent viser un niveau inférieur pour entrer dans la tâche. Indique le niveau de chaque item dans « bloom ».
${e.consigne}
Nombre d'items : ${parcours.nbItems}.

FORMAT DE RÉPONSE (objet JSON) :
{
  "titre": "nom de la notion, 6 mots maximum, sans les mots soutien, défi ou accessible",
  "objectif": "une phrase qui commence par ${objectif}",
  "rappel": "la règle à retenir en 1 à 3 phrases avec un exemple, ou chaîne vide",
  "exemple": { "enonce": "un item résolu de la même forme que les items", "reponse": "sa réponse" } ou null,
  "consigne": [ { "action": "un verbe parmi : ${ACTION_IDS.join(', ')}", "texte": "une étape de consigne" } ],
  "items": [ { "enonce": "énoncé avec « …… » pour la zone à compléter", "reponse": "réponse attendue", "coup_de_pouce": "indice court ou chaîne vide", "bloom": 3 } ],
  "production": { "consigne": "consigne d'écriture avec sa contrainte", "lignes": 3 } ou null,
  "criteres": [ "1 à 3 critères de réussite formulés par l'élève : « J'ai … »" ]
}`;
}

export function systemeRelecture(niveau) {
  return `Tu es relecteur de fiches d'exercices de français pour des élèves de ${niveau}. Tu signales uniquement les problèmes réels et tu ne cites pas les champs corrects. Tu ne réécris pas les fiches. Tu réponds uniquement avec l'objet JSON demandé.`;
}

export function utilisateurRelecture({ notion, niveau, champs }) {
  const lignes = champs.map((c) => `[${c.id}] (${c.parcours}, ${c.nature}) ${c.texte}`).join('\n');
  return `Notion travaillée : ${notion || 'non précisée'}. Classe : ${niveau}.

Vérifie chaque champ ci-dessous et signale :
- orthographe : faute d'orthographe ou d'accord (les zones « …… » sont normales) ;
- grammaire : phrase incorrecte ou ponctuation fautive ;
- reponse : réponse attendue fausse, incomplète, ou plusieurs réponses possibles non indiquées (le champ « reponse » suit toujours son « enonce ») ;
- ambiguite : énoncé ou consigne compréhensible de deux façons ;
- consigne : consigne qui ne correspond pas aux items ;
- niveau : mot ou tournure trop difficile pour la classe.

Pour chaque problème : « id » du champ, « type », « extrait » (copie exacte de quelques mots du passage fautif), « suggestion » (le passage corrigé qui remplace l'extrait, ou chaîne vide), « explication » (une phrase).
Si tout est correct, renvoie {"signalements": []}.

CHAMPS
${lignes}`;
}
