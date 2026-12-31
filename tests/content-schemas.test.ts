import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { z } from 'astro/zod';
import {
  homeSchema,
  pageSchema,
  postSchema,
  projectMetaSchema,
  projectSchema,
} from '../src/lib/content-schemas.ts';

/** The problems a schema reports for some data, as "path: message" lines. */
function problems(schema: z.ZodType, data: unknown): string[] {
  const result = schema.safeParse(data);
  if (result.success) return [];
  return result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
}

function assertProblem(schema: z.ZodType, data: unknown, expected: RegExp): void {
  const found = problems(schema, data);
  assert.ok(
    found.some((problem) => expected.test(problem)),
    `expected ${String(expected)}, got ${JSON.stringify(found)}`,
  );
}

const post = {
  title: 'Example post',
  description: 'An example description.',
  publishedAt: new Date('2026-12-01T00:00:00Z'),
  category: 'architecture',
};

const meta = {
  status: 'exploring',
  order: 1,
  startedAt: '2026-11',
  updatedAt: '2026-12-20',
};

describe('blog post schema', () => {
  it('accepts a minimal post and fills in defaults', () => {
    const parsed = postSchema.parse(post);
    assert.equal(parsed.draft, false);
    assert.equal(parsed.publishedAt.toISOString(), '2026-12-01T00:00:00.000Z');
  });

  it('accepts dates written as quoted strings', () => {
    const parsed = postSchema.parse({ ...post, publishedAt: '2026-12-01' });
    assert.equal(parsed.publishedAt.toISOString(), '2026-12-01T00:00:00.000Z');
  });

  it('rejects impossible and badly formatted dates', () => {
    assertProblem(postSchema, { ...post, publishedAt: '2026-02-30' }, /^publishedAt: .*YYYY-MM-DD/);
    assertProblem(postSchema, { ...post, publishedAt: '1/12/2026' }, /^publishedAt: .*YYYY-MM-DD/);
  });

  it('rejects an update date earlier than the publication date', () => {
    assertProblem(postSchema, { ...post, updatedAt: '2026-11-30' }, /^updatedAt: .*earlier/);
  });

  it('rejects unknown categories and lists the allowed ones', () => {
    assertProblem(postSchema, { ...post, category: 'misc' }, /^category: .*data-engineering/);
  });

  it('rejects misspelt keys instead of ignoring them', () => {
    assertProblem(postSchema, { ...post, titel: 'x' }, /titel/);
  });

  it('enforces the meta description length', () => {
    assertProblem(postSchema, { ...post, description: 'x'.repeat(161) }, /^description: .*160/);
  });
});

describe('project schemas', () => {
  it('accepts minimal metadata and fills in defaults', () => {
    const parsed = projectMetaSchema.parse(meta);
    assert.equal(parsed.featured, false);
    assert.deepEqual(parsed.stack, []);
    assert.deepEqual(parsed.links, {});
    assert.deepEqual(parsed.disclaimers, []);
  });

  it('rejects unknown statuses and lists the allowed ones', () => {
    assertProblem(projectMetaSchema, { ...meta, status: 'done' }, /^status: .*in-progress/);
  });

  it('accepts only https links', () => {
    const repo = 'https://github.com/example/example';
    assert.deepEqual(problems(projectMetaSchema, { ...meta, links: { repo } }), []);
    assertProblem(
      projectMetaSchema,
      { ...meta, links: { repo: 'http://example.com' } },
      /^links\.repo: .*https/,
    );
    assertProblem(projectMetaSchema, { ...meta, links: { website: repo } }, /website/);
  });

  it('expects the start month as YYYY-MM', () => {
    assertProblem(projectMetaSchema, { ...meta, startedAt: '2026-13' }, /^startedAt: .*YYYY-MM/);
    assertProblem(
      projectMetaSchema,
      { ...meta, startedAt: new Date('2026-11-01') },
      /^startedAt: .*YYYY-MM/,
    );
  });

  it('accepts only known disclaimers', () => {
    assert.deepEqual(
      problems(projectMetaSchema, { ...meta, disclaimers: ['not-investment-advice'] }),
      [],
    );
    assertProblem(projectMetaSchema, { ...meta, disclaimers: ['other'] }, /^disclaimers\.0: /);
  });

  it('requires at least one objective in each language file', () => {
    const project = { name: 'Example', summary: 'An example.', problem: 'A problem.' };
    assertProblem(projectSchema, { ...project, objectives: [] }, /^objectives: .*at least one/);
    assert.deepEqual(problems(projectSchema, { ...project, objectives: ['Learn'] }), []);
  });
});

describe('page and home schemas', () => {
  it('requires an update date on every page', () => {
    assertProblem(pageSchema, { title: 'About', description: 'About me.' }, /^updatedAt: /);
  });

  it('requires exactly four focus areas and three to six principles', () => {
    const item = { title: 'Title', line: 'One line.' };
    const home = {
      intro: 'Hello.',
      focus: [item, item, item, item],
      principles: [item, item, item],
    };
    assert.deepEqual(problems(homeSchema, home), []);
    assertProblem(homeSchema, { ...home, focus: [item] }, /^focus: .*four/);
    assertProblem(homeSchema, { ...home, principles: Array(7).fill(item) }, /^principles: .*six/);
    assertProblem(homeSchema, { ...home, intro: '  ' }, /^intro: .*empty/);
  });
});
