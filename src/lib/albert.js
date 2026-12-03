// Client serveur pour l'API Albert (compatible OpenAI), sans dépendance.
// Ce fichier ne doit jamais être importé côté navigateur : il lit la clé API.

const BASE = (process.env.ALBERT_BASE_URL || 'https://albert.api.etalab.gouv.fr/v1').replace(/\/+$/, '');

// Identifiants de modèles (champ « id » de GET /v1/models), jamais des alias.
export const MODELES = {
  generation: process.env.ALBERT_MODEL_GENERATION || 'gemma-4-31b-it',
  relecture: process.env.ALBERT_MODEL_RELECTURE || 'ministral-3-8b-instruct-2512',
  ocr: process.env.ALBERT_MODEL_OCR || 'lightonocr-3-4b',
};

export const albertConfigure = () => Boolean(process.env.ALBERT_API_KEY);

export class AlbertError extends Error {
  constructor(message, { status = 502, details = '' } = {}) {
    super(message);
    this.name = 'AlbertError';
    this.status = status;
    this.details = details;
  }
}

function messageErreur(status) {
  if (status === 401 || status === 403) return 'Albert refuse la clé API : vérifiez la clé saisie dans « Réglages » ou ALBERT_API_KEY.';
  if (status === 404) return 'Modèle introuvable sur Albert : vérifiez les variables ALBERT_MODEL_*.';
  if (status === 429) return 'Quota Albert atteint. Réessayez dans une minute.';
  if (status >= 500) return 'Albert est momentanément indisponible. Réessayez dans quelques instants.';
  return `Albert a refusé la requête (code ${status}).`;
}

function texteDuContenu(contenu) {
  if (typeof contenu === 'string') return contenu;
  if (Array.isArray(contenu)) {
    return contenu.map((p) => (typeof p === 'string' ? p : p?.text ?? '')).join('');
  }
  return '';
}

/** Appel brut à /chat/completions. */
export async function appelChat(body, { timeoutMs = 55000, cle = process.env.ALBERT_API_KEY } = {}) {
  if (!cle) {
    throw new AlbertError(
      'Aucune clé Albert disponible : ajoutez la vôtre dans « Réglages » ou configurez ALBERT_API_KEY sur le serveur.',
      { status: 503 }
    );
  }
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), timeoutMs);
  try {
    const reponse = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controleur.signal,
    });
    const brut = await reponse.text();
    if (!reponse.ok) {
      throw new AlbertError(messageErreur(reponse.status), {
        status: reponse.status,
        details: brut.slice(0, 600),
      });
    }
    let data;
    try {
      data = JSON.parse(brut);
    } catch {
      throw new AlbertError('Réponse illisible reçue d’Albert.', { status: 502, details: brut.slice(0, 300) });
    }
    const choix = data.choices?.[0];
    return {
      contenu: texteDuContenu(choix?.message?.content),
      fin: choix?.finish_reason ?? null,
      usage: data.usage ?? null,
      modele: data.model ?? body.model,
    };
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new AlbertError(`Albert n’a pas répondu en ${Math.round(timeoutMs / 1000)} secondes.`, { status: 504 });
    }
    if (e instanceof AlbertError) throw e;
    throw new AlbertError('Impossible de joindre Albert depuis le serveur.', { status: 502, details: String(e) });
  } finally {
    clearTimeout(minuteur);
  }
}

