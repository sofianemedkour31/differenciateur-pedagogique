// Structure commune des pages : bandeau, navigation, réglages, pied de page.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { BookCopy, FilePlus, LogOut, Settings } from 'lucide-react';
import { Alerte, Bouton, Champ, Dialogue } from './ui';
import { abonner } from '@/lib/notifier';
import { appelerApi } from '@/lib/client';
import { ecrireCleAlbert, lireCleAlbert } from '@/lib/reglages';

export function useEtatServeur() {
  const [etat, setEtat] = useState(null);
  useEffect(() => {
    appelerApi('/api/etat', { timeoutMs: 10000 })
      .then(setEtat)
      .catch(() => setEtat({ indisponible: true }));
  }, []);
  return etat;
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9 flex-none" aria-hidden>
      <rect x="3" y="5" width="16" height="22" rx="1.5" fill="#fff" stroke="var(--color-bleu)" strokeWidth="1.8" />
      <rect x="12" y="2.5" width="16" height="22" rx="1.5" fill="var(--color-bleu)" />
      <path d="M15.5 9h9M15.5 13h9M15.5 17h6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M6 12h4M6 16h4M6 20h4" stroke="var(--color-bleu)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Notifications() {
  const [liste, setListe] = useState([]);
  useEffect(
    () =>
      abonner((n) => {
        setListe((l) => [...l, n]);
        setTimeout(() => setListe((l) => l.filter((x) => x.id !== n.id)), 4500);
      }),
    []
  );
  return (
    <div className="pas-imprime fixed right-4 top-4 z-[60] grid w-[min(380px,calc(100vw-2rem))] gap-2" aria-live="polite">
      {liste.map((n) => (
        <Alerte key={n.id} type={n.type} className="bg-white shadow-lg">
          {n.texte}
        </Alerte>
      ))}
    </div>
  );
}

function DialogueReglages({ etat, onFermer }) {
  const [cle, setCle] = useState(lireCleAlbert());
  const [visible, setVisible] = useState(false);
  const enregistrer = () => {
    ecrireCleAlbert(cle);
    onFermer();
  };
  return (
    <Dialogue
      titre="Réglages"
      onFermer={onFermer}
      pied={
        <>
          <Bouton onClick={onFermer}>Annuler</Bouton>
          <Bouton variante="principal" onClick={enregistrer}>
            Enregistrer les réglages
          </Bouton>
        </>
      }
    >
      <div className="grid gap-4">
        <Champ
          label="Ma clé Albert (facultatif)"
          aide="Utile si aucune clé n’est configurée sur le serveur, ou pour utiliser votre propre quota. La clé reste dans ce navigateur ; elle accompagne seulement vos demandes envoyées à Albert."
        >
          {(id) => (
            <div className="flex gap-2">
              <input
                id={id}
                type={visible ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                className="saisie font-mono text-sm"
                value={cle}
                onChange={(e) => setCle(e.target.value)}
                placeholder="Collez votre jeton Albert"
              />
              <Bouton taille="petit" variante="discret" onClick={() => setVisible((v) => !v)}>
                {visible ? 'Masquer' : 'Afficher'}
              </Bouton>
            </div>
          )}
        </Champ>
        {etat && !etat.indisponible && (
          <Alerte type={etat.cleServeur || cle ? 'ok' : 'attention'}>
            {etat.cleServeur
              ? 'Une clé Albert est configurée sur le serveur : votre clé personnelle n’est pas obligatoire.'
              : 'Aucune clé Albert n’est configurée sur le serveur : saisissez la vôtre pour générer des fiches.'}
          </Alerte>
        )}
        <p className="text-sm text-gris">
          Pour obtenir une clé :{' '}
          <a
            className="font-semibold text-bleu underline"
            href="https://guides.ia.numerique.gouv.fr/albert-api/prise-en-main/quickstart"
            target="_blank"
            rel="noreferrer"
          >
            guide de prise en main d’Albert API
          </a>
          .
        </p>
      </div>
    </Dialogue>
  );
}

export default function Coque({ children, apres }) {
  const { pathname } = useRouter();
  const etat = useEtatServeur();
  const [reglages, setReglages] = useState(false);

  const seDeconnecter = async () => {
    await appelerApi('/api/acces', { method: 'DELETE' }).catch(() => {});
    window.location.href = '/acces';
  };

  return (
    <>
      <div className="coque-app flex min-h-screen flex-col">
        <header className="bandeau">
          <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-x-8 gap-y-1 px-5">
            <Link href="/" className="flex items-center gap-3 py-3">
              <Logo />
              <span>
                <span className="block text-[1.15rem] font-bold leading-tight">Différenciateur pédagogique</span>
                <span className="block text-[0.82rem] text-gris">Fiches A5 différenciées en étude de la langue</span>
              </span>
            </Link>
            <nav className="flex gap-6" aria-label="Navigation principale">
              <Link href="/" className="nav-lien" aria-current={pathname === '/' ? 'page' : undefined}>
                <FilePlus className="h-4 w-4" aria-hidden /> Créer des fiches
              </Link>
              <Link
                href="/bibliotheque"
                className="nav-lien"
                aria-current={pathname === '/bibliotheque' ? 'page' : undefined}
              >
                <BookCopy className="h-4 w-4" aria-hidden /> Ma bibliothèque
              </Link>
            </nav>
            <div className="ml-auto flex items-center gap-1">
              <Bouton variante="discret" taille="petit" icone={Settings} onClick={() => setReglages(true)}>
                Réglages
              </Bouton>
              {etat?.acces && (
                <Bouton variante="discret" taille="petit" icone={LogOut} onClick={seDeconnecter}>
                  Se déconnecter
                </Bouton>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1680px] flex-1 px-5 py-6">{children}</main>

        <footer className="border-t border-filet bg-white">
          <div className="mx-auto flex max-w-[1680px] flex-wrap gap-x-6 gap-y-1 px-5 py-3 text-[0.82rem] text-gris">
            <span>Génération : Albert API, l’IA de l’État hébergée en France.</span>
            {etat?.modeles && (
              <span>
                Modèles : {etat.modeles.raisonnement} pour l’analyse et la critique, {etat.modeles.generation} pour la
                rédaction, {etat.modeles.relecture} pour l’orthographe.
              </span>
            )}
            <span>Vos fiches sont enregistrées dans ce navigateur uniquement.</span>
          </div>
        </footer>
      </div>
      {apres}
      <Notifications />
      {reglages && <DialogueReglages etat={etat} onFermer={() => setReglages(false)} />}
    </>
  );
}
