// Faux Albert pour les tests : aucun quota réel consommé.
import { createServer } from 'node:http';
import { FICHES_DEMO, ANALYSE_DEMO, CRITIQUE_DEMO } from '../src/lib/exemple.js';

createServer(async (req, res) => {
  let texte = '';
  for await (const morceau of req) texte += morceau;
  const body = JSON.parse(texte || '{}');
  if (req.url !== '/v1/chat/completions' || req.headers.authorization !== 'Bearer cle-personnelle-de-test') {
    res.writeHead(401).end('{}'); return;
  }
  const photo = body.messages?.some((m) => Array.isArray(m.content));
  const nom = body.response_format?.json_schema?.name;
  const contenuUtilisateur = body.messages?.find((m) => m.role === 'user')?.content;
  const prompt = typeof contenuUtilisateur === 'string' ? contenuUtilisateur : '';
  if (nom?.startsWith('analyse_') && body.model.includes('gpt-oss') && prompt.includes('Analyse indisponible pour le test')) {
    res.writeHead(503, { 'Content-Type': 'application/json' }).end('{"error":"model busy"}'); return;
  }
  const ids = [...prompt.matchAll(/« (consolider|entrainer|approfondir) »/g)].map((m) => m[1]);
  const base = ids.at(-1) ?? 'consolider';
  let objet;
  if (nom?.startsWith('analyse_')) objet = nom === 'analyse_plan' ? { ...ANALYSE_DEMO, plans: ANALYSE_DEMO.plans.filter((p) => p.parcours === base) } : ANALYSE_DEMO;
  else if (nom === 'test_positionnement') objet = FICHES_DEMO.positionnement;
  else if (nom === 'critique_pedagogique' || nom === 'comparaison_pedagogique') {
    objet = structuredClone(CRITIQUE_DEMO);
    objet.parcours = objet.parcours.filter((p) => ids.includes(p.parcours));
    if (nom === 'comparaison_pedagogique') objet.parcours.forEach((p) => { p.items = []; p.problemes = []; });
    else for (const p of objet.parcours) {
      if (p.parcours === 'consolider') p.items[0].reussite_sans_regle = true;
      if (p.parcours === 'approfondir') {
        p.items[0].reponse_juste = false;
        p.problemes.push({ categorie: 'consigne', gravite: 'important', localisation: 'consigne', constat: 'Consigne à clarifier.', correction: 'Préciser la transformation.' });
      }
    }
  } else if (nom === 'remplacement_items') {
    objet = { raisonnement: 'Seuls les items désignés sont remplacés.', items: [...prompt.matchAll(/^- item (\d+) :/gm)].map((m) => ({
      numero: Number(m[1]), enonce: 'un métal → des ……', reponse: 'métaux', coup_de_pouce: '', tache: 'transformer',
    })) };
  } else if (nom === 'revision_items') {
    const numeros = prompt.match(/items numéros ([\d, ]+)/)?.[1].split(',').map(Number) ?? [];
    objet = { raisonnement: 'La réponse signalée a été corrigée.', items: numeros.map((n) => ({ ...FICHES_DEMO[base].items[n - 1], numero: n })) };
  } else if (nom === 'relecture') objet = { signalements: [] };
  else {
    const fiche = nom === 'fiche_adaptee' ? (FICHES_DEMO[`${base}_adapte`] ?? FICHES_DEMO[base]) : FICHES_DEMO[base];
    objet = { ...fiche, raisonnement: ['fiche_revisee', 'revision_cadre'].includes(nom) ? 'La réponse signalée a été corrigée.' : 'Vérifications pédagogiques de test.' };
  }
  const contenu = photo ? 'Complète : les chats …… dans le jardin.' : JSON.stringify(objet);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ choices: [{ message: { content: contenu }, finish_reason: 'stop' }], model: body.model }));
}).listen(3101, '::');
