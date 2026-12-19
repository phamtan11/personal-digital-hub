import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { locales } from '../src/i18n/config.ts';
import { ui } from '../src/i18n/ui.ts';
import { alternatesFor, localizePath, parsePath, withTrailingSlash } from '../src/i18n/utils.ts';

describe('withTrailingSlash', () => {
  it('adds the leading and trailing slash to page paths', () => {
    assert.equal(withTrailingSlash('/about'), '/about/');
    assert.equal(withTrailingSlash('about/'), '/about/');
    assert.equal(withTrailingSlash('/'), '/');
    assert.equal(withTrailingSlash(''), '/');
  });

  it('leaves file paths alone', () => {
    assert.equal(withTrailingSlash('/rss.xml'), '/rss.xml');
    assert.equal(withTrailingSlash('/vi/rss.xml'), '/vi/rss.xml');
  });
});

describe('parsePath', () => {
  it('treats unprefixed paths as the default locale', () => {
    assert.deepEqual(parsePath('/'), { locale: 'en', path: '/' });
    assert.deepEqual(parsePath('/projects/github-radar/'), {
      locale: 'en',
      path: '/projects/github-radar/',
    });
  });

  it('extracts the Vietnamese prefix', () => {
    assert.deepEqual(parsePath('/vi/'), { locale: 'vi', path: '/' });
    assert.deepEqual(parsePath('/vi'), { locale: 'vi', path: '/' });
    assert.deepEqual(parsePath('/vi/about/'), { locale: 'vi', path: '/about/' });
  });

  it('only matches a whole first segment', () => {
    assert.deepEqual(parsePath('/vietnam/'), { locale: 'en', path: '/vietnam/' });
  });
});

describe('localizePath', () => {
  it('leaves default-locale paths unprefixed', () => {
    assert.equal(localizePath('/', 'en'), '/');
    assert.equal(localizePath('/about/', 'en'), '/about/');
  });

  it('prefixes other locales and normalises slashes', () => {
    assert.equal(localizePath('/', 'vi'), '/vi/');
    assert.equal(localizePath('about', 'vi'), '/vi/about/');
  });

  it('round-trips with parsePath', () => {
    for (const locale of locales) {
      const { path } = parsePath(localizePath('/notes/first-note/', locale));
      assert.equal(path, '/notes/first-note/');
    }
  });
});

describe('alternatesFor', () => {
  it('lists every locale plus x-default, from either language', () => {
    const expected = [
      { hreflang: 'en', path: '/about/' },
      { hreflang: 'vi', path: '/vi/about/' },
      { hreflang: 'x-default', path: '/about/' },
    ];
    assert.deepEqual(alternatesFor('/about/'), expected);
    assert.deepEqual(alternatesFor('/vi/about/'), expected);
  });
});

describe('ui strings', () => {
  it('has the same non-empty keys in every locale', () => {
    const sourceKeys = Object.keys(ui.en).sort();
    for (const locale of locales) {
      assert.deepEqual(Object.keys(ui[locale]).sort(), sourceKeys, `keys differ in "${locale}"`);
      for (const [key, value] of Object.entries(ui[locale])) {
        assert.ok(value.trim().length > 0, `"${locale}.${key}" is empty`);
      }
    }
  });
});
