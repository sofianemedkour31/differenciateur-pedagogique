// Faux service utilisé uniquement par les tests : aucun quota Albert consommé.
import { createServer } from 'node:http';
import { FICHES_DEMO, ANALYSE_DEMO, CRITIQUE_DEMO } from '../src/lib/exemple.js';

createServer(async (req, res) => {
  let texte = '';
  for await (const morceau of req) texte += morceau;
  const body = JSON.parse(texte || '{}');
  if (req.url !== '/v1/chat/completions' || req.headers.authorization !== 'Bearer cle-personnelle-de-test') {
    res.writeHead(401).end('{}');
    return;
  }
  const photo = body.messages?.some((m) => Array.isArray(m.content));
  const nom = body.response_format?.json_schema?.name;
  const prompt = body.messages?.find((m) => m.role === 'user')?.content ?? '';
  if (nom === 'analyse_didactique' && body.model.includes('gpt-oss') && prompt.includes('Analyse indisponible pour le test')) {
    res.writeHead(503, { 'Content-Type': 'application/json' }).end('{"error":"model busy"}');
    return;
  }
  let objet;
  if (nom === 'analyse_didactique') objet = ANALYSE_DEMO;
  else if (nom === 'critique_pedagogique' || nom === 'comparaison_pedagogique') {
    objet = structuredClone(CRITIQUE_DEMO);
    const noms = { SOUTIEN: 'soutien', 'DÉFI': 'defi', ACCESSIBLE: 'accessible' };
    const presents = [...prompt.matchAll(/=== PARCOURS (SOUTIEN|DÉFI|ACCESSIBLE)/g)].map((m) => noms[m[1]]);
    objet.parcours = objet.parcours.filter((p) => presents.includes(p.parcours));
    // La route doit créer un problème bloquant puis réviser ce parcours.
    const defi = objet.parcours.find((p) => p.parcours === 'defi');
    if (defi && nom === 'critique_pedagogique') defi.items[0].reponse_juste = false;
    if (nom === 'comparaison_pedagogique') objet.parcours.forEach((p) => { p.items = []; p.problemes = []; });
  } else if (nom === 'relecture') objet = { signalements: [] };
  else {
    const parcours = /PARCOURS (?:À RÉDIGER : )?DÉFI/.test(prompt) ? 'defi'
      : /PARCOURS (?:À RÉDIGER : )?ACCESSIBLE/.test(prompt) ? 'accessible' : 'soutien';
    objet = { ...FICHES_DEMO[parcours], raisonnement: nom === 'fiche_revisee' ? 'La réponse signalée a été corrigée.' : 'Vérifications pédagogiques de test.' };
  }
  const contenu = photo ? 'Complète : les chats …… dans le jardin.' : JSON.stringify(objet);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ choices: [{ message: { content: contenu }, finish_reason: 'stop' }], model: body.model }));
}).listen(3101, '::');
