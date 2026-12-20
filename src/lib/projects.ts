/**
 * Pure rules for the projects collection (docs/content-guide.md, "Projects"): ordering,
 * the status track and which links a project shows. No Astro imports, so they run under
 * `node --test` as well as in the build.
 */
import type { ProjectStatus } from './content-schemas.ts';

/**
 * The stages a project moves through, in order. Experimental and paused are not stages
 * on this line, so a project with either status shows its label without a track.
 */
export const statusTrack = [
  'exploring',
  'in-progress',
  'completed',
] as const satisfies readonly ProjectStatus[];

/** Index of the status on the track, or undefined for a status that is not a stage. */
export function trackPosition(status: ProjectStatus): number | undefined {
  const index = (statusTrack as readonly ProjectStatus[]).indexOf(status);
  return index === -1 ? undefined : index;
}

/** "github-radar/en" or "github-radar/meta" → "github-radar". */
export function projectSlug(id: string): string {
  const slash = id.indexOf('/');
  return slash === -1 ? id : id.slice(0, slash);
}

/** Lists order by `order`, lowest first; equal orders fall back to the slug, so builds are stable. */
export function sortProjects<T extends { slug: string; order: number }>(
  projects: readonly T[],
): T[] {
  return [...projects].sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

export const projectLinkKinds = ['repo', 'live', 'docs'] as const;
export type ProjectLinkKind = (typeof projectLinkKinds)[number];

/** The links a project has, in a fixed order: live app, then source, then documentation. */
export function projectLinks(
  links: Partial<Record<ProjectLinkKind, string | undefined>>,
): { kind: ProjectLinkKind; url: string }[] {
  return (['live', 'repo', 'docs'] as const).flatMap((kind) => {
    const url = links[kind];
    return url ? [{ kind, url }] : [];
  });
}

/** FNV-1a: a small, stable string hash, so a project's motif never changes between builds. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (const char of text) {
    value ^= char.codePointAt(0) ?? 0;
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

export interface MotifPoint {
  column: number;
  row: number;
}

/**
 * A project's motif: a path across a grid of `columns` × `rows` nodes, one node per column,
 * moving at most one row at a time. Derived from the slug only, so it is stable and unique
 * enough to tell projects apart. Pure decoration: it carries no information of its own.
 */
export function motifPath(slug: string, columns = 7, rows = 4): MotifPoint[] {
  let state = hash(slug) || 1;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  let row = Math.floor(next() * rows);
  return Array.from({ length: columns }, (_, column) => {
    if (column > 0) {
      const step = Math.floor(next() * 3) - 1;
      row = Math.min(rows - 1, Math.max(0, row + step));
    }
    return { column, row };
  });
}

/**
 * How many nodes of a motif are lit for a status: a third for Exploring, two thirds for In
 * progress, all for Completed. Experimental lights all of them (drawn dashed); Paused stops
 * halfway (drawn muted). The status is always written out as well.
 */
export function litNodes(status: ProjectStatus, total: number): number {
  const position = trackPosition(status);
  if (position !== undefined)
    return Math.max(1, Math.round((total * (position + 1)) / statusTrack.length));
  return status === 'experimental' ? total : Math.ceil(total / 2);
}
