import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultBlogPosts, publicBlogPosts, validateBlogPosts } from '../src/content/blogPosts.js';
import { makeSitemap } from '../src/content/sitemap.js';
import handler from '../api/sitemap.js';

test('starter articles have unique URLs and useful, publishable content', () => {
  assert.equal(publicBlogPosts(defaultBlogPosts).length,3);
  assert.equal(validateBlogPosts(defaultBlogPosts),'');
  for (const article of defaultBlogPosts) assert.ok(article.body.split(/\s+/).length > 200);
});

test('article validation catches duplicate addresses and unsafe destinations', () => {
  assert.match(validateBlogPosts([defaultBlogPosts[0],defaultBlogPosts[0]]), /unique address/);
  assert.match(validateBlogPosts([{...defaultBlogPosts[0],ctaUrl:'//example.com'}]), /CrewX website/);
  assert.match(validateBlogPosts([{...defaultBlogPosts[0],referenceUrl:'javascript:alert(1)'}]), /source/);
  assert.equal(validateBlogPosts([{slug:'',title:'Draft',published:false}]),'');
});

test('sitemap includes public articles and excludes drafts and private pages', () => {
  const xml = makeSitemap([...defaultBlogPosts,{...defaultBlogPosts[0],slug:'private-draft',published:false}]);
  assert.match(xml,/\/blog\/how-to-plan-event-crew/);
  assert.doesNotMatch(xml,/private-draft|\/admin|\/apply/);
});

test('sitemap uses saved published articles and reports content failures', async () => {
  const oldUrl=process.env.VITE_SUPABASE_URL, oldKey=process.env.VITE_SUPABASE_PUBLISHABLE_KEY, oldFetch=globalThis.fetch;
  const response = () => ({code:0,headers:{},body:'',status(n){this.code=n;return this;},setHeader(k,v){this.headers[k]=v;return this;},send(v){this.body=v;return this;}});
  try {
    process.env.VITE_SUPABASE_URL='https://sample.supabase.co'; process.env.VITE_SUPABASE_PUBLISHABLE_KEY='public-test';
    globalThis.fetch=async()=>({ok:true,json:async()=>[{data:{blogPosts:[{...defaultBlogPosts[0],slug:'saved-post'},{...defaultBlogPosts[1],published:false}]}}]});
    let res=response(); await handler({},res); assert.equal(res.code,200); assert.match(res.body,/\/blog\/saved-post/); assert.doesNotMatch(res.body,/first-event-volunteer-shift/);
    globalThis.fetch=async()=>({ok:false}); res=response(); await handler({},res); assert.equal(res.code,503); assert.equal(res.headers['Cache-Control'],'no-store');
  } finally {
    if(oldUrl === undefined) delete process.env.VITE_SUPABASE_URL; else process.env.VITE_SUPABASE_URL=oldUrl;
    if(oldKey === undefined) delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY; else process.env.VITE_SUPABASE_PUBLISHABLE_KEY=oldKey;
    globalThis.fetch=oldFetch;
  }
});
