import type { MetadataRoute } from 'next';
import { allOfferings, listInstitutes, listJobs } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const [offs, insts, jobs] = await Promise.all([allOfferings(), listInstitutes({}), listJobs({})]);
  const staticPages = ['', '/courses', '/batches', '/institutes', '/jobs', '/ship-registration', '/for-institutes', '/partners/register', '/about', '/contact', '/docklock', '/privacy', '/terms'];
  return [
    ...staticPages.map((p) => ({ url: base + p, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.8 })),
    ...offs.map((o) => ({ url: `${base}/courses/${o.course.slug}/${o.institute.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...insts.map((i) => ({ url: `${base}/institutes/${i.slug}`, lastModified: i.updatedAt, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...jobs.map((j) => ({ url: `${base}/jobs/${j.slug}`, lastModified: j.updatedAt, changeFrequency: 'daily' as const, priority: 0.6 })),
  ];
}
