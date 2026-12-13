'use strict';
// Arrastar as fileiras de chips: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test('dragscroll.js exporta enableDragScroll', async () => {
  const m = await import(pathToFileURL(path.join(__dirname, '../public/assets/js/dragscroll.js')).href);
  assert.equal(typeof m.enableDragScroll, 'function');
  assert.equal(m.enableDragScroll(null), null);
});

test('as fileiras de chips rolam na horizontal no CSS', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/assets/css/app.css'), 'utf8');
  assert.match(css, /\.pc-suggest\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(css, /\.shop-chips\s*\{[^}]*overflow-x:\s*auto/);
});
