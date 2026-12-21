import { describe, expect, it } from 'bun:test';
import { Waterside } from '../../support/waterside';

// Fun Friday (the owner, 14 December; doc/design/fun-fridays.md (archived: docs-prune-2026-12-28)): doing artwork
// (#13), making art (#74), giving gifts
// (#111). At every waterside (data/generation/town/pleasures.kyrt's ws_ groups) the company may draw the view from the
// end of the jetty, in charcoal on a board from the scrap pile. The drawing is kept, a thing carried; whoever works the
// waterside finds their own boat in it; the innkeeper sees it when the company comes in carrying it and asks for it;
// given, it is hung over the fire, and the next day the room is talking about it. Nothing paid, and no aim.
const carried = (t: Awaited<ReturnType<typeof Waterside.start>>) =>
  (t.campaign.readout.creatures[0]!.state.inventory ?? []).map(i => i.definition);
describe('Pleasure › Drawing the waterside', () => {
  it('is drawn, kept, noticed, given and hung, and talked about the next day', async () => {
    const t = await Waterside.start();
    await t.play('Draw the waterside from the end of the jetty');
    expect(Waterside.said(t)).toContain('The jetty comes out right the first time');
    expect(Waterside.said(t)).toContain("You drew her keel true.'");
    expect(carried(t)).toContain('wd_ws_sketch_kind');
    expect(Waterside.rows(t)).not.toContain('Draw the waterside from the end of the jetty');
    // Carried into the inn, it is seen.
    await t.play('>wd_green', '>wd_taproom');
    expect(Waterside.said(t)).toContain("Nicol sees the board under your arm. 'Is that our waterside?");
    await t.play('Give Nicol your drawing of the waterside');
    expect(Waterside.said(t)).toContain('It goes up on a nail over the fire');
    expect(carried(t)).not.toContain('wd_ws_sketch_kind');
    // The next day, it is there, and talked about.
    await t.play('>wd_green', '=+150', '>wd_taproom');
    expect(Waterside.said(t)).toContain('Your drawing of the waterside hangs over the fire');
  });
});
