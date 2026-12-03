// Accepte uniquement une destination sur l’origine de l’application.
export function destinationInterne(suite) {
  if (typeof suite !== 'string' || !suite.startsWith('/') || /[\\\u0000-\u0020]/.test(suite)) return '/';
  const origine = 'https://application.invalid';
  try {
    const url = new URL(suite, origine);
    return url.origin === origine ? `${url.pathname}${url.search}${url.hash}` : '/';
  } catch {
    return '/';
  }
}
