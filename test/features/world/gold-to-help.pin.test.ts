import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import { MenuModel } from '../../../src/frame/menu-model';
import type { Frame } from '../../../src/creation/protocol';
import { GoldFollower } from '../../support/gold-follower';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold to the help (the owner's play of 3
// December: "I accepted two quests but nothing was giving me gold anywhere"; OR-7350). A lone warrior come with the
// brothers' letter, the jar of day the aim: at the fallen stones the engine reckons the aim's fight beyond one alone
// ("ask Alma, at the stair under the fallen stones, to go with you"), and every way toward the fight had its aim's
// reasons taken off (OR-412), the way down to Alma led for her company alone: the gold ended there, and its successor
// was nowhere. The help is now the aim's next step, in gold: the way to her, the talk with her, the asking inside it,
// as every client reads it (the glance's continuance, the question's marks), until she goes along.
describe('World › Gold to the help', () => {
  it('leads one alone from the shrine to the stair and to Alma by gold, and she goes along', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'order', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const jar = (x: Frame) => x.screen.aims?.find(a => a.id.endsWith('_ud_bane_aim'));
    const walked: string[] = [], helped: string[] = [];
    for (let acts = 0; acts < 40 && f.screen.party.length < 2; acts++) {
      const rows = GoldFollower.rows(f), gilt = rows.filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
      const follow = rows.find(x => x.row.command?.startsWith('follow:'))?.row;
      const leave = f.question?.talk ? rows.find(x => /^take_leave\(/.test(x.row.command ?? ''))?.row : undefined;
      const glance = f.leaf.glance;
      // Once the jar is the aim followed, the gold is never gone, in a talk or out of one.
      if (jar(f)?.followed) { walked.push(`${f.screen.place.name}: ${gold?.label ?? 'nothing gold'}`); }
      if (glance?.need?.some(n => /beyond you alone: ask Alma/.test(n))) {
        helped.push(gold?.label ?? 'nothing gold');
        // The help is the step the glance names, as the terminal and the runner read it (Runner.going).
        if (!f.question?.talk) { expect(glance.continuance?.kind).toBe('gilded'); }
      }
      const pick = gold ?? follow ?? leave;
      if (!pick?.command) { break; }
      f = await host.handle(MenuModel.request(pick.command)) as Frame;
    }
    expect(walked.filter(w => w.endsWith('nothing gold'))).toEqual([]);
    expect(helped).toEqual(expect.arrayContaining(['Down to the stair under the fallen stones', 'Talk to Alma',
      'Ask whether she would come down with you']));
    expect(f.screen.party.map(m => m.name)).toContain('Alma');
  }, 120000);
  // OR-7363: the lost sister's warrior on pufopude, down the cisterns' overflow and round to their doorway, where the
  // gate-hall's band is beyond one alone and nothing more of the cisterns is open to her: the need had been said for
  // eleven acts with nothing gold, Alma waiting at the stair behind. The hands the need asks for are the help, in gold.
  it('leads one alone back to Alma by gold where nothing more of the deep is open to her', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'lost', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    for (const c of ['follow:origin__gone', 'travel:region__s1_wood_top', 'search(region__s1_wood_top)',
      'take_item(origin__pin,region__member_party_1)', 'follow:region__s1_ud_bring',
      'go(region__s1_wood_slip,region__s1_ud_gatehouse_vent)', 'go(region__s1_ud_gatehouse_vent_rungs,region__s1_ud)',
      'go(region__s1_ud_in,region__s1_ud_gatehouse_mouth)']) {
      f = await host.handle(MenuModel.request(c)) as Frame;
    }
    expect(f.screen.place.name).toBe('the doorway');
    const gold = () => GoldFollower.rows(f).filter(x => x.tone === 'gold').map(x => x.row.label);
    expect(gold()).toEqual(['Down to the stair under the fallen stones']);
    expect(f.leaf.glance?.need?.some(n => /ask Alma, at the stair under the fallen stones/.test(n))).toBe(true);
    f = await host.handle(MenuModel.request('go(region__s1_ud_in,region__s1_ud)')) as Frame;
    expect(gold()).toContain('Talk to Alma');
  }, 120000);
});

// One world-starting file for both (test/small/world-starters, held to fall): the snare beside the help.
// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold past the snare (OR-7363). The dead
// man's map on nuvabefu, the Stone-Singers' halls under the woods: down the pivot-door's stair to its foot, the way on
// to the choir passes a carved wall that strikes whoever goes first. The risk is never the aim's step (a trap is grave:
// PB-16b), and nothing else was led: six acts with nothing gold at the stair's foot, over the gold probe's lives. The
// safe handling of the snare (a close look at the wall, the pole) is now the aim's step, in gold, never the risk.
describe('World › Gold past the snare', () => {
  it('leads the close look at the carved wall on the way to the choir, never the risk', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'nuvabefu', origin: 'map', opening: 'none',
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
