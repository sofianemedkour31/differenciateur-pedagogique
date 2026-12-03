// Client serveur pour l'API Albert (compatible OpenAI), sans dépendance.
// Ce fichier ne doit jamais être importé côté navigateur : il lit la clé API.

const BASE = (process.env.ALBERT_BASE_URL || 'https://albert.api.etalab.gouv.fr/v1').replace(/\/+$/, '');

// Identifiants de modèles (champ « id » de GET /v1/models), jamais des alias.
export const MODELES = {
  // Rédaction et révision des fiches.
  generation: process.env.ALBERT_MODEL_GENERATION || 'gemma-4-31b-it',
  // Analyse didactique, critique croisée, vérification des réponses : un modèle qui raisonne,
  // différent du rédacteur pour ne pas valider ses propres erreurs.
  raisonnement: process.env.ALBERT_MODEL_RAISONNEMENT || 'gpt-oss-120b',
  // Orthographe et grammaire : tâche simple, petit modèle à basse température.
  relecture: process.env.ALBERT_MODEL_RELECTURE || 'ministral-3-8b-instruct-2512',
  ocr: process.env.ALBERT_MODEL_OCR || 'lightonocr-3-4b',
};

export const albertConfigure = () => Boolean(process.env.ALBERT_API_KEY);
const reflexionActivee = () => process.env.ALBERT_REFLEXION !== 'off';

