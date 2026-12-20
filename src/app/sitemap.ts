import type { MetadataRoute } from 'next';
import { getPublicRouteParams } from './[lang]/[[...slug]]/routes';
import { SITE_ORIGIN } from './seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return getPublicRouteParams().map(({ lang, slug }) => {
    const path = `/${lang}${slug.length ? `/${slug.join('/')}` : ''}`;
    return { url: new URL(path, SITE_ORIGIN).toString() };
  });
}
