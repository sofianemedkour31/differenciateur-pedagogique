const borner = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

// Coordonnées relatives : le cadrage reste identique quand l’aperçu change de taille.
export function rectangleEntre(a, b) {
  const x = borner(Math.min(a.x, b.x));
  const y = borner(Math.min(a.y, b.y));
  return { x, y, w: borner(Math.max(a.x, b.x)) - x, h: borner(Math.max(a.y, b.y)) - y };
}

export function deplacerCadre(cadre, dx, dy) {
  return { ...cadre, x: borner(cadre.x + dx, 0, 1 - cadre.w), y: borner(cadre.y + dy, 0, 1 - cadre.h) };
}

export function redimensionnerCadre(cadre, coin, point) {
  const oppose = { x: coin.includes('g') ? cadre.x + cadre.w : cadre.x, y: coin.includes('h') ? cadre.y + cadre.h : cadre.y };
  return rectangleEntre(oppose, point);
}

export function cadrerAuClavier(cadre, touche, redimensionner = false) {
  const dx = touche === 'ArrowLeft' ? -0.01 : touche === 'ArrowRight' ? 0.01 : 0;
  const dy = touche === 'ArrowUp' ? -0.01 : touche === 'ArrowDown' ? 0.01 : 0;
  if (!redimensionner) return deplacerCadre(cadre, dx, dy);
  return { ...cadre, w: borner(cadre.w + dx, 0.01, 1 - cadre.x), h: borner(cadre.h + dy, 0.01, 1 - cadre.y) };
}

export function cadreEnPixels(cadre, largeur, hauteur) {
  const x = Math.min(largeur - 1, Math.floor(borner(cadre.x) * largeur));
  const y = Math.min(hauteur - 1, Math.floor(borner(cadre.y) * hauteur));
  return {
    x, y,
    w: Math.max(1, Math.min(largeur - x, Math.round(cadre.w * largeur))),
    h: Math.max(1, Math.min(hauteur - y, Math.round(cadre.h * hauteur))),
  };
}

/** Produit seulement l’image de la zone sélectionnée, jamais celle du PDF entier. */
export function imageCadree(source, cadre, max = 1800) {
  const zone = cadreEnPixels(cadre, source.width, source.height);
  const echelle = Math.min(1, max / Math.max(zone.w, zone.h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(zone.w * echelle));
  canvas.height = Math.max(1, Math.round(zone.h * echelle));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, zone.x, zone.y, zone.w, zone.h, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}
