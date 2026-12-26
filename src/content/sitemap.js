import { publicBlogPosts } from './blogPosts.js';

const origin = 'https://teamcrewx.vercel.app';
const basePaths = ['/', '/events', '/events/past', '/join', '/blog'];
export function makeSitemap(posts) {
  const paths = [...new Set([...basePaths, ...publicBlogPosts(posts).map(post => `/blog/${post.slug}`)])];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(path => `  <url><loc>${origin}${path}</loc></url>`).join('\n')}\n</urlset>\n`;
}
