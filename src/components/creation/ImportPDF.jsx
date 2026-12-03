import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Crop, ScanText } from 'lucide-react';
import { Alerte, Bouton, Dialogue } from '../ui';
import { chargerLecteurPDF, messageErreurPDF, TAILLE_PDF_MAX } from '@/lib/pdf';
import { cadrerAuClavier, deplacerCadre, imageCadree, rectangleEntre, redimensionnerCadre } from '@/lib/cadrage';
import { appelerApi } from '@/lib/client';

const COINS = { hg: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
  hd: 'right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
  bg: 'left-0 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize',
  bd: 'right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize' };

export default function ImportPDF({ fichier, onFermer, onTexte }) {
  const [pdf, setPdf] = useState(null);
  const [page, setPage] = useState(1);
  const [etape, setEtape] = useState(1);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [image, setImage] = useState(null);
  const [cadre, setCadre] = useState(null);
  const [extrait, setExtrait] = useState('');
  const [lecture, setLecture] = useState(false);
  const source = useRef(null);
  const geste = useRef(null);
  const requete = useRef(null);
  const actif = useRef(true);

  useEffect(() => {
    actif.current = true;
    return () => { actif.current = false; requete.current?.abort(); };
  }, []);

  useEffect(() => {
    let annule = false;
    let tache;
    const ouvrir = async () => {
      try {
        if (fichier.size > TAILLE_PDF_MAX) throw new Error('Choisissez un PDF de 30 Mo au maximum.');
        const lecteur = await chargerLecteurPDF();
        const data = new Uint8Array(await fichier.arrayBuffer());
        if (annule) return;
        tache = lecteur.getDocument({ data, ...lecteur.options });
        const document = await tache.promise;
        if (!annule) setPdf(document);
      } catch (e) {
        if (!annule) {
          setErreur(fichier.size > TAILLE_PDF_MAX ? e.message : messageErreurPDF(e));
          setChargement(false);
        }
      }
    };
    ouvrir();
    return () => { annule = true; tache?.destroy().catch(() => {}); };
  }, [fichier]);

  useEffect(() => {
    if (!pdf) return;
    let annule = false;
    let rendu;
    let pagePdf;
    setChargement(true);
    setErreur('');
    setImage(null);
    setCadre(null);
    setExtrait('');
    source.current = null;
    const afficher = async () => {
      try {
        pagePdf = await pdf.getPage(page);
        if (annule) return;
        const taille = pagePdf.getViewport({ scale: 1 });
        const scale = Math.min(3, 2800 / Math.max(taille.width, taille.height));
        const viewport = pagePdf.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        rendu = pagePdf.render({ canvas, viewport, background: '#fff' });
        await rendu.promise;
        if (annule) return;
        source.current = canvas;
        setImage({ url: canvas.toDataURL('image/png'), largeur: canvas.width, hauteur: canvas.height });
      } catch (e) {
        if (!annule) setErreur(messageErreurPDF(e));
      } finally {
        if (!annule) setChargement(false);
      }
    };
    afficher();
    return () => { annule = true; rendu?.cancel(); pagePdf?.cleanup(); };
  }, [pdf, page]);

  const zoneValide = Boolean(cadre && source.current && cadre.w * source.current.width >= 24 && cadre.h * source.current.height >= 24);
  useEffect(() => {
    if (!zoneValide || !source.current) { setExtrait(''); return; }
    const t = setTimeout(() => setExtrait(imageCadree(source.current, cadre)), 120);
    return () => clearTimeout(t);
  }, [cadre, image, zoneValide]);

  const point = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)) };
  };
  const commencer = (e) => {
    if (etape !== 2 || lecture || e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const position = point(e);
    const mode = e.target.dataset.coin || (e.target.dataset.deplacer ? 'deplacer' : 'dessiner');
    geste.current = { mode, position, cadre };
    if (mode === 'dessiner') setCadre(rectangleEntre(position, position));
  };
  const deplacer = (e) => {
    const g = geste.current;
    if (!g) return;
    const position = point(e);
    setCadre(g.mode === 'dessiner' ? rectangleEntre(g.position, position)
      : g.mode === 'deplacer' ? deplacerCadre(g.cadre, position.x - g.position.x, position.y - g.position.y)
      : redimensionnerCadre(g.cadre, g.mode, position));
  };
  const terminer = (e) => { deplacer(e); geste.current = null; };

  const lire = async () => {
    if (!zoneValide || lecture) return;
    setLecture(true);
    setErreur('');
    requete.current = new AbortController();
    try {
      const image = imageCadree(source.current, cadre);
      const { texte } = await appelerApi('/api/ocr', { method: 'POST', body: { image }, signal: requete.current.signal });
      if (actif.current) onTexte(texte);
    } catch (e) {
      if (actif.current && !requete.current.signal.aborted) setErreur(e.message);
    } finally {
      if (actif.current) setLecture(false);
    }
  };

  return createPortal(
    <Dialogue titre="Importer un exercice depuis un PDF" largeur="max-w-3xl" onFermer={onFermer} pied={
      <>
        <Bouton onClick={onFermer}>Annuler</Bouton>
        {etape === 1 ? <Bouton variante="principal" icone={Crop} disabled={!image || chargement} onClick={() => setEtape(2)}>Cadrer l’exercice</Bouton>
          : <Bouton variante="principal" icone={ScanText} chargement={lecture} disabled={!zoneValide || chargement} onClick={lire}>
              {lecture ? 'Lecture de l’exercice…' : 'Lire l’exercice cadré'}
            </Bouton>}
      </>
    }>
      <div className="grid min-w-0 grid-cols-1 gap-4">
        <ol className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9rem]" aria-label="Étapes d’import du PDF">
          <li aria-current={etape === 1 ? 'step' : undefined} className={etape === 1 ? 'font-bold text-bleu' : 'text-gris'}>1. Choisir la page</li>
          <li aria-current={etape === 2 ? 'step' : undefined} className={etape === 2 ? 'font-bold text-bleu' : 'text-gris'}>2. Cadrer l’exercice</li>
        </ol>
        <p className="break-all text-[0.84rem] text-gris">{fichier.name}</p>
        {pdf && (
          <div className="flex flex-wrap items-center gap-2">
            {etape === 1 ? <>
              <Bouton taille="petit" icone={ChevronLeft} aria-label="Page précédente" disabled={page === 1 || chargement} onClick={() => setPage((p) => p - 1)} />
              <label className="flex items-center gap-2 text-[0.9rem]">
                Page
                <select aria-label="Page du PDF" className="saisie w-20" value={page} disabled={chargement} onChange={(e) => setPage(Number(e.target.value))}>
                  {Array.from({ length: pdf.numPages }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                </select>
                sur {pdf.numPages}
              </label>
              <Bouton taille="petit" icone={ChevronRight} aria-label="Page suivante" disabled={page === pdf.numPages || chargement} onClick={() => setPage((p) => p + 1)} />
            </> : <>
              <span className="font-semibold">Page {page} sur {pdf.numPages}</span>
              <Bouton taille="petit" disabled={lecture} onClick={() => { setEtape(1); setCadre(null); setErreur(''); }}>Changer de page</Bouton>
              <Bouton taille="petit" disabled={lecture || !cadre} onClick={() => setCadre(null)}>Recommencer le cadrage</Bouton>
            </>}
          </div>
        )}
        {etape === 2 && <p id="aide-cadrage-pdf" className="text-[0.9rem] text-gris">Tracez un rectangle autour de l’exercice, consigne comprise. Déplacez le cadre ou ajustez ses coins. Au clavier : flèches pour déplacer, Maj + flèches pour redimensionner.</p>}
        {chargement && <p role="status" className="py-8 text-center text-gris">Chargement de la page…</p>}
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        {image && !chargement && (
          <div className="min-w-0 rounded border border-filet bg-bureau p-2">
            <div className={`relative mx-auto w-fit max-w-full overflow-hidden bg-white ${etape === 2 ? 'cursor-crosshair' : ''}`}
              role="group" aria-label={`Page ${page} : zone de cadrage`} aria-describedby={etape === 2 ? 'aide-cadrage-pdf' : undefined}
              tabIndex={etape === 2 ? 0 : undefined} style={{ touchAction: etape === 2 ? 'none' : 'auto' }}
              onPointerDown={commencer} onPointerMove={deplacer} onPointerUp={terminer}
              onPointerCancel={() => { geste.current = null; }} onLostPointerCapture={() => { geste.current = null; }}
              onKeyDown={(e) => {
                if (etape !== 2 || lecture || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
                e.preventDefault();
                setCadre((c) => cadrerAuClavier(c ?? { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }, e.key, e.shiftKey));
              }}>
              <img src={image.url} alt={`Aperçu de la page ${page} du PDF`} width={image.largeur} height={image.hauteur}
                draggable={false} className="pointer-events-none block h-auto max-h-[55vh] w-auto max-w-full select-none" />
              {etape === 2 && cadre && <div data-deplacer="oui" aria-label="Exercice sélectionné" className="absolute border-2 border-bleu bg-bleu/5 cursor-move"
                style={{ left: `${cadre.x * 100}%`, top: `${cadre.y * 100}%`, width: `${cadre.w * 100}%`, height: `${cadre.h * 100}%`, boxShadow: '0 0 0 9999px rgba(28,35,64,.4)' }}>
                {Object.entries(COINS).map(([coin, classe]) => <span key={coin} data-coin={coin} aria-hidden className={`absolute h-4 w-4 border-2 border-bleu bg-white ${classe}`} />)}
              </div>}
            </div>
          </div>
        )}
        {etape === 2 && !cadre && <p className="text-[0.85rem] text-gris">Aucune zone sélectionnée. Tracez le cadre avec la souris ou le doigt, ou utilisez les flèches au clavier dans l’aperçu.</p>}
        {extrait && etape === 2 && <div className="min-w-0">
          <h3 className="champ__label">Exercice cadré</h3>
          <img src={extrait} alt="Aperçu de l’exercice cadré, seul contenu envoyé à l’OCR" className="max-h-64 max-w-full rounded border border-filet bg-white" />
        </div>}
        <p className="text-[0.8rem] text-gris">Le PDF reste dans ce navigateur. Seule l’image cadrée est envoyée à Albert. Le texte reconnu remplacera l’exercice de départ ; relisez-le avant de générer.</p>
      </div>
    </Dialogue>, document.body
  );
}
