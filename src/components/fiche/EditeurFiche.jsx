// Éditeur structuré d'une fiche : chaque champ généré reste modifiable.
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { BoutonIcone, Bouton, ZoneAuto } from '../ui';
import { Picto } from './Pictogrammes';
import { ACTIONS, BLOOM } from '@/lib/pedagogie';
import { cleChamp, uid } from '@/lib/projet';

function Section({ titre, aide, children, action }) {
  return (
    <section className="border-t border-filet-clair px-5 py-4 first:border-t-0">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-[0.95rem] font-bold">{titre}</h3>
        {action}
      </div>
      {aide && <p className="-mt-1 mb-2 text-[0.82rem] text-gris">{aide}</p>}
      {children}
    </section>
  );
}

function ChampFiche({ libelle, cle, signales, valeur, onChange, placeholder, multiligne = true, className = '' }) {
  const id = `champ-${cle}`;
  const classe = `saisie-fiche ${signales ? 'saisie-fiche--signalee' : ''} ${className}`;
  return (
    <div>
      {libelle && (
        <label htmlFor={id} className="mb-0.5 flex items-center gap-2 px-[0.45rem] text-[0.78rem] font-semibold text-gris">
          {libelle}
          {signales > 0 && <span className="pastille pastille--attention">{signales} à vérifier</span>}
        </label>
      )}
      {multiligne ? (
        <ZoneAuto id={id} value={valeur} onChange={onChange} className={classe} placeholder={placeholder} />
      ) : (
        <input id={id} value={valeur ?? ''} onChange={(e) => onChange(e.target.value)} className={classe} placeholder={placeholder} />
      )}
    </div>
  );
}

const deplacer = (liste, index, sens) => {
  const cible = index + sens;
  if (cible < 0 || cible >= liste.length) return liste;
  const copie = [...liste];
  [copie[index], copie[cible]] = [copie[cible], copie[index]];
  return copie;
};

