// Faux service utilisé uniquement par les tests : aucun quota Albert consommé.
import { createServer } from 'node:http';
import { FICHES_DEMO } from '../src/lib/exemple.js';

createServer(async (req, res) => {
  let texte = '';
  for await (const morceau of req) texte += morceau;
  const body = JSON.parse(texte || '{}');
  if (req.url !== '/v1/chat/completions' || req.headers.authorization !== 'Bearer cle-personnelle-de-test') {
    res.writeHead(401).end('{}');
    return;
  }
  const photo = body.messages?.some((m) => Array.isArray(m.content));
  const contenu = photo ? 'Complète : les chats …… dans le jardin.'
    : JSON.stringify(body.model.includes('ministral') ? { signalements: [] } : FICHES_DEMO.soutien);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ choices: [{ message: { content: contenu }, finish_reason: 'stop' }], model: body.model }));
}).listen(3101, '::');
