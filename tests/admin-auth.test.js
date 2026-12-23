import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAdminUsername } from '../src/content/adminAuth.js';

test('admin sign-in accepts the configured email and the original username', () => {
  assert.equal(isAdminUsername('amin@crewx', 'support.crewx@gmail.com'), true);
  assert.equal(isAdminUsername('admin@crewx', 'support.crewx@gmail.com'), true);
  assert.equal(isAdminUsername(' SUPPORT.CREWX@gmail.com ', 'support.crewx@gmail.com'), true);
  assert.equal(isAdminUsername('other@example.com', 'support.crewx@gmail.com'), false);
  assert.equal(isAdminUsername('amin@crewx', ''), false);
});
