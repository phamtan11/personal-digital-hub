import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pickCommit } from '../src/lib/build-info.ts';

const sha = '78f9044b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f';

describe('pickCommit', () => {
  it('takes the build variable when it is a full commit SHA', () => {
    assert.equal(pickCommit(sha, 'a'.repeat(40)), sha);
  });

  it('falls back to git when the build variable is a branch name, empty or missing', () => {
    for (const value of ['main', '', undefined]) assert.equal(pickCommit(value, sha), sha);
  });

  it('gives nothing when no candidate is a commit SHA', () => {
    assert.equal(pickCommit('main', undefined), undefined);
    assert.equal(pickCommit(sha.slice(0, 7)), undefined);
  });
});
