// Onglet « Points à vérifier » : contrôles automatiques et signalements de relecture.
import { Check, Eye, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { Alerte, Bouton } from '../ui';
import { SymboleParcours } from '../fiche/Pictogrammes';
import { ORDRE_DOCUMENTS, infoDocument } from '@/lib/pedagogie';
import { analyserCle, libelleChamp, lireChamp } from '@/lib/projet';

const TYPES = {
  orthographe: 'Orthographe',
  grammaire: 'Grammaire',
  reponse: 'Réponse à vérifier',
  ambiguite: 'Ambiguïté',
  consigne: 'Consigne',
  niveau: 'Niveau de langue',
};
const SOURCES = { verification: 'Vérification des réponses', orthographe: 'Relecture orthographique', albert: 'Relecture Albert', grammalecte: 'Grammalecte' };

export function peutAppliquer(projet, s) {
  if (!s.extrait || !s.suggestion) return false;
  const ref = analyserCle(s.cle);
  const texte = lireChamp(projet.fiches[ref.p], ref);
  return typeof texte === 'string' && texte.includes(s.extrait);
}

export default function PanneauVerification({ projet, controles, relecture, onRelire, onAppliquer, onIgnorer, onVoir }) {
  const ouverts = (projet.signalements ?? []).filter((s) => s.statut === 'ouvert');
  const traites = (projet.signalements ?? []).length - ouverts.length;

  return (
    <div className="grid gap-5">
      <div className="panneau px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[1.05rem] font-bold">Relecture</h2>
            <p className="text-[0.86rem] text-gris">
              Deux modèles relisent les fiches sans les modifier : l’un vérifie les réponses, l’autre l’orthographe. Vous décidez de chaque correction.
            </p>
          </div>
          <Bouton taille="petit" icone={RefreshCw} chargement={relecture.statut === 'chargement'} onClick={onRelire}>
            {relecture.statut === 'chargement' ? 'Relecture en cours…' : 'Relire à nouveau'}
          </Bouton>
        </div>
        {relecture.statut === 'ok' && (
          <p className="mt-3 text-[0.84rem] text-gris">
            Dernière relecture :{' '}
            {[
              relecture.sources?.verification && 'vérification des réponses',
              relecture.sources?.orthographe && 'orthographe',
              relecture.sources?.grammalecte && 'Grammalecte',
            ]
              .filter(Boolean)
              .join(', ') || 'aucune source disponible'}
            . {traites > 0 && `${traites} point(s) déjà traité(s).`}
          </p>
        )}
        {relecture.avertissements?.map((a) => (
          <Alerte key={a} type="attention" className="mt-3">
            {a}
          </Alerte>
        ))}
        {relecture.statut === 'erreur' && (
          <Alerte type="erreur" className="mt-3">
            {relecture.message}
          </Alerte>
        )}
      </div>

      {controles.length > 0 && (
        <section className="panneau">
          <h3 className="border-b border-filet px-5 py-3 font-bold">Contrôles automatiques ({controles.length})</h3>
          <ul className="divide-y divide-filet-clair">
            {controles.map((c, n) => (
              <li key={n} className="flex items-start gap-3 px-5 py-3 text-[0.92rem]">
                <SymboleParcours forme={infoDocument(c.parcours)?.symbole} className="mt-1.5 h-2.5 w-2.5 flex-none text-gris" />
                <span className="flex-1">{c.message}</span>
                {c.cle && (
                  <Bouton taille="petit" variante="discret" icone={Eye} onClick={() => onVoir(c.cle)}>
                    Voir
                  </Bouton>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {ORDRE_DOCUMENTS.map(infoDocument).map((p) => {
        const liste = ouverts.filter((s) => s.parcours === p.id);
        if (!liste.length) return null;
        return (
          <section key={p.id} className="panneau">
            <h3 className="flex items-center gap-2 border-b border-filet px-5 py-3 font-bold">
              {p.symbole && <SymboleParcours forme={p.symbole} className="h-3 w-3" />}
              {p.id === 'positionnement' ? p.nom : `Parcours ${p.nom}`} ({liste.length})
            </h3>
            <ul className="divide-y divide-filet-clair">
              {liste.map((s) => (
                <li key={s.id} className="grid gap-2 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-[0.84rem]">
                    <span className="pastille pastille--attention">{TYPES[s.type] ?? s.type}</span>
                    <span className="font-semibold">{libelleChamp(projet, s.cle)}</span>
                    <span className="text-gris">{SOURCES[s.source] ?? s.source}</span>
                  </div>
                  {s.explication && <p className="text-[0.92rem]">{s.explication}</p>}
                  {s.extrait && (
                    <p className="text-[0.92rem]">
                      <del className="decoration-erreur">{s.extrait}</del>
                      {s.suggestion && (
                        <>
                          {' '}
                          remplacé par <ins className="font-semibold no-underline text-ok">{s.suggestion}</ins>
                        </>
                      )}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {peutAppliquer(projet, s) && (
                      <Bouton taille="petit" variante="principal" icone={Check} onClick={() => onAppliquer(s)}>
                        Appliquer
                      </Bouton>
                    )}
                    <Bouton taille="petit" icone={Eye} onClick={() => onVoir(s.cle)}>
                      Voir le champ
                    </Bouton>
                    <Bouton taille="petit" variante="discret" icone={X} onClick={() => onIgnorer(s)}>
                      Ignorer
                    </Bouton>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {relecture.statut === 'chargement' && (
        <p className="flex items-center gap-2 text-gris">
          <LoaderCircle className="tourne h-4 w-4" aria-hidden /> Relecture des fiches…
        </p>
      )}
      {relecture.statut !== 'chargement' && ouverts.length === 0 && controles.length === 0 && (
        <Alerte type="ok">Aucun point à vérifier pour l’instant. Relisez tout de même les réponses attendues avant d’imprimer.</Alerte>
      )}
    </div>
  );
}
