import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';

const script = new URL('../scripts/validate-content.ts', import.meta.url).pathname;
const roots: string[] = [];
after(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const today = new Date().toISOString().slice(0, 10);
const page = (heading = '## Section') => `---\nupdatedAt: ${today}\n---\n\n${heading}\n`;

/** A complete, valid content tree. Tests change or remove files from it. */
function validTree(): Record<string, string> {
  return {
    'home/en.yaml': 'intro: x\n',
    'home/vi.yaml': 'intro: x\n',
    ...Object.fromEntries(
      ['about', 'now', 'contact'].flatMap((name) =>
        ['en', 'vi'].map((locale) => [`pages/${locale}/${name}.md`, page()]),
      ),
    ),
    'projects/example-project/meta.yaml': 'status: exploring\n',
    'projects/example-project/en.md': page(),
    'projects/example-project/vi.md': page(),
    'notes/en/example-note.md': page(),
    'notes/vi/example-note.md': page(),
  };
}

function run(files: Record<string, string | undefined>) {
  const root = mkdtempSync(join(tmpdir(), 'content-'));
  roots.push(root);
  for (const [path, content] of Object.entries(files)) {
    if (content === undefined) continue;
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const result = spawnSync(process.execPath, [script, root], { encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

describe('validate-content', () => {
  it('accepts a complete content tree', () => {
    const { status, output } = run(validTree());
    assert.equal(status, 0, output);
    assert.match(output, /no errors, 0 warning\(s\)/);
  });

  it('fails when a core page or the home data is missing a language', () => {
    const { status, output } = run({
      ...validTree(),
      'pages/vi/about.md': undefined,
      'home/vi.yaml': undefined,
    });
    assert.equal(status, 1);
    assert.match(output, /pages\/<locale>\/about\.md: missing vi/);
    assert.match(output, /home\/vi\.yaml: missing/);
  });

  it('fails on files the content collections would silently skip', () => {
    const { status, output } = run({
      ...validTree(),
      'pages/en/abuot.md': page(),
      'notes/eng/x.md': page(),
      'projects/example-project/notes.md': page(),
      'blog/post.md': page(),
    });
    assert.equal(status, 1);
    for (const path of ['pages/en/abuot.md', 'notes/eng', 'projects/example-project/notes.md']) {
      assert.match(output, new RegExp(`${path}: not part of the content model`));
    }
    assert.match(output, /blog: not part of the content model/);
  });

  it('fails when a project is missing a file', () => {
    const { status, output } = run({ ...validTree(), 'projects/example-project/vi.md': undefined });
    assert.equal(status, 1);
    assert.match(output, /projects\/example-project: missing vi\.md/);
  });

  it('requires kebab-case names, because they become URLs', () => {
    const { status, output } = run({ ...validTree(), 'notes/en/My_Note.md': page() });
    assert.equal(status, 1);
    assert.match(output, /notes\/en\/My_Note\.md: use lowercase-kebab-case/);
  });

  it('only warns about a note in one language, a stale Now page or drifting headings', () => {
    const { status, output } = run({
      ...validTree(),
      'notes/en/english-only.md': page(),
      'pages/en/now.md': '---\nupdatedAt: 2020-01-01\n---\n\n## Section\n',
      'pages/vi/about.md': page('### Subsection'),
    });
    assert.equal(status, 0, output);
    assert.match(output, /notes\/<locale>\/english-only\.md: missing vi/);
    assert.match(output, /pages\/en\/now\.md: last updated \d+ days ago/);
    assert.match(output, /pages\/about: heading structure differs/);
  });

  it('rejects impossible dates, which YAML would silently roll over', () => {
    const { status, output } = run({
      ...validTree(),
      'notes/en/example-note.md': '---\npublishedAt: 2026-02-30\n---\n\n## Section\n',
      'projects/example-project/meta.yaml': 'updatedAt: 2026-13-01\n',
    });
    assert.equal(status, 1);
    assert.match(output, /notes\/en\/example-note\.md: publishedAt: 2026-02-30 is not a real date/);
    assert.match(output, /meta\.yaml: updatedAt: 2026-13-01 is not a real date/);
  });

  it('ignores hidden files such as .DS_Store', () => {
    const { status } = run({ ...validTree(), '.DS_Store': '', 'notes/en/.DS_Store': '' });
    assert.equal(status, 0);
  });
});
