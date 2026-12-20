import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderSitemap, sitemapEntry } from '../src/lib/sitemap.ts';

const page = (head: string) => `<!doctype html><html><head>${head}</head><body></body></html>`;

describe('sitemap', () => {
  it('lists a page with its canonical URL, alternates and modified date', () => {
    const entry = sitemapEntry(
      page(
        '<link rel="canonical" href="https://tanpk.id.vn/notes/a/">' +
          '<link rel="alternate" hreflang="en" href="https://tanpk.id.vn/notes/a/">' +
          '<link rel="alternate" hreflang="x-default" href="https://tanpk.id.vn/notes/a/">' +
          '<meta property="article:modified_time" content="2026-12-20">',
      ),
    );
    assert.deepEqual(entry, {
      loc: 'https://tanpk.id.vn/notes/a/',
      alternates: [
        { hreflang: 'en', href: 'https://tanpk.id.vn/notes/a/' },
        { hreflang: 'x-default', href: 'https://tanpk.id.vn/notes/a/' },
      ],
      lastmod: '2026-12-20',
    });
  });

  it('leaves out noindex pages and pages without a canonical URL', () => {
    assert.equal(sitemapEntry(page('<meta name="robots" content="noindex">')), undefined);
    assert.equal(sitemapEntry(page('<title>x</title>')), undefined);
  });

  it('renders sorted, escaped XML', () => {
    const xml = renderSitemap([
      { loc: 'https://tanpk.id.vn/vi/', alternates: [] },
      { loc: 'https://tanpk.id.vn/?a=1&b=2', alternates: [] },
    ]);
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(xml.indexOf('?a=1&amp;b=2') < xml.indexOf('/vi/'));
    assert.ok(!xml.includes('lastmod'));
  });
});
