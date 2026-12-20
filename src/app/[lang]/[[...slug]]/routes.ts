import areas from '../../../data/areas.json';
import directory from '../../../data/directorio.json';
import { newsEnabled } from './features';

export type SupportedLanguage = 'es' | 'en';

type RouteParams = {
  lang: SupportedLanguage;
  slug: string[];
};

const languages: SupportedLanguage[] = ['es', 'en'];
const sections = [
  '',
  'areas',
  'nosotros',
  'sedes',
  'directorio',
  'productos-legales',
  ...(newsEnabled ? ['novedades'] : []),
  'contactenos',
];

export function getPublicRouteParams(): RouteParams[] {
  const routes: RouteParams[] = [];

  for (const lang of languages) {
    for (const section of sections) {
      routes.push({ lang, slug: section ? [section] : [] });
    }

    for (const area of areas[lang].items) {
      routes.push({ lang, slug: ['areas', area.id] });
    }

    for (const member of directory.members) {
      routes.push({ lang, slug: ['directorio', member.id] });
    }
  }

  return routes;
}
