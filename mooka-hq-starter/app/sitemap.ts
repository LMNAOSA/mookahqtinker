import type {MetadataRoute} from 'next';
import {getCatalog} from '../lib/stones';
import {SITE_URL} from '../lib/site';
import {gateEnabled} from '../lib/gate';

// Built per request so new Shopify listings appear without a deploy.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Nothing is listed while the passcode gate is on.
  if (gateEnabled()) return [];
  const pages: MetadataRoute.Sitemap = [
    {url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1},
    {url: `${SITE_URL}/stones`, changeFrequency: 'daily', priority: 0.9},
  ];
  const {stones, source} = await getCatalog();
  // Only real listings; demonstration entries never go in the sitemap.
  if (source !== 'shopify') return pages;
  return [
    ...pages,
    ...stones.map(s => ({url: `${SITE_URL}/stones/${s.handle}`, changeFrequency: 'weekly' as const, priority: 0.7})),
  ];
}
