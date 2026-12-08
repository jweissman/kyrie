import { describe, expect, it } from 'bun:test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

// The adventures in scene form (OR-7825): an adventure with a scene script of its own is raised (scripts/scene-raise).
// The floor only rises: raise one, and lift it here.
const floor = 46;
describe('the adventures of data/adventures with a scene script', () => {
  it('are counted, and the count is at least its floor', () => {
    const root = 'data/adventures';
    const raised = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory())
      .filter(d => readdirSync(join(root, d.name)).some(f => f.endsWith('.scene')));
    expect(raised.length).toBeGreaterThanOrEqual(floor);
  });
});
