import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatMonth } from '../src/i18n/format.ts';
import { projectStatuses } from '../src/lib/content-schemas.ts';
import {
  litNodes,
  motifPath,
  projectLinks,
  projectSlug,
  sortProjects,
  statusTrack,
  trackPosition,
} from '../src/lib/projects.ts';

describe('trackPosition', () => {
  it('places the three stages in order', () => {
    assert.deepEqual(
      statusTrack.map((status) => trackPosition(status)),
      [0, 1, 2],
    );
  });

  it('gives no position to statuses that are not stages', () => {
    assert.equal(trackPosition('experimental'), undefined);
    assert.equal(trackPosition('paused'), undefined);
  });

  it('only uses real statuses on the track', () => {
    for (const status of statusTrack) assert.ok(projectStatuses.includes(status));
  });
});

describe('projectSlug', () => {
  it('takes the folder name from an entry id', () => {
    assert.equal(projectSlug('github-radar/en'), 'github-radar');
    assert.equal(projectSlug('github-radar/meta'), 'github-radar');
    assert.equal(projectSlug('solo'), 'solo');
  });
});

describe('sortProjects', () => {
  it('orders by order, then by slug, without changing the input', () => {
    const input = [
      { slug: 'c', order: 2 },
      { slug: 'b', order: 1 },
      { slug: 'a', order: 2 },
    ];
    assert.deepEqual(
      sortProjects(input).map((project) => project.slug),
      ['b', 'a', 'c'],
    );
    assert.deepEqual(
      input.map((project) => project.slug),
      ['c', 'b', 'a'],
    );
  });
});

describe('projectLinks', () => {
  it('lists only the links that exist, live app first', () => {
    assert.deepEqual(
      projectLinks({ docs: 'https://d.test/', repo: 'https://r.test/', live: undefined }),
      [
        { kind: 'repo', url: 'https://r.test/' },
        { kind: 'docs', url: 'https://d.test/' },
      ],
    );
    assert.deepEqual(projectLinks({}), []);
  });
});

describe('formatMonth', () => {
  it('formats a YYYY-MM month in each language', () => {
    assert.equal(formatMonth('2026-11', 'en'), 'Nov 2026');
    assert.match(formatMonth('2026-11', 'vi'), /11.*2026/);
  });

  it('does not shift January into the previous year', () => {
    assert.equal(formatMonth('2027-01', 'en'), 'Jan 2027');
  });
});

describe('motifPath', () => {
  it('is stable for a slug and visits each column once, one row step at a time', () => {
    const path = motifPath('leadership-moi-ngay', 7, 4);
    assert.deepEqual(path, motifPath('leadership-moi-ngay', 7, 4));
    assert.deepEqual(
      path.map((point) => point.column),
      [0, 1, 2, 3, 4, 5, 6],
    );
    for (const [index, point] of path.entries()) {
      assert.ok(point.row >= 0 && point.row < 4);
      const previous = path[index - 1];
      if (previous) assert.ok(Math.abs(point.row - previous.row) <= 1);
    }
  });

  it('differs between slugs', () => {
    assert.notDeepEqual(motifPath('github-radar'), motifPath('ai-engineering-hub'));
  });
});

describe('litNodes', () => {
  it('grows along the track and covers the special statuses', () => {
    assert.deepEqual(
      (['exploring', 'in-progress', 'completed', 'experimental', 'paused'] as const).map((status) =>
        litNodes(status, 7),
      ),
      [2, 5, 7, 7, 4],
    );
  });
});
