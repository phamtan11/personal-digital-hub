import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { navState, visibleNavItems } from '../src/lib/navigation.ts';

describe('navigation', () => {
  it('shows only the items whose pages exist, in navigation order', () => {
    const paths = visibleNavItems(new Set(['/contact/', '/about/'])).map((item) => item.path);
    assert.deepEqual(paths, ['/about/', '/contact/']);
    assert.deepEqual(visibleNavItems(new Set()), []);
  });

  it('marks the current page and pages inside a section', () => {
    assert.equal(navState('/notes/', '/notes/'), 'page');
    assert.equal(navState('/notes/', '/notes/first-note/'), 'section');
    assert.equal(navState('/notes/', '/now/'), 'none');
  });
});
