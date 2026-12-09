import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A try failed that eased its own check is led again, as often as it fails so (OR-8094). On seed owner10 the
// commoner in the oubliette pulled at the grate's rusted bar twice, at a likely chance, and failed: each pull that
// fails leaves it "looser than it was", two easier. CompanyRecall had counted the two tries as done, nothing changed,
// and the page had said nothing in the pit bore on the aim, the wrench gone from the four. What it must beat fell
// both times: each try is a fresh one. A try failed with nothing changed is still not led a third time
// (test/small/failed-led-round).
const pit = `
  Place pit "the pit" is room at 0, 0 indoors.
  Place cellar "the cellar" is room at 1, 0 indoors.
  Company party "You" of 1 at pit.
  Entity dc_grate: difficulty "against the grate".
  Initially Set toBeat(dc_grate) to 15.
  Relation forced(group).
  Action wrench(actor: group, site: place) "Wrench out the rusted bar of the grate" {
    Requires able(actor) and company(actor) and at(actor, site) and at(actor, pit) and not forced(actor).
    Time 0.
    Resolve check(actor, intimidation, dc_grate).
    On success { Assert forced(actor). }
    On failure { Decrease toBeat(dc_grate) by 2. }
    Result "The bar comes out.". Otherwise "The bar groans and holds, looser than it was.".
  }
  Objective grate when not forced(party) "Wrench out the rusted bar of the grate.".
  Goal false.`;
const party = [{ name: 'Ilse', raceId: 'human' as const, classId: 'fighter' as const }];
const wrenching = (command?: string) => /wrench\(/.test(command ?? '');
describe('a try failed that eased its own check', () => {
  it('is led again after two failures, and a third', async () => {
    const t = await Tiny.start(pit, { party, horizon: ['inhabitants'] });
    t.journey.roll('fail');
    t.follow('grate');
    for (const n of [1, 2, 3]) {
      expect([n, wrenching(t.glance.acts[0]?.command)]).toEqual([n, true]);
      await t.perform(t.glance.acts[0]!.command!);
      expect([n, t.campaign.history.at(-1)!.result]).toEqual([n, 'failure']);
      t.follow('grate');
    }
    expect(t.campaign.history.at(-1)!.changes).toContain('+ toBeat(dc_grate) = 9');
    expect(wrenching(t.glance.acts[0]?.command)).toBe(true);
  });
});
