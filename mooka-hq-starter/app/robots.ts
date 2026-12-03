import type {MetadataRoute} from 'next';
import {SITE_URL} from '../lib/site';
import {gateEnabled} from '../lib/gate';

// Built per request so turning the passcode gate off opens the site to search straight away.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  // Preview deployments, and the whole site while the passcode gate is on, stay out of search.
  if (gateEnabled() || (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production')) {
    return {rules: {userAgent: '*', disallow: '/'}};
  }
  return {
    rules: {userAgent: '*', allow: '/', disallow: '/api/'},
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
