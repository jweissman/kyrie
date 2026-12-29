import { describe, expect, it } from 'bun:test';
import { SceneHeads } from '../src/scene-heads';

// A script's line that is the hero's to say for who they are, written as its row is tagged (DR-550; OR-7330).
describe('a script\'s guards', () => {
  it('ask for a hero\'s word at its high end or its low', () => {
    const head = { when: [], after: [] } as unknown as Parameters<typeof SceneHeads.guards>[1];
    expect(SceneHeads.guards(['high verve', 'once'], head, 'a.scene', 1).when).toEqual(['isHigh(party, persona_verve)']);
    expect(SceneHeads.guards(['low cunning'], head, 'a.scene', 1).when).toEqual(['isLow(party, persona_cunning)']);
  });
});
