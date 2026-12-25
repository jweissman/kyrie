import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { MintHunts } from '../../src/world/deep/mint-hunts';
import { Canon } from '../../src/canon/canon';
import { Ways } from '../../src/process/ways';
import { Engagement } from '../../src/campaign/engagement';
import { at, foes, offered, play, start } from '../support/mint';
import key from '../../data/generation/deep/mint-hunts.json';

const bag = 'Item nails "a bag of spikes" is iron_spikes at ';
const turn = 'Action mint_turn "Watch the glass" at mint_9 { Time 10 minutes. }';

describe('the Mint hunting pits', () => {
  it('deals three different pens by seed from the whole bestiary of beasts', () => {
    const pool = MintHunts.pool('beast');
    expect(pool.sort()).toEqual(Canon.catalogued.filter(id => Canon.creature(id).type === 'beast').sort());
    const cages = MintHunts.cages('larch');
    expect(cages).toEqual(MintHunts.cages('larch'));
    expect(new Set(cages.values()).size).toBe(3);
    expect(cages).not.toEqual(MintHunts.cages('pine'));
    expect(new Set(Array.from({ length: 400 }, (_, i) => [...MintHunts.cages(String(i)).values()]).flat()))
      .toEqual(new Set(pool));
  });
  it('spends an hour per stair and keeps each find and its way back', async () => {
    const t = await start('mint_2');
    await play(t, 'go(t__mint_hatch');
    const watch = () => t.world.number(ModuleWriter.call('watch', 'clock'));
    const stairs = new Set<string>();
    for (let i = 0; i < key.watches.length; i++) {
      const before = watch();
      await play(t, 'explore(');
      expect(watch() - before).toBe(6);
      const h = key.watches.find(k => t.where() === `t__mint_hunt_${k.id}_rail`)!;
      stairs.add(h.id);
      await play(t, `hunt_${h.id}_lever${h.left ? 0 : 1}`);
      expect(t.world.test(ModuleWriter.call('t__mint_pinned', `t__mint_${h.room}`))).toBe(true);
      await play(t, `go(t__mint_hunt_${h.id}_back`);
    }
    expect(stairs.size).toBe(4);
    expect(offered(t, 'explore(')).toBeUndefined();
    for (const id of stairs) { expect(offered(t, `go(t__mint_hunt_${id}_back`)).toBeDefined(); }
  });
  it('opens the pit on the keeper when the wrong lever moves', async () => {
    const t = await start('mint_grate');
    await play(t, 'explore(');
    const h = key.watches.find(k => t.where() === `t__mint_hunt_${k.id}_rail`)!;
    const rail = t.where();
    await play(t, `hunt_${h.id}_lever${h.left ? 1 : 0}`);
    expect(at(t, `hunt_${h.id}`)).toBe(rail);
    expect(t.campaign.history.some(e => e.combat.length)).toBe(true);
  });
  it('puts the hunters beside the guard on the second turn and marks the ambush', async () => {
    const t = await start('mint_9', turn);
    const group = 'hunt_pearl', before = foes(t, '10_guard').length, pack = foes(t, group).length;
    expect(JSON.stringify(t.screen)).toContain('ten-minute sandglass');
    await play(t, '9_try1');
    expect(at(t, group)).toBe('t__mint_hunt_pearl_pit');
    await play(t, 'turn');
    expect(at(t, group)).toBe('t__mint_10');
    expect(foes(t, '10_guard')).toHaveLength(before + pack);
    expect(Ways.lurking(t.world, 'party', t.where()!, at(t, group)!)).toBe(true);
  });
  it('cuts off the retreat instead after the guard has broken', async () => {
    const t = await start('mint_2', `${turn}
      Action mint_rout "Break the guard" at mint_2 { On success { Assert routed(mint_10_guard). } }`);
    await play(t, 'rout', '2_try1', 'go(t__mint_2_mint_9', '9_try1', 'turn');
    expect(at(t, 'hunt_pearl')).toBe('t__mint_2');
    expect(Ways.lurking(t.world, 'party', t.where()!, 't__mint_2')).toBe(true);
  });
  it('calls the hunters early on a wrong answer', async () => {
    const t = await start('mint_9');
    await play(t, '9_try0');
    expect(at(t, 'hunt_pearl')).toBe('t__mint_10');
  });
  it('springs the ambush during a long look at a marvel', async () => {
    const t = await start('mint_6');
    expect(JSON.stringify(t.screen)).toContain('ivory audience');
    await play(t, 'hunt_ivory_watch');
    expect(at(t, 'hunt_ivory')).toBe('t__mint_6');
    expect(Engagement.moment(t.campaign, 't__mint_hunt_ivory')).toBe('sprung');
    expect(t.campaign.history.some(e => e.combat.length)).toBe(true);
  });
  it('lets a spiked shutter buy time to see the ending and take the ruby once', async () => {
    const t = await start('mint_6', `${bag}mint_6.`);
    await play(t, 'take_item(t__nails', 'hunt_ivory_jam', 'hunt_ivory_watch', 'take_item(t__mint_hunt_ivory_gift');
    expect(at(t, 'hunt_ivory')).toBe('t__mint_hunt_ivory_pit');
    expect(offered(t, 't__mint_hunt_ivory_watch')).toBeUndefined();
    expect(t.screen.items.some(x => x.kind === 'ruby')).toBe(true);
  });
  it('unleashes every occupied pen in one fight when the gold comes down', async () => {
    const t = await start('mint_zoo');
    expect(JSON.stringify(t.screen)).toContain('Three chains');
    const packs = key.pens.map(p => `cage_${p.id}_pack`);
    const total = packs.reduce((n, p) => n + foes(t, p).length, 0);
    await play(t, 'cut_cat');
    expect(packs.map(p => at(t, p))).toEqual(packs.map(() => 't__mint_zoo'));
    expect(foes(t, packs[0])).toHaveLength(total);
    expect(t.campaign.history.some(e => e.combat.length)).toBe(true);
  });
  it('can leave every cage shut and take the gold', async () => {
    const t = await start('mint_zoo', `${bag}mint_zoo.`);
    await play(t, 'take_item(t__nails', 'wedge', 'cut_cat', 'take_item(t__mint_lion');
    expect(t.screen.items.some(x => x.kind === 'golden_torc')).toBe(true);
    for (const p of key.pens) { expect(at(t, `cage_${p.id}_pack`)).toBe(`t__mint_cage_${p.id}`); }
  });
});
