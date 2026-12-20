import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { focusableCodeBlocks } from '../src/lib/markdown.ts';

describe('focusableCodeBlocks', () => {
  it('visits only <pre> elements and makes each one a keyboard stop', () => {
    const { element } = focusableCodeBlocks;
    assert.deepEqual(element.filter, ['pre']);

    const calls: unknown[][] = [];
    const node = { type: 'element', tagName: 'pre', properties: {}, children: [] };
    const ctx = { setProperty: (...args: unknown[]) => calls.push(args) };
    // The visitor only uses setProperty; the casts stand in for Sätteri's node and context.
    element.visit(node as never, ctx as never);
    assert.deepEqual(calls, [[node, 'tabIndex', 0]]);
  });
});
