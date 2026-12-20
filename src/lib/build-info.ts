/**
 * Build metadata for the footer colophon: the commit the site was built from and its date.
 * Evaluated once at build time. Workers Builds provides the commit in WORKERS_CI_COMMIT_SHA;
 * elsewhere (local builds, CI) it is read from git. Missing values are simply omitted.
 */
import { execFileSync } from 'node:child_process';

function git(...args: string[]): string | undefined {
  try {
    const output = execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return output === '' ? undefined : output;
  } catch {
    return undefined;
  }
}

const commit = process.env.WORKERS_CI_COMMIT_SHA ?? git('rev-parse', 'HEAD');
const committedAt = git('log', '-1', '--format=%cI');

export const buildInfo = {
  /** Full commit SHA, if known. */
  commit,
  /** Short commit SHA for display. */
  shortCommit: commit?.slice(0, 7),
  /** When the content was last changed: the commit date, or the build time if git is unavailable. */
  updatedAt: committedAt ? new Date(committedAt) : new Date(),
} as const;
