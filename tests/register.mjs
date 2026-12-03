import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';

// Résolution identique aux imports sans extension et à l’alias @/ de Next.js.
registerHooks({
  resolve(specifier, context, next) {
    let cible = specifier;
    if (specifier.startsWith('@/')) cible = new URL(`../src/${specifier.slice(2)}`, import.meta.url).href;
    if ((cible.startsWith('.') || cible.startsWith('file:')) && !/\.[a-z]+$/i.test(cible)) {
      const url = new URL(`${cible}.js`, context.parentURL);
      if (existsSync(url)) cible = url.href;
    }
    return next(cible, context);
  },
  load(url, context, next) {
    if (url.includes('/src/') && url.endsWith('.js')) return next(url, { ...context, format: 'module' });
    return next(url, context);
  },
});
