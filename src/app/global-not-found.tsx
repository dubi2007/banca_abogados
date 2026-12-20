import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import './globals.css';
import NotFoundContent from './components/NotFoundContent';

export const metadata: Metadata = {
  title: 'Página no encontrada | Faynshteyn Abogados',
  description: 'La página solicitada no está disponible.',
  robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
  return (
    <html lang="es">
      <body className="flex min-h-dvh flex-col">
        <header className="border-b border-line bg-paper">
          <div className="site-container py-5">
            <p className="font-serif text-2xl text-ink">Faynshteyn</p>
            <p className="mt-1 text-xs tracking-widest text-gold-dark uppercase">
              Abogados &amp; Consultores
            </p>
          </div>
        </header>
        <main className="flex flex-1">
          <NotFoundContent />
        </main>
        <footer className="border-t border-line py-5">
          <div className="site-container text-xs text-ink-muted">
            © Faynshteyn Abogados &amp; Consultores
          </div>
        </footer>
      </body>
    </html>
  );
}
