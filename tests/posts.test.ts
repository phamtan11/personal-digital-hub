import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parsePostId, readingMinutes, sortPosts, versionsFor } from '../src/lib/posts.ts';

describe('parsePostId', () => {
  it('splits an entry id into language and slug', () => {
    assert.deepEqual(parsePostId('vi/my-post'), { locale: 'vi', slug: 'my-post' });
  });

  it('rejects ids outside a language folder', () => {
    assert.throws(() => parsePostId('my-post'), /Unexpected/);
    assert.throws(() => parsePostId('fr/my-post'), /Unexpected/);
  });
});

describe('sortPosts', () => {
  it('puts the newest first and breaks ties by slug', () => {
    const post = (slug: string, day: string) => ({ slug, publishedAt: new Date(day) });
    const sorted = sortPosts([
      post('old', '2026-01-01'),
      post('b', '2026-02-01'),
      post('a', '2026-02-01'),
    ]);
    assert.deepEqual(
      sorted.map(({ slug }) => slug),
      ['a', 'b', 'old'],
    );
  });
});

describe('versionsFor', () => {
  const posts = [
    { slug: 'both', locale: 'en' },
    { slug: 'both', locale: 'vi' },
    { slug: 'only-vi', locale: 'vi' },
  ] as const;

  it('prefers the list language and falls back to the other one', () => {
    assert.deepEqual(versionsFor(posts, 'en'), [posts[0], posts[2]]);
    assert.deepEqual(versionsFor(posts, 'vi'), [posts[1], posts[2]]);
  });
});

describe('readingMinutes', () => {
  it('rounds to whole minutes, at least one', () => {
    assert.equal(readingMinutes(''), 1);
    assert.equal(readingMinutes('chữ '.repeat(660)), 3);
  });

  it('ignores code blocks and bare punctuation', () => {
    assert.equal(readingMinutes(`Text\n\n\`\`\`sql\n${'select '.repeat(900)}\n\`\`\`\n`), 1);
    assert.equal(readingMinutes('- '.repeat(900)), 1);
  });
});
