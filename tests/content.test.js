import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('editable website fields have unique definitions and are connected to the website', () => {
  const fields = JSON.parse(readFileSync(new URL('../src/content/fields.json', import.meta.url)));
  const source = ['../src/main.jsx', '../src/pages/Events.jsx'].map(path => readFileSync(new URL(path, import.meta.url), 'utf8')).join('\n');
  const ids = fields.map(field => field.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const field of fields) {
    assert.ok(field.section && field.label && typeof field.defaultValue === 'string', `Incomplete field ${field.id}`);
    assert.ok(source.includes(`contentValue("${field.id}")`), `Unused field ${field.id}`);
    if (field.type === 'image' && field.defaultValue.startsWith('/images/')) {
      assert.ok(existsSync(new URL(`../public${field.defaultValue}`, import.meta.url)), `Missing image for ${field.id}`);
    }
  }
  for (const [,id] of source.matchAll(/contentValue\("(field_\d+)"\)/g)) assert.ok(ids.includes(id), `Missing definition ${id}`);
});