export class AlbertError extends Error {
  constructor(message, { status = 502, details = '', code } = {}) {
    super(message);
    this.name = 'AlbertError';
    this.status = status;
    this.details = details;
    this.code = code ?? ({ 401: 'ALBERT_KEY_REJECTED', 403: 'ALBERT_KEY_REJECTED', 429: 'ALBERT_QUOTA',
      503: 'ALBERT_UNAVAILABLE', 504: 'ALBERT_TIMEOUT' }[status] || 'ALBERT_UPSTREAM_ERROR');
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
  if (Array.isArray(contenu)) return contenu.map((p) => (typeof p === 'string' ? p : p?.text ?? '')).join('');
  return '';
}

/**
 * Paramètres qui activent le raisonnement, selon la famille du modèle :
 * - gpt-oss raisonne toujours ; on règle seulement l'effort (low, medium, high) ;
 * - Gemma 4, Qwen, DeepSeek… : mode « thinking » via chat_template_kwargs.
 */
export function parametresReflexion(modele, effort) {
  if (!effort || !reflexionActivee()) return {};
  const m = modele.toLowerCase();
  if (m.includes('gpt-oss')) return { reasoning_effort: effort };
  if (/gemma-?4|qwen|deepseek|magistral/.test(m)) return { chat_template_kwargs: { enable_thinking: true } };
  return {};
}

/** Appel brut à /chat/completions. */
export async function appelChat(body, { timeoutMs = 55000, cle = process.env.ALBERT_API_KEY } = {}) {
  if (!cle) {
    throw new AlbertError(
      'Aucune clé Albert disponible : ajoutez la vôtre dans « Réglages » ou configurez ALBERT_API_KEY sur le serveur.',
      { status: 503, code: 'ALBERT_KEY_MISSING' }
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
      throw new AlbertError(messageErreur(reponse.status), { status: reponse.status, details: brut.slice(0, 600) });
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
      reflexion: choix?.message?.reasoning_content ?? choix?.message?.reasoning ?? '',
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

// ---------------------------------------------------------------------------
// Extraction du JSON
// ---------------------------------------------------------------------------

/** Retire un raisonnement laissé dans le texte (<think>…</think>, canal « analysis »). */
function sansReflexion(texte) {
  return String(texte ?? '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<\|channel\|>analysis[\s\S]*?(<\|end\|>|<\|channel\|>final<\|message\|>)/gi, '')
    .replace(/```(?:json)?/gi, '');
}

/** Liste des objets JSON de premier niveau présents dans un texte, dans l'ordre. */
export function objetsJSON(texte) {
  const t = sansReflexion(texte);
  const objets = [];
  let i = 0;
  while ((i = t.indexOf('{', i)) !== -1) {
    let profondeur = 0;
    let dansChaine = false;
    let echappe = false;
    let fin = -1;
    for (let j = i; j < t.length; j++) {
      const c = t[j];
      if (dansChaine) {
        if (echappe) echappe = false;
        else if (c === '\\') echappe = true;
        else if (c === '"') dansChaine = false;
      } else if (c === '"') dansChaine = true;
      else if (c === '{') profondeur++;
      else if (c === '}' && --profondeur === 0) {
        fin = j;
        break;
      }
    }
    if (fin === -1) break;
    try {
      objets.push(JSON.parse(t.slice(i, fin + 1)));
      i = fin + 1;
    } catch {
      i += 1;
    }
  }
  return objets;
}

export function extraireJSON(texte) {
  const objets = objetsJSON(texte);
  if (!objets.length) throw new Error('aucun objet JSON trouvé dans la réponse');
  return objets[objets.length - 1];
}

function valider(contenu, schema) {
  const objets = objetsJSON(contenu);
  if (!objets.length) return { ok: false, erreur: 'aucun objet JSON valide dans la réponse' };
  let erreur = '';
  // Le dernier objet est en général la réponse finale ; on remonte si besoin.
  for (const objet of [...objets].reverse()) {
    const r = schema.safeParse(objet);
    if (r.success) return { ok: true, donnees: r.data };
    if (!erreur) {
      erreur = r.error.issues
        .slice(0, 8)
        .map((i) => `${i.path.join('.') || 'racine'} : ${i.message}`)
        .join(' ; ');
    }
  }
  return { ok: false, erreur };
}

// ---------------------------------------------------------------------------
// Appel avec sortie structurée, raisonnement et replis
// ---------------------------------------------------------------------------

const FORMATS = ['json_schema', 'json_object', 'aucun'];
const formatRetenu = new Map();
const reflexionRefusee = new Set();

function responseFormat(format, nom, jsonSchema) {
  if (format === 'json_schema') return { type: 'json_schema', json_schema: { name: nom, strict: true, schema: jsonSchema } };
  if (format === 'json_object') return { type: 'json_object' };
  return undefined;
}

async function appelStructure({ modele, messages, temperature, maxTokens, nom, jsonSchema, timeoutMs, cle, effort, echeance, reflexionObligatoire }) {
  const depart = formatRetenu.get(modele) ?? 'json_schema';
  const reflexionPossible = Boolean(effort) && Object.keys(parametresReflexion(modele, effort)).length > 0;
  if (reflexionObligatoire && !reflexionPossible) {
    throw new AlbertError('La réflexion élevée est requise pour la critique. Vérifiez le modèle de raisonnement et ALBERT_REFLEXION.', { code: 'ALBERT_REASONING_REQUIRED' });
  }
  // Le raisonnement passe avant le format strict : la réponse est de toute façon validée ensuite.
  const variantes = reflexionObligatoire ? [true] : reflexionPossible && !reflexionRefusee.has(modele) ? [true, false] : [false];
  let derniere;
  for (const avecReflexion of variantes) {
    for (const format of FORMATS.slice(FORMATS.indexOf(depart))) {
      const body = {
        model: modele,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: false,
        ...(avecReflexion ? parametresReflexion(modele, effort) : {}),
      };
      const rf = responseFormat(format, nom, jsonSchema);
      if (rf) body.response_format = rf;
      const reste = echeance - Date.now();
      if (reste <= 0) throw new AlbertError('Le délai maximal de cette étape a été atteint. Relancez.', { status: 504 });
      try {
        const r = await appelChat(body, { timeoutMs: Math.min(timeoutMs, reste), cle });
        formatRetenu.set(modele, format);
        if (!avecReflexion && reflexionPossible) reflexionRefusee.add(modele);
        return { ...r, format, reflexionActive: avecReflexion };
      } catch (e) {
        derniere = e;
        // Seules les erreurs 400/422 peuvent venir d'un paramètre non pris en charge.
        if (!(e instanceof AlbertError) || ![400, 422].includes(e.status)) throw e;
      }
    }
  }
  if (reflexionObligatoire && [400, 422].includes(derniere?.status)) {
    throw new AlbertError('Albert refuse les paramètres de réflexion requis. La critique n’a pas été effectuée avec un niveau inférieur.', { code: 'ALBERT_REASONING_REQUIRED' });
  }
  throw derniere;
}

/**
 * Demande un objet JSON à Albert, le valide avec zod et tente une réparation
 * unique si la première réponse est invalide.
 * effort : null (pas de raisonnement), 'low', 'medium' ou 'high'.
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
  budgetMs = timeoutMs * 2,
  effort = null,
  reflexionObligatoire = false,
  cle,
}) {
  const debut = Date.now();
  const echeance = debut + budgetMs;
  const messages = [
    { role: 'system', content: systeme },
    { role: 'user', content: utilisateur },
  ];
  const premier = await appelStructure({ modele, messages, temperature, maxTokens, nom, jsonSchema, timeoutMs, cle, effort, echeance, reflexionObligatoire });
  let verdict = valider(premier.contenu, schema);
  const meta = { format: premier.format, reflexion: premier.reflexionActive, modele: premier.modele };
  if (verdict.ok) return { donnees: verdict.donnees, reparation: false, ...meta };

  const reste = budgetMs - (Date.now() - debut);
  if (reste < 20000) {
    throw new AlbertError('La réponse d’Albert est incomplète et le temps manque pour la réparer. Relancez.', {
      status: 502,
      details: verdict.erreur,
    });
  }
  const tronque = premier.fin === 'length' ? ' Ta réponse a été coupée : sois plus concis.' : '';
  messages.push(
    { role: 'assistant', content: sansReflexion(premier.contenu).slice(0, 12000) },
    {
      role: 'user',
      content: `Ta réponse ne respecte pas le format demandé : ${verdict.erreur}.${tronque} Renvoie uniquement l'objet JSON corrigé et complet, sans aucun texte autour.`,
    }
  );
  const second = await appelStructure({
    modele,
    messages,
    temperature: Math.min(temperature, 0.3),
    maxTokens,
    nom,
    jsonSchema,
    timeoutMs: Math.min(timeoutMs, reste - 5000),
    cle,
    effort: reflexionObligatoire ? effort : null,
    reflexionObligatoire,
    echeance,
  });
  verdict = valider(second.contenu, schema);
  if (verdict.ok) return { donnees: verdict.donnees, reparation: true, ...meta };
  throw new AlbertError(
    'La réponse d’Albert ne respecte pas le format attendu, même après une seconde tentative. Relancez.',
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
  return sansReflexion(r.contenu).trim();
}
