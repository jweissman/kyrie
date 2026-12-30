import { describe, expect, it } from 'bun:test';
import { MenuTree } from '../src/frame/menu-tree';
import { Notebook } from '../src/frame/notebook';
import { SceneTold } from '../src/frame/scene-told';
import type { Frame } from '../src/creation/protocol';
import { AimContinuity } from '../src/presentation/aim-continuity';
import { Tiny } from './support/tiny';

// One aim turned from for another, and that one over at an adventure's door (OR-13722): a job at home, waiting, put by
// for "Resolve to go on into the Strewnfield", was let go of as that was come to, and the page said "No aim is
// followed. One you hold is yours to take up." for 39 presses with no row that did.
const country = `Module region "The Country" {
  Place yard "the yard" is room outdoors.
  Place mill "the mill" is room outdoors.
  Place shed "the shed" is room.
  Place way_fen "the way into the fen" is room outdoors.
  Passage lane "the lane" is path between yard and mill.
  Passage door "the shed door" is path between yard and shed.
  Passage track "the track" is path between yard and way_fen.
  Objective look when not been(party, shed) toward shed "Look into {shed}.".
  Objective job when not been(party, mill) toward mill "Take the sack to {mill}.".
  Objective gate_fen_lead_aim when not been(party, way_fen) toward way_fen "Go to {way_fen}.".
  Company party "You" of 1 at yard.
  Goal false.
}`;
const to = (way: string, place: string) => `go(region__${way},region__${place})`;
const page = (t: Tiny) => {
  const q = MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame), { kind: 'place', page: 0 })!;
  const k = t.glance.continuance;
  return { followed: t.campaign.following?.id, rows: q.place!.rows.map(r => r.label), drawn: SceneTold.wanted(t.glance),
    says: k && 'said' in k ? k.said : undefined };
};

describe('an aim put by for another', () => {
  it('is offered by its own row where the other ended at an adventure\'s door, and followed again out of it', async () => {
    const t = await Tiny.start(country, { horizon: [] });
    await t.perform('follow:region__job');
    await t.perform('follow:region__gate_fen_lead_aim');
    await t.perform(to('track', 'way_fen'));
    // Not gone back to at the door (OR-8125), and offered there before one never taken up.
    expect(page(t)).toEqual({ followed: undefined, rows: ['Set out to take the sack to the mill', 'Wait…'], drawn: [],
      says: AimContinuity.unfollowed });
    await t.perform('wait');
    expect(page(t).rows).toContain('Set out to take the sack to the mill');
    // By its own row, or by any way out of there.
    await t.perform(to('track', 'yard'));
    expect(t.campaign.following?.id).toBe('region__job');
    expect(t.gold.map(a => a.label)).toEqual(['To the mill']);
  });
});
// The row to take an aim up gives its place once it has stood six decisions unchosen (LedUnchosen.stood). The page went
// on saying that an aim was there to be taken up, or, on the page as it is drawn, nothing.
describe('that an aim held is there to be taken up', () => {
  it('is said on a page with the row that does it; and else, where it is to be followed', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Place shed "the shed" is room.
      Passage door "the shed door" is path between yard and shed.
      Person marde "Marde" at yard { Peaceable. }
      Topic ebb with marde "Ask {marde} about the ebb" when true { Says "'It goes out tonight,' says {marde}.". }
      Relation told(group).
      Objective hear when not told(party) toward marde "Hear {marde} out.".
      Company party "You" of 1 at yard.
      Goal false.`, { horizon: [] });
    const seen: ReturnType<typeof page>[] = [];
    for (let i = 0; i < 9; i++) { seen.push(page(t)); await t.perform('wait'); }
    const takes = (p: ReturnType<typeof page>) => p.rows.some(r => /^(Set out|Resolve) /.test(r));
    const without = seen.filter(p => !takes(p));
    expect(seen.filter(takes).map(p => p.says)).toEqual(seen.filter(takes).map(() => AimContinuity.unfollowed));
    expect(without.length).toBeGreaterThan(0);
    expect(without.map(p => p.says)).toEqual(without.map(() => AimContinuity.noted));
    expect(without[0]!.drawn).toEqual([AimContinuity.noted]);
    // Which is so.
    expect(Notebook.all(Notebook.of(t.screen)).flatMap(n => n.rows).map(r => r.id)).toContain('notes:follow:t__hear');
  });
});
