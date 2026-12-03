// Chargé uniquement dans le navigateur, à l’ouverture d’un PDF.
export const TAILLE_PDF_MAX = 30 * 1024 * 1024;

export async function chargerLecteurPDF() {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const base = `/pdfjs/${pdfjs.version}/`;
  pdfjs.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
  return {
    getDocument: pdfjs.getDocument,
    options: { cMapUrl: `${base}cmaps/`, cMapPacked: true, standardFontDataUrl: `${base}standard_fonts/`,
      wasmUrl: `${base}wasm/`, iccUrl: `${base}iccs/`, isEvalSupported: false, disableWorkerRendering: true },
  };
}

export function messageErreurPDF(erreur) {
  if (erreur?.name === 'PasswordException') return 'Ce PDF est protégé par un mot de passe. Importez une copie déverrouillée.';
  return 'Impossible de lire ce PDF. Vérifiez le fichier ou essayez une autre copie.';
}
