import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('homepage SEO defaults match the initial HTML and describe event management', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const defaults = readFileSync(new URL('../src/content/defaults.js', import.meta.url), 'utf8');
  const fields = JSON.parse(readFileSync(new URL('../src/content/fields.json', import.meta.url)));
  const decode = value => value.replaceAll('&amp;', '&');
  const title = decode(html.match(/<title>(.*?)<\/title>/s)[1]);
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/)[1]);
  assert.ok(defaults.includes(`defaultValue:'${title}'`));
  assert.ok(defaults.includes(`defaultValue:'${description}'`));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.match(schema.description, /event management/i);
  assert.match(fields.find(field => field.id === 'field_0027').defaultValue, /event management/i);
});
