import { defaultBlogPosts } from '../src/content/blogPosts.js';
import { makeSitemap } from '../src/content/sitemap.js';

export default async function handler(_req, res) {
  let posts = defaultBlogPosts;
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    try {
      const response = await fetch(`${url}/rest/v1/site_content?select=data&id=eq.published`, {
        headers:{ apikey:key, Authorization:`Bearer ${key}` }, signal:AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Content unavailable');
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error('Invalid content response');
      if (Array.isArray(rows[0]?.data?.blogPosts)) posts = rows[0].data.blogPosts;
    } catch {
      res.status(503).setHeader('Cache-Control','no-store');
      return res.send('Sitemap temporarily unavailable');
    }
  }
  res.status(200).setHeader('Content-Type','application/xml; charset=utf-8');
  res.setHeader('Cache-Control','public, s-maxage=60, stale-while-revalidate=300');
  return res.send(makeSitemap(posts));
}
