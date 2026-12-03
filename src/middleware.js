// Protège l'application et ses routes API par un code d'accès partagé,
// si la variable ACCESS_CODE est définie. Sans elle, l'accès est libre.
import { NextResponse } from 'next/server';

export const config = {
  matcher: ['/((?!_next/|favicon|fonts/|acces|api/acces|api/etat).*)'],
};

async function empreinte(code) {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`dp:${code}`));
  return Array.from(new Uint8Array(octets), (o) => o.toString(16).padStart(2, '0')).join('');
}

export async function middleware(req) {
  const code = process.env.ACCESS_CODE;
  if (!code) return NextResponse.next();

  if (req.cookies.get('dp_acces')?.value === (await empreinte(code))) {
    return NextResponse.next();
  }
  if (req.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ erreur: 'Code d’accès requis.' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/acces';
  url.search = `?suite=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}
