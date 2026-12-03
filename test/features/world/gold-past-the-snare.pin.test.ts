import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import { MenuModel } from '../../../src/frame/menu-model';
import type { Frame } from '../../../src/creation/protocol';
import { GoldFollower } from '../../support/gold-follower';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold past the snare (OR-7363). The dead
// man's map on nuvabefu, the Stone-Singers' halls under the woods: down the pivot-door's stair to its foot, the way on
// to the choir passes a carved wall that strikes whoever goes first. The risk is never the aim's step (a trap is grave:
// PB-16b), and nothing else was led: six acts with nothing gold at the stair's foot, over the gold probe's lives. The
// safe handling of the snare (a close look at the wall, the pole) is now the aim's step, in gold, never the risk.
describe('World › Gold past the snare', () => {
  it('leads the close look at the carved wall on the way to the choir, never the risk', async () => {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'nuvabefu', origin: 'map',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    for (const c of ['follow:origin__marked', 'travel:region__s1_wood_stones', 'search(region__s1_wood_stones)',
      'take_item(origin__cache,region__member_party_1)', 'follow:region__s1_wood_below', 'go(region__s1_wood_down,region__s1_ud)',
      'talk_to(region__s1_ud_waiting)', 'region__s1_ud_waiting_ask', 'recruit(region__s1_ud_waiting)', 'focus:place',
      'light_item(region__party_1__torch)', 'follow:region__s1_ud_bring', 'go(region__s1_ud_in,region__s1_ud_porch_mouth)',
      'go(region__s1_ud_porch_mouth__s1_ud_porch_doors,region__s1_ud_porch_doors)',
      'go(region__s1_ud_porch_doors__s1_ud_porch_gallery,region__s1_ud_porch_gallery)',
      'go(region__s1_ud_porch_gallery__s1_ud_porch_stair_head,region__s1_ud_porch_stair_head)',
      'change_thing(region__s1_ud_porch_stair_head__s1_ud_choir_stair_foot_wheel_free)',
      'go(region__s1_ud_porch_stair_head__s1_ud_choir_stair_foot,region__s1_ud_choir_stair_foot)']) {
      f = await host.handle(MenuModel.request(c)) as Frame;
    }
    expect(f.screen.place.name).toBe('the foot of the stair');
    const gold = GoldFollower.rows(f).filter(x => x.tone === 'gold').map(x => x.row.command ?? '');
    expect(gold).toEqual([expect.stringMatching(/^look_closely\(region__s1_ud_choir_choir_hall_snare/)]);
  }, 120000);
});