export default function EditeurFiche({ fiche, parcours: p, onChange, signales = {} }) {
  const maj = (champ, valeur) => onChange({ ...fiche, [champ]: valeur });
  const nb = (ref) => signales[cleChamp({ p, ...ref })] || 0;
  const champ = (ref, props) => (
    <ChampFiche cle={cleChamp({ p, ...ref })} signales={nb(ref)} {...props} />
  );

  const majEtape = (u, cle, valeur) => maj('consigne', fiche.consigne.map((e) => (e.uid === u ? { ...e, [cle]: valeur } : e)));
  const majItem = (u, cle, valeur) => maj('items', fiche.items.map((it) => (it.uid === u ? { ...it, [cle]: valeur } : it)));

  return (
    <div className="panneau">
      <Section titre="Titre et objectif">
        <div className="grid gap-2">
          {champ({ c: 'titre' }, { libelle: 'Titre', valeur: fiche.titre, onChange: (v) => maj('titre', v), multiligne: false, className: 'font-bold text-[1.05rem]' })}
          {champ({ c: 'objectif' }, { libelle: 'Objectif pour l’élève', valeur: fiche.objectif, onChange: (v) => maj('objectif', v) })}
        </div>
      </Section>

      <Section titre="Je me rappelle" aide="Laissez vide pour ne pas afficher d’encadré de rappel.">
        {champ({ c: 'rappel' }, { valeur: fiche.rappel, onChange: (v) => maj('rappel', v), placeholder: 'Aucun rappel sur la fiche' })}
      </Section>

      <Section
        titre="Exemple résolu"
        action={
          fiche.exemple ? (
            <Bouton variante="discret" taille="petit" icone={Trash2} onClick={() => maj('exemple', null)}>
              Retirer
            </Bouton>
          ) : (
            <Bouton variante="discret" taille="petit" icone={Plus} onClick={() => maj('exemple', { enonce: '', reponse: '' })}>
              Ajouter un exemple
            </Bouton>
          )
        }
      >
        {fiche.exemple ? (
          <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
            {champ({ c: 'exemple', k: 'enonce' }, { libelle: 'Énoncé', valeur: fiche.exemple.enonce, onChange: (v) => maj('exemple', { ...fiche.exemple, enonce: v }) })}
            {champ({ c: 'exemple', k: 'reponse' }, { libelle: 'Réponse', valeur: fiche.exemple.reponse, onChange: (v) => maj('exemple', { ...fiche.exemple, reponse: v }) })}
          </div>
        ) : (
          <p className="px-[0.45rem] text-[0.88rem] text-gris">Pas d’exemple sur cette fiche.</p>
        )}
      </Section>

      <Section
        titre="Consigne"
        aide="Une étape par geste. Le pictogramme s’imprime devant chaque étape."
        action={
          fiche.consigne.length < 5 && (
            <Bouton variante="discret" taille="petit" icone={Plus} onClick={() => maj('consigne', [...fiche.consigne, { uid: uid(), action: 'ecrire', texte: '' }])}>
              Ajouter une étape
            </Bouton>
          )
        }
      >
        <ol className="grid gap-2">
          {fiche.consigne.map((etape, n) => (
            <li key={etape.uid} className="grid grid-cols-[auto_1fr_auto] items-start gap-2">
              <div className="flex items-center gap-1.5 pt-0.5">
                <Picto action={etape.action} className="h-6 w-6 text-encre" />
                <select
                  aria-label={`Pictogramme de l’étape ${n + 1}`}
                  className="saisie saisie--compacte w-[8.5rem]"
                  value={etape.action}
                  onChange={(e) => majEtape(etape.uid, 'action', e.target.value)}
                >
                  {Object.entries(ACTIONS).map(([id, nom]) => (
                    <option key={id} value={id}>
                      {nom}
                    </option>
                  ))}
                </select>
              </div>
              {champ({ c: 'consigne', uid: etape.uid, k: 'texte' }, { valeur: etape.texte, onChange: (v) => majEtape(etape.uid, 'texte', v), placeholder: `Étape ${n + 1}` })}
              <div className="flex">
                <BoutonIcone icone={ArrowUp} libelle="Monter l’étape" disabled={n === 0} onClick={() => maj('consigne', deplacer(fiche.consigne, n, -1))} />
                <BoutonIcone icone={Trash2} libelle="Supprimer l’étape" disabled={fiche.consigne.length === 1} onClick={() => maj('consigne', fiche.consigne.filter((e) => e.uid !== etape.uid))} />
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section titre={`Items (${fiche.items.length})`}>
        <ol className="grid gap-3">
          {fiche.items.map((item, n) => (
            <li key={item.uid} className="rounded border border-filet-clair">
              <div className="flex flex-wrap items-center gap-2 border-b border-filet-clair bg-[#f8f9fb] px-3 py-1.5">
                <span className="font-bold tabular-nums">Item {n + 1}</span>
                <label className="ml-2 flex items-center gap-1.5 text-[0.82rem] text-gris">
                  Niveau visé
                  <select
                    className="saisie saisie--compacte w-[9.5rem]"
                    value={item.bloom}
                    onChange={(e) => majItem(item.uid, 'bloom', Number(e.target.value))}
                  >
                    {BLOOM.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id}. {b.nom}
                      </option>
                    ))}
                  </select>
                </label>
                {item.bloom_verifie && Number(item.bloom_verifie) !== Number(item.bloom) && (
                  <span className="pastille pastille--attention" title="Niveau estimé par la critique croisée">
                    estimé : {BLOOM.find((x) => x.id === Number(item.bloom_verifie))?.nom}
                  </span>
                )}
                <div className="ml-auto flex">
                  <BoutonIcone icone={ArrowUp} libelle="Monter l’item" disabled={n === 0} onClick={() => maj('items', deplacer(fiche.items, n, -1))} />
                  <BoutonIcone icone={ArrowDown} libelle="Descendre l’item" disabled={n === fiche.items.length - 1} onClick={() => maj('items', deplacer(fiche.items, n, 1))} />
                  <BoutonIcone icone={Trash2} libelle="Supprimer l’item" disabled={fiche.items.length === 1} onClick={() => maj('items', fiche.items.filter((it) => it.uid !== item.uid))} />
                </div>
              </div>
              <div className="grid gap-1.5 p-2">
                {champ({ c: 'items', uid: item.uid, k: 'enonce' }, { libelle: 'Énoncé (« …… » pour la zone à compléter)', valeur: item.enonce, onChange: (v) => majItem(item.uid, 'enonce', v) })}
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {champ({ c: 'items', uid: item.uid, k: 'reponse' }, { libelle: 'Réponse attendue (corrigé)', valeur: item.reponse, onChange: (v) => majItem(item.uid, 'reponse', v) })}
                  {champ({ c: 'items', uid: item.uid, k: 'coup_de_pouce' }, { libelle: 'Coup de pouce', valeur: item.coup_de_pouce, onChange: (v) => majItem(item.uid, 'coup_de_pouce', v), placeholder: 'Aucun' })}
                </div>
              </div>
            </li>
          ))}
        </ol>
        {fiche.items.length < 10 && (
          <Bouton
            className="mt-3 w-full border-dashed"
            taille="petit"
            icone={Plus}
            onClick={() => maj('items', [...fiche.items, { uid: uid(), enonce: '', reponse: '', coup_de_pouce: '', bloom: 3 }])}
          >
            Ajouter un item
          </Bouton>
        )}
      </Section>

      <Section
        titre="Production écrite"
        action={
          fiche.production ? (
            <Bouton variante="discret" taille="petit" icone={Trash2} onClick={() => maj('production', null)}>
              Retirer
            </Bouton>
          ) : (
            <Bouton variante="discret" taille="petit" icone={Plus} onClick={() => maj('production', { consigne: '', lignes: 3 })}>
              Ajouter une production
            </Bouton>
          )
        }
      >
        {fiche.production ? (
          <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
            {champ({ c: 'production', k: 'consigne' }, { libelle: 'Consigne d’écriture', valeur: fiche.production.consigne, onChange: (v) => maj('production', { ...fiche.production, consigne: v }) })}
            <label className="text-[0.78rem] font-semibold text-gris">
              Lignes Seyès
              <input
                type="number"
                min={1}
                max={10}
                className="saisie saisie--compacte mt-1"
                value={fiche.production.lignes}
                onChange={(e) => maj('production', { ...fiche.production, lignes: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })}
              />
            </label>
          </div>
        ) : (
          <p className="px-[0.45rem] text-[0.88rem] text-gris">Pas de production écrite sur cette fiche.</p>
        )}
      </Section>

      <Section
        titre="J’ai réussi si…"
        action={
          fiche.criteres.length < 4 && (
            <Bouton variante="discret" taille="petit" icone={Plus} onClick={() => maj('criteres', [...fiche.criteres, ''])}>
              Ajouter un critère
            </Bouton>
          )
        }
      >
        <ul className="grid gap-1.5">
          {fiche.criteres.map((critere, n) => (
            <li key={n} className="grid grid-cols-[1fr_auto] items-start gap-2">
              {champ({ c: 'criteres', i: n }, { valeur: critere, onChange: (v) => maj('criteres', fiche.criteres.map((x, i) => (i === n ? v : x))), placeholder: 'J’ai…' })}
              <BoutonIcone icone={Trash2} libelle="Supprimer le critère" disabled={fiche.criteres.length === 1} onClick={() => maj('criteres', fiche.criteres.filter((_, i) => i !== n))} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
