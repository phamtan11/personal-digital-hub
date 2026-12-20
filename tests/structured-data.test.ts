import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blogPosting, homeGraph, person, serializeJsonLd } from '../src/lib/structured-data.ts';

describe('structured data', () => {
  it('describes the person with a job title and never an employer', () => {
    for (const locale of ['en', 'vi'] as const) {
      const data = person(locale);
      assert.equal(data.jobTitle, 'Engineering Manager');
      for (const key of ['worksFor', 'affiliation', 'alumniOf']) assert.ok(!(key in data), key);
    }
  });

  it('uses the page language for the name and keeps the other spelling', () => {
    assert.equal(person('en').name, 'Tan Pham');
    assert.deepEqual(person('en').alternateName, ['Tân Phạm']);
    assert.equal(person('vi').name, 'Tân Phạm');
    assert.equal(person('vi').url, 'https://tanpk.id.vn/');
  });

  it('links the website and the person on the home page', () => {
    const graph = homeGraph('en');
    assert.equal(graph['@context'], 'https://schema.org');
    const [site, owner] = graph['@graph'] as Record<string, unknown>[];
    assert.equal(site?.['@type'], 'WebSite');
    assert.deepEqual(site?.author, { '@id': owner?.['@id'] });
  });

  it('builds a blog posting with absolute URLs and calendar dates', () => {
    const data = blogPosting({
      locale: 'vi',
      path: '/vi/notes/ghi-chep/',
      title: 'Ghi chép',
      description: 'Mô tả',
      publishedAt: new Date('2026-12-01T00:00:00Z'),
      imagePath: '/og/default-vi.png',
    });
    assert.equal(data.url, 'https://tanpk.id.vn/vi/notes/ghi-chep/');
    assert.equal(data.datePublished, '2026-12-01');
    assert.equal(data.dateModified, '2026-12-01');
    assert.equal(data.image, 'https://tanpk.id.vn/og/default-vi.png');
  });

  it('escapes characters that could close the script element', () => {
    const json = serializeJsonLd({ name: '</script><b>&' });
    assert.ok(!json.includes('<') && !json.includes('>') && !json.includes('&'));
    assert.deepEqual(JSON.parse(json), { name: '</script><b>&' });
  });
});
