// Contrôles automatiques, sans IA, recalculés à chaque modification.
import { PARCOURS, TACHES_APPLICATION, infoDocument } from './pedagogie';
import { cleChamp, documentsActifs } from './projet';

const normaliser = (t) =>
  String(t ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const nbMots = (t) => String(t ?? '').trim().split(/\s+/).filter(Boolean).length;

export function controlerProjet(projet, debordements = {}) {
  const resultats = [];
  const ajouter = (p, message, cle = null) => resultats.push({ parcours: p, message, cle });

  for (const p of documentsActifs(projet)) {
    const fiche = projet.fiches[p];
    const info = infoDocument(p);
    const nom = info.nom;

    if (debordements[p]) ajouter(p, `${nom} : la fiche dépasse la page A5. Retirez un item ou raccourcissez le rappel.`);

    fiche.items.forEach((it, n) => {
      const cleEnonce = cleChamp({ p, c: 'items', uid: it.uid, k: 'enonce' });
      if (it.alerte) ajouter(p, `${nom}, item ${n + 1} : la critique l’a jugé mal aligné (${it.alerte}) et il n’a pas pu être remplacé.`, cleEnonce);
      if (!it.reponse?.trim()) {
        ajouter(p, `${nom}, item ${n + 1} : la réponse attendue manque (elle sert au corrigé).`, cleChamp({ p, c: 'items', uid: it.uid, k: 'reponse' }));
      } else {
        const rep = normaliser(it.reponse);
        if (rep.length >= 4 && !it.enonce.includes('/') && normaliser(it.enonce).includes(rep)) {
          ajouter(p, `${nom}, item ${n + 1} : l’énoncé contient déjà la réponse.`, cleEnonce);
        }
      }
    });

    if (p === 'positionnement') {
      const couverts = new Set(fiche.items.map((it) => it.parcours));
      const manquants = PARCOURS.filter((x) => projet.parcours[x.id]?.actif && !couverts.has(x.id));
      if (manquants.length) ajouter(p, `Test de positionnement : aucun item ne repère les élèves du parcours ${manquants.map((x) => x.nom).join(', ')}.`);
      if (!fiche.regle_decision?.trim()) ajouter(p, 'Test de positionnement : la règle de répartition des élèves manque.');
      continue;
    }

    const taches = fiche.items.map((it) => it.tache);
    if (info.base === 'consolider' && !taches.some((t) => TACHES_APPLICATION.includes(t))) {
      ajouter(p, `${nom} : aucun item ne fait appliquer la règle. Ajoutez au moins un item où l’élève transforme ou complète.`);
    }
    if (p === 'approfondir' && !taches.some((t) => ['corriger', 'justifier'].includes(t))) {
      ajouter(p, 'Approfondir : aucun item ne demande de corriger ou de justifier.');
    }
    if (info.adapte) {
      if (fiche.consigne.length > 3) ajouter(p, `${nom} : 3 étapes de consigne au maximum en version adaptée.`);
      fiche.consigne.forEach((e, n) => {
        const m = nbMots(e.texte);
        if (m > 10) ajouter(p, `${nom}, consigne étape ${n + 1} : ${m} mots, c’est long pour un texte FALC (10 au plus).`, cleChamp({ p, c: 'consigne', uid: e.uid, k: 'texte' }));
      });
    }
  }
  return resultats;
}

export function incoherencesReglages(projet) {
  const messages = [];
  const actifs = PARCOURS.filter((p) => projet.parcours[p.id].actif);
  if (!actifs.length) messages.push('Activez au moins un parcours.');
  if ((projet.objectif ?? '').trim().length < 10) messages.push('Écrivez l’objectif de séance : tous les documents en dépendent.');
  if (actifs.length === 1 && projet.options?.positionnement) {
    messages.push('Le test de positionnement n’est produit que si au moins deux parcours sont actifs.');
  }
  return messages;
}
