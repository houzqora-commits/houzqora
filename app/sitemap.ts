import type { MetadataRoute } from 'next';
import { fetchProperties } from '@/lib/queries';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://houzqora.vercel.app').replace(/\/$/, '');

// Public pages only: dashboard, bookings, saved and admin sit
// behind login, so they do not belong in the sitemap.
const staticRoutes = [
  '',
  '/about',
  '/agents',
  '/cookie-policy',
  '/cookie-settings',
  '/how-it-works',
  '/inspection-policy',
  '/login',
  '/privacy-policy',
  '/signup',
  '/terms',
  '/transportation',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let slugs: string[] = [];
  try {
    const properties = await fetchProperties();
    slugs = properties.map((p) => p.slug);
  } catch {
    // Homes could not be loaded: the sitemap still lists the
    // static pages instead of failing outright.
  }
  return [
    ...staticRoutes.map((route) => ({ url: `${siteUrl}${route}`, lastModified: new Date() })),
    ...slugs.map((slug) => ({ url: `${siteUrl}/properties/${slug}`, lastModified: new Date() })),
  ];
}