/** Extrait l'objet JSON d'une réponse, même entourée de texte ou de balises ```json. */
export function extraireJSON(texte) {
  const nettoye = String(texte ?? '')
    .replace(/```(?:json)?/gi, '')
    .trim();
  const debut = nettoye.indexOf('{');
  const fin = nettoye.lastIndexOf('}');
  if (debut === -1 || fin <= debut) throw new Error('aucun objet JSON trouvé dans la réponse');
  return JSON.parse(nettoye.slice(debut, fin + 1));
}

function valider(contenu, schema) {
  let objet;
  try {
    objet = extraireJSON(contenu);
  } catch (e) {
    return { ok: false, erreur: `JSON invalide (${e.message})` };
  }
  const resultat = schema.safeParse(objet);
  if (resultat.success) return { ok: true, donnees: resultat.data };
  const erreur = resultat.error.issues
    .slice(0, 8)
    .map((i) => `${i.path.join('.') || 'racine'} : ${i.message}`)
    .join(' ; ');
  return { ok: false, erreur };
}

// Mémorise, par modèle, le format de sortie accepté par l'instance Albert.
const FORMATS = ['json_schema', 'json_object', 'aucun'];
const formatRetenu = new Map();

function responseFormat(format, nom, jsonSchema) {
  if (format === 'json_schema') {
    return { type: 'json_schema', json_schema: { name: nom, strict: true, schema: jsonSchema } };
  }
  if (format === 'json_object') return { type: 'json_object' };
  return undefined;
}

async function appelAvecFormat({ modele, messages, temperature, maxTokens, nom, jsonSchema, timeoutMs, cle }) {
  const depart = formatRetenu.get(modele) ?? 'json_schema';
  let derniere;
  for (const format of FORMATS.slice(FORMATS.indexOf(depart))) {
    const body = { model: modele, messages, temperature, max_tokens: maxTokens, stream: false };
    const rf = responseFormat(format, nom, jsonSchema);
    if (rf) body.response_format = rf;
    try {
      const r = await appelChat(body, { timeoutMs, cle });
      formatRetenu.set(modele, format);
      return { ...r, format };
    } catch (e) {
      derniere = e;
      // Seules les erreurs 400/422 peuvent venir d'un format non pris en charge.
      if (!(e instanceof AlbertError) || ![400, 422].includes(e.status)) throw e;
    }
  }
  throw derniere;
}

/**
 * Demande un objet JSON à Albert, le valide avec zod et tente une réparation
 * unique si la première réponse est invalide.
 */
export async function chatJSON({
  modele,
  systeme,
  utilisateur,
  schema,
  jsonSchema,
  nom = 'reponse',
  temperature = 0.7,
  maxTokens = 3000,
  timeoutMs = 55000,
  cle,
}) {
  const messages = [
    { role: 'system', content: systeme },
    { role: 'user', content: utilisateur },
  ];
  const premier = await appelAvecFormat({ modele, messages, temperature, maxTokens, nom, jsonSchema, timeoutMs, cle });
  let verdict = valider(premier.contenu, schema);
  if (verdict.ok) {
    return { donnees: verdict.donnees, format: premier.format, reparation: false, modele: premier.modele };
  }

  const tronque = premier.fin === 'length' ? ' Ta réponse a été coupée : sois plus concis.' : '';
  messages.push(
    { role: 'assistant', content: premier.contenu.slice(0, 8000) },
    {
      role: 'user',
      content: `Ta réponse ne respecte pas le format demandé : ${verdict.erreur}.${tronque} Renvoie uniquement l'objet JSON corrigé et complet, sans aucun texte autour.`,
    }
  );
  const second = await appelAvecFormat({
    modele,
    messages,
    temperature: Math.min(temperature, 0.3),
    maxTokens,
    nom,
    jsonSchema,
    timeoutMs,
    cle,
  });
  verdict = valider(second.contenu, schema);
  if (verdict.ok) {
    return { donnees: verdict.donnees, format: second.format, reparation: true, modele: second.modele };
  }
  throw new AlbertError(
    'La réponse d’Albert ne respecte pas le format attendu, même après une seconde tentative. Relancez la génération.',
    { status: 502, details: verdict.erreur }
  );
}

/** Transcription d'une photo d'exercice (OCR) via chat/completions. */
export async function transcrireImage(dataUrl, cle) {
  const r = await appelChat(
    {
      model: MODELES.ocr,
      temperature: 0,
      max_tokens: 2500,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text:
                "Transcris fidèlement le texte de cet exercice scolaire, en texte brut. Garde la consigne, la numérotation et les retours à la ligne. Remplace chaque zone à compléter (pointillés, cases, traits) par « …… ». N'ajoute aucun commentaire.",
            },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    },
    { timeoutMs: 55000, cle }
  );
  return r.contenu.replace(/```[a-z]*/gi, '').trim();
}
