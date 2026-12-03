// Vérification optionnelle par un serveur Grammalecte (grammalecte-server.py).
// Activée seulement si GRAMMALECTE_URL est défini, par exemple http://localhost:8080.

const NATURES_VERIFIEES = new Set(['titre', 'objectif', 'rappel', 'consigne', 'aide', 'production', 'critere', 'reponse']);

export const grammalecteConfigure = () => Boolean(process.env.GRAMMALECTE_URL);

async function verifierTexte(base, texte) {
  const corps = new URLSearchParams({ text: texte.replace(/\s*\n\s*/g, ' '), tf: 'false' });
  const reponse = await fetch(`${base}/gc_text/fr`, {
    method: 'POST',
    body: corps,
    signal: AbortSignal.timeout(8000),
  });
  if (!reponse.ok) throw new Error(`Grammalecte a répondu ${reponse.status}`);
  const data = await reponse.json();
  const erreurs = [];
  for (const paragraphe of data.data ?? []) {
    for (const g of paragraphe.lGrammarErrors ?? []) {
      erreurs.push({
        type: 'grammaire',
        debut: g.nStart,
        fin: g.nEnd,
        message: g.sMessage,
        suggestion: g.aSuggestions?.[0] ?? '',
      });
    }
    for (const s of paragraphe.lSpellingErrors ?? []) {
      erreurs.push({
        type: 'orthographe',
        debut: s.nStart,
        fin: s.nEnd,
        message: `Mot inconnu du dictionnaire : « ${s.sValue} ».`,
        suggestion: '',
      });
    }
  }
  return erreurs;
}

/**
 * Vérifie les champs rédigés (pas les énoncés d'items, qui peuvent contenir
 * des erreurs volontaires dans les exercices de correction).
 */
export async function verifierChamps(champs) {
  const base = process.env.GRAMMALECTE_URL?.replace(/\/+$/, '');
  if (!base) return [];
  const aVerifier = champs.filter((c) => NATURES_VERIFIEES.has(c.nature) && c.texte.trim().length > 2);
  const signalements = [];
  const file = [...aVerifier];

  async function travailleur() {
    while (file.length) {
      const champ = file.shift();
      try {
        const texte = champ.texte.replace(/\s*\n\s*/g, ' ');
        for (const err of await verifierTexte(base, texte)) {
          signalements.push({
            id: champ.id,
            type: err.type,
            extrait: texte.slice(err.debut, err.fin),
            suggestion: err.suggestion,
            explication: err.message,
            source: 'grammalecte',
          });
        }
      } catch {
        // Un champ non vérifié ne doit pas bloquer la relecture.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, aVerifier.length) }, travailleur));
  return signalements;
}
