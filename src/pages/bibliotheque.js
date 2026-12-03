// Page « Ma bibliothèque » : fiches enregistrées dans ce navigateur.
import { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Copy, Download, FolderDown, FolderUp, Search, Star, Trash2 } from 'lucide-react';
import Coque from '@/components/Coque';
import { Alerte, Bouton } from '@/components/ui';
import { SymboleParcours } from '@/components/fiche/Pictogrammes';
import { PARCOURS } from '@/lib/pedagogie';
import {
  chargerFiche,
  dupliquerFiche,
  exporterBibliotheque,
  exporterFiche,
  basculerReference,
  importerDonnees,
  listerFiches,
  supprimerFiche,
} from '@/lib/stockage';
import { slug, telechargerJSON } from '@/lib/client';
import { notifier } from '@/lib/notifier';

const dateCourte = (iso) =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export default function Bibliotheque() {
  const [fiches, setFiches] = useState(null);
  const [recherche, setRecherche] = useState('');
  const [aSupprimer, setASupprimer] = useState(null);
  const fichier = useRef(null);

  const rafraichir = () => setFiches(listerFiches());
  useEffect(rafraichir, []);

  const filtrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!fiches || !q) return fiches;
    return fiches.filter((f) => `${f.titre} ${f.notion} ${f.niveau}`.toLowerCase().includes(q));
  }, [fiches, recherche]);

  const importer = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const n = importerDonnees(JSON.parse(await f.text()));
      rafraichir();
      notifier(n > 1 ? `${n} fiches importées.` : 'Fiche importée.', 'ok');
    } catch (err) {
      notifier(err instanceof SyntaxError ? 'Ce fichier n’est pas un fichier JSON valide.' : err.message, 'erreur');
    }
  };

  const supprimer = (id) => {
    supprimerFiche(id);
    setASupprimer(null);
    rafraichir();
    notifier('Fiche supprimée de la bibliothèque.', 'ok');
  };

  return (
    <Coque>
      <Head>
        <title>Ma bibliothèque – Différenciateur pédagogique</title>
      </Head>
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Ma bibliothèque</h1>
            <p className="mt-1 max-w-2xl text-gris">
              Les séances sont enregistrées dans ce navigateur, sur cet ordinateur. Pour les garder en sécurité ou les
              transmettre à un collègue, exportez-les en fichier JSON. Marquez vos meilleures fiches comme modèles :
              elles guideront les prochaines générations sur des notions proches.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fichier} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} onChange={importer} />
            <Bouton icone={FolderUp} onClick={() => fichier.current?.click()}>
              Importer un fichier
            </Bouton>
            <Bouton
              icone={FolderDown}
              disabled={!fiches?.length}
              onClick={() => telechargerJSON(exporterBibliotheque(), `bibliotheque-differenciateur-${new Date().toISOString().slice(0, 10)}.json`)}
            >
              Sauvegarder toute la bibliothèque
            </Bouton>
          </div>
        </div>

        {fiches?.length > 0 && (
          <label className="relative mb-4 block max-w-md">
            <span className="sr-only">Rechercher une fiche</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gris" aria-hidden />
            <input
              className="saisie pl-9"
              placeholder="Rechercher par titre, notion ou classe"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
          </label>
        )}

        {fiches && fiches.length === 0 && (
          <div className="panneau px-6 py-10 text-center">
            <h2 className="text-lg font-bold">Aucune fiche enregistrée</h2>
            <p className="mx-auto mt-2 max-w-md text-gris">
              Créez des fiches puis cliquez sur « Enregistrer ». Vous pouvez aussi importer un fichier reçu d’un
              collègue.
            </p>
            <Link href="/" className="bouton bouton--principal mt-5">
              Créer des fiches
            </Link>
          </div>
        )}

        {filtrees?.length === 0 && fiches?.length > 0 && <Alerte>Aucune fiche ne correspond à « {recherche} ».</Alerte>}

        {filtrees?.length > 0 && (
          <ul className="panneau divide-y divide-filet">
            {filtrees.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
                <div className="min-w-[14rem] flex-1">
                  <Link href={`/?id=${f.id}`} className="text-[1.05rem] font-bold text-bleu hover:underline">
                    {f.titre}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.84rem] text-gris">
                    {f.niveau && <span className="pastille">{f.niveau}</span>}
                    {f.reference && <span className="pastille pastille--ok">Fiche de référence</span>}
                    {PARCOURS.filter((p) => f.documents?.includes(p.id)).map((p) => (
                      <span key={p.id} className="inline-flex items-center gap-1">
                        <SymboleParcours forme={p.symbole} className="h-2.5 w-2.5" />
                        {p.nom}
                      </span>
                    ))}
                    <span>Modifiée le {dateCourte(f.updated_at)}</span>
                  </div>
                </div>
                {aSupprimer === f.id ? (
                  <div className="flex items-center gap-2 text-[0.9rem]">
                    <span>Supprimer définitivement ?</span>
                    <Bouton taille="petit" variante="danger" onClick={() => supprimer(f.id)}>
                      Supprimer
                    </Bouton>
                    <Bouton taille="petit" variante="discret" onClick={() => setASupprimer(null)}>
                      Annuler
                    </Bouton>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    <Link href={`/?id=${f.id}`} className="bouton bouton--secondaire bouton--petit">
                      Ouvrir
                    </Link>
                    <Bouton
                      taille="petit"
                      variante="discret"
                      icone={Star}
                      aria-pressed={Boolean(f.reference)}
                      title="Une fiche de référence sert de modèle au rédacteur pour les notions proches."
                      onClick={() => {
                        const r = basculerReference(f.id);
                        rafraichir();
                        notifier(r ? 'Fiche marquée comme référence : elle servira de modèle.' : 'Fiche retirée des références.', 'ok');
                      }}
                    >
                      {f.reference ? 'Ne plus utiliser comme modèle' : 'Utiliser comme modèle'}
                    </Bouton>
                    <Bouton
                      taille="petit"
                      variante="discret"
                      icone={Copy}
                      onClick={() => {
                        dupliquerFiche(f.id);
                        rafraichir();
                      }}
                    >
                      Dupliquer
                    </Bouton>
                    <Bouton
                      taille="petit"
                      variante="discret"
                      icone={Download}
                      onClick={() => telechargerJSON(exporterFiche(chargerFiche(f.id)), `fiches-${slug(f.titre)}.json`)}
                    >
                      Exporter
                    </Bouton>
                    <Bouton taille="petit" variante="discret" icone={Trash2} onClick={() => setASupprimer(f.id)}>
                      Supprimer
                    </Bouton>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Coque>
  );
}
