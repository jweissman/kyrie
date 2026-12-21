import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { Typography } from '../../src/presentation/typography';

// A line told once on a page (OR-7265): on the stair under the fallen stones, in the dark, "Your foot finds the edge of
// a ledge. Far below, water drips into water." was told in the place's paragraph and, two lines on, "Your foot finds
// the edge of a ledge." again: the sign of life is joined of the place's own lines and was said again by its first
// sentence wherever the paragraph held it otherwise than as one whole line. The stair of woods.kyrt and vault.kyrt,
// its two sounds in the dark.
const stair = `
  Place top "the fallen stones" is room at 0, 0 outdoors.
  Place stair "the stair under the fallen stones" is room at 0, 1 underground 4 down.
  Passage slot "the slot between the stones" is stair between top and stair.
  Initially Assert unlit(stair).
  Company party "You" of 1 at top.
  Observe stair_wind at stair as sound when benighted(party) "Somewhere above you the wind moves in the stones.".
  Observe stair_dark at stair as sound when benighted(party) "Your foot finds the edge of a ledge. Far below, water drips into water.".
  Goal false.`;
const sentences = (t: string) => Typography.curl(t).match(/[^.!?]+[.!?]+/g)?.map(s => s.trim()) ?? [];
describe('the stair in the dark', () => {
  it('tells each of its sentences once', async () => {
    const t = await Tiny.start(stair, { horizon: ['belongings'] });
    await t.perform('go(t__slot,t__stair)');
    const told = MenuTree.question(t, { kind: 'place' }).told ?? [];
    const said = told.flatMap(p => p.kind === 'setting' ? p.lines : p.kind === 'life' ? [p.text] : []).flatMap(sentences);
    expect(said).toContain('Your foot finds the edge of a ledge.');
    expect(said).toContain('Somewhere above you the wind moves in the stones.');
    expect(told.flatMap(p => p.kind === 'setting' ? p.held ?? [] : []))
      .toContain('Far below, water drips into water.');
    expect(said.filter((s, i) => said.indexOf(s) !== i)).toEqual([]);
  });
});
