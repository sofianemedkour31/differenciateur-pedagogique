// Notifications brèves affichées en haut à droite.
const abonnes = new Set();

export function notifier(texte, type = 'ok') {
  const notification = { id: Math.random().toString(36).slice(2), texte, type };
  abonnes.forEach((f) => f(notification));
}

export function abonner(fonction) {
  abonnes.add(fonction);
  return () => abonnes.delete(fonction);
}
