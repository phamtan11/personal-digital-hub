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
