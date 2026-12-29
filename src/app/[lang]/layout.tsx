import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import '../globals.css';
import { AnimateUIProvider } from '@animate-ui/react/provider';
import { SITE_ORIGIN } from '../seo';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: 'Asesoría legal para empresas en Perú',
    template: '%s | Faynshteyn Abogados',
  },
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } },
};

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;

  return (
    <html lang={lang === 'en' ? 'en' : 'es'}>
      <body className="flex min-h-dvh flex-col [--site-nav-height:4.5rem] xl:[--site-nav-height:5rem]">
        <AnimateUIProvider tempo={1.25}>{children}</AnimateUIProvider>
        <Analytics />
      </body>
    </html>
  );
}
