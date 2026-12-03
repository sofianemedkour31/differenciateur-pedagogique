// Page de saisie du code d'accès (seulement si ACCESS_CODE est défini sur le serveur).
import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Alerte, Bouton, Champ } from '@/components/ui';
import { appelerApi } from '@/lib/client';
import { destinationInterne } from '@/lib/navigation';

export default function Acces() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const valider = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    setErreur('');
    try {
      await appelerApi('/api/acces', { method: 'POST', body: { code } });
      window.location.href = destinationInterne(router.query.suite);
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <Head>
        <title>Code d’accès – Différenciateur pédagogique</title>
      </Head>
      <form onSubmit={valider} className="panneau w-full max-w-sm border-t-4 border-t-bleu px-6 py-6">
        <h1 className="text-xl font-bold">Différenciateur pédagogique</h1>
        <p className="mt-1 text-[0.92rem] text-gris">Saisissez le code d’accès communiqué par votre collègue.</p>
        <Champ label="Code d’accès" className="mt-5">
          {(id) => (
            <input id={id} type="password" autoComplete="current-password" className="saisie" value={code} onChange={(e) => setCode(e.target.value)} required />
          )}
        </Champ>
        {erreur && (
          <Alerte type="erreur" className="mt-4">
            {erreur}
          </Alerte>
        )}
        <Bouton type="submit" variante="principal" className="mt-5 w-full" chargement={envoi}>
          Accéder à l’application
        </Bouton>
      </form>
    </main>
  );
}
