/**
 * Build metadata for the footer colophon: the commit the site was built from and its date.
 * Evaluated once at build time. Workers Builds provides the commit in WORKERS_CI_COMMIT_SHA;
 * otherwise, or if that value is not a commit SHA, it is read from git. Missing values are
 * simply omitted.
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

/**
 * The first candidate that is a full 40-character commit SHA. A build variable is only trusted
 * if it looks like one: a production build once received the branch name ("main") instead.
 */
export function pickCommit(...candidates: (string | undefined)[]): string | undefined {
  return candidates.find((value) => value !== undefined && /^[0-9a-f]{40}$/.test(value));
}

const commit = pickCommit(process.env.WORKERS_CI_COMMIT_SHA, git('rev-parse', 'HEAD'));
const committedAt = git('log', '-1', '--format=%cI');

export const buildInfo = {
  /** Full commit SHA, if known. */
  commit,
  /** Short commit SHA for display. */
  shortCommit: commit?.slice(0, 7),
  /** When the content was last changed: the commit date, or the build time if git is unavailable. */
  updatedAt: committedAt ? new Date(committedAt) : new Date(),
} as const;
