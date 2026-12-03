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
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'order',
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
});
