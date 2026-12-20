import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import WebmailClient from '../../components/WebmailClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const english = lang === 'en';

  return {
    title: english ? 'Webmail' : 'Correo institucional',
    description: english
      ? 'Secure email access for Faynshteyn Abogados team members.'
      : 'Acceso al correo institucional para el equipo de Faynshteyn Abogados.',
    robots: { index: false, follow: true },
  };
}

export function generateStaticParams() {
  return [{ lang: 'es' }, { lang: 'en' }];
}

export default async function WebmailPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (lang !== 'es' && lang !== 'en') notFound();

  return <WebmailClient lang={lang} />;
}
