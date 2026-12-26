import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import type { CreatureStore } from '../../src/creature-store';
import { at, body, foes, offered, play, start } from '../support/mint';

const wait = `Action mint_six "Study the order of march" at mint_1 { Time 360 minutes. }
  Action mint_two "Wait two hours" at mint_1 { Time 120 minutes. }`;

describe('the false pay office', () => {
  it('draws a company off the road, reinforces the vault and wakes the bailiff', async () => {
    const t = await start('mint_stone', wait);
    await play(t, 'go(t__mint_enter', 'six', 'go(t__mint_1_mint_2');
    expect(offered(t, 'go(t__mint_pay_stair')).toBeUndefined();
    await play(t, '2_try1', 'dogs', 'listen', 'go(t__mint_pay_stair');
    expect(JSON.stringify(t.screen)).toContain('bailiff');
    expect(offered(t, 't__mint_bows_recall')).toBeUndefined();
    await play(t, 'spears_recall');
    expect(at(t, 'spears')).toBe('t__mint_4');
    expect(at(t, 'bailiff')).toBe('t__mint_office');
    expect(at(t, 'ice')).toBe('t__mint_office');
    const bailiff = foes(t, 'bailiff')[0];
    expect(t.campaign.readout.creatures.find(c => c.id === bailiff)?.raceId).toBe('brass_bailiff');
    expect(t.campaign.history.some(e => e.combat.length)).toBe(true);
    expect(foes(t, 'spears')).toHaveLength(8);
    expect(offered(t, 't__mint_profit')).toBeUndefined();
  });
  it('returns a levy, diverts only one column and leaves the bailiff hanging', async () => {
    const t = await start('mint_stone', wait + ' Item sling "a climber’s harness" is climbing_harness at mint_office.');
    await play(t, 'go(t__mint_enter', 'six', 'two', 'six', 'go(t__mint_1_mint_2', '2_try1', 'go(t__mint_pay_stair');
    const purse = (id: string) => t.world.number(ModuleWriter.call('quantity', 't__' + id + '_merchant', 'gold'));
    expect([purse('town'), purse('ford')]).toEqual([20, 10]);
    expect(offered(t, 't__mint_sling')).toBeUndefined();
    await play(t, 'take_item(t__sling', 'sling', 'bows_recall', 'take_item(t__mint_ice');
    expect([purse('town'), purse('ford')]).toEqual([20, 20]);
    expect(at(t, 'bows')).toBe('t__mint_4');
    expect(at(t, 'spears')).toBe('t__town_green');
    expect(offered(t, 't__mint_spears_recall')).toBeUndefined();
    expect(at(t, 'bailiff')).toBeFalsy();
    expect(t.screen.items.some(i => i.kind === 'wand_of_ice_storm')).toBe(true);
  });
  it('shatters the glass trip bar at the cost of the wand and leaves the press usable', async () => {
    const t = await start('mint_office', '', body, true);
    const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(['t__party_1']);
    try {
      lease.creatures[0]!.state.learnedAbilities.push('shatter');
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await t.perform('wait');
    const command = 'loose_at(t__member_party_1,shatter,t__mint_press)';
    expect(offered(t, command)).toBe(command);
    await t.perform(command);
    expect(t.world.one('state', 't__mint_press')).toBe('t__mint_cracked');
    expect(offered(t, command)).toBeUndefined();
    await play(t, 'profit');
    expect(at(t, 'ice')).toBeFalsy();
    expect(at(t, 'bailiff')).toBeFalsy();
    expect(t.world.one('state', 't__mint_press')).toBe('t__mint_broken');
  });
  it('spends the one die for a purse and leaves the march alone', async () => {
    const t = await start('mint_office', 'Initially Set quantity(party, gold) to 10.');
    await play(t, 'profit');
    expect(t.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(310);
    expect(at(t, 'bailiff')).toBe('t__mint_office');
    expect(offered(t, 't__mint_profit')).toBeUndefined();
  });
});
