// Contrôles automatiques, sans IA, recalculés à chaque modification.
import { parcoursParId } from './pedagogie';
import { cleChamp } from './projet';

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

  for (const [p, fiche] of Object.entries(projet.fiches ?? {})) {
    if (!fiche || !projet.parcours?.[p]?.actif) continue;
    const nom = parcoursParId(p).nom;

    if (debordements[p]) {
      ajouter(p, `La fiche ${nom} dépasse la page A5 : retirez un item ou raccourcissez le rappel.`);
    }
    if ((p === 'soutien' || p === 'accessible') && !fiche.items.some((it) => Number(it.bloom) >= 3)) {
      ajouter(p, `Aucun item du parcours ${nom} ne demande d'appliquer la règle : ajoutez-en au moins un.`);
    }
    fiche.items.forEach((it, n) => {
      if (it.bloom_verifie && Number(it.bloom_verifie) < Number(it.bloom)) {
        ajouter(
          p,
          `Item ${n + 1} : niveau de Bloom déclaré ${it.bloom}, mais la critique l'estime à ${it.bloom_verifie} d'après ce que l'élève fait réellement.`,
          cleChamp({ p, c: 'items', uid: it.uid, k: 'enonce' })
        );
      }
      if (!it.reponse?.trim()) {
        ajouter(p, `Item ${n + 1} : la réponse attendue manque (elle sert au corrigé).`, cleChamp({ p, c: 'items', uid: it.uid, k: 'reponse' }));
      } else {
        const rep = normaliser(it.reponse);
        if (rep.length >= 4 && !it.enonce.includes('/') && normaliser(it.enonce).includes(rep)) {
          ajouter(p, `Item ${n + 1} : l'énoncé contient déjà la réponse.`, cleChamp({ p, c: 'items', uid: it.uid, k: 'enonce' }));
        }
      }
    });
    if (p === 'accessible') {
      if (fiche.consigne.length > 3) ajouter(p, 'Parcours Accessible : 3 étapes de consigne au maximum.');
      fiche.consigne.forEach((e, n) => {
        const mots = nbMots(e.texte);
        if (mots > 10) {
          ajouter(p, `Consigne, étape ${n + 1} : ${mots} mots, c'est long pour un texte FALC (10 au plus).`, cleChamp({ p, c: 'consigne', uid: e.uid, k: 'texte' }));
        }
      });
    }
  }
  return resultats;
}

export function incoherencesReglages(parcours) {
  const messages = [];
  const { soutien, defi, accessible } = parcours;
  if (soutien.actif && defi.actif && defi.bloom <= soutien.bloom) {
    messages.push('Le parcours Défi vise un niveau de Bloom inférieur ou égal à celui du Soutien : les deux fiches risquent de se ressembler.');
  }
  if ((soutien.actif && soutien.bloom < 3) || (accessible.actif && accessible.bloom < 3)) {
    messages.push("Avec un niveau Mémoriser ou Comprendre, l'élève n'applique pas encore la règle. Albert ajoutera tout de même des items d'application.");
  }
  if (!soutien.actif && !defi.actif && !accessible.actif) {
    messages.push('Activez au moins un parcours.');
  }
  return messages;
}
