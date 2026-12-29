import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenModel } from '../src/ui/screen-model';
import { EngineHost } from '../web/engine/engine-host';
import { RowLit } from '../src/frame/row-lit';
import type { Frame } from '../src/creation/protocol';
import { Played } from './support/played';
import { Walked } from './support/walked';

// What the dead man's map marked, found, is said and seen through: the cross on the map had given a box the catalog
// calls empty, with no word of it and nothing for the finding (round 7, K 139-142).
describe('the dead man\'s map, its cross dug', () => {
  it('tells what is in the box, and is seen through', async () => {
    const s = await DrawnWorld.start('kahitude', { origin: 'map', party: [{ name: 'Wisp', raceId: 'human',
      classId: 'thief' }] }, NodeBundleSource.shared);
    const c = s.campaign, there = c.world.one('at', 'origin__cache')!;
    // The map itself is in the pack from the first, a thing carried (round 10, S: "the origin's whole point" was not).
    expect(ScreenModel.build(c).items.map(i => i.name)).toContain('a dead man\'s map');
    for (const [p, to] of Journey.way(c.world, c.world.one('at', 'party')!, there)) { await Played.leg(s, `go(${p},${to})`); }
    const choose = (re: RegExp) => PlayerView.choices(c).find(x => re.test(x.choice.id))?.choice.id;
    await Played.perform(s, choose(/^search/)!);
    const xp = () => c.readout.creatures.find(x => c.readout.partyIds.includes(x.id))!.state.experience;
    const before = xp(), event = await Played.leg(s, choose(/origin__cache/)!);
    const told = [...(event.perceptions ?? []).map(p => p.text), event.response ?? ''].join(' ');
    expect(told).toMatch(/a fold of paper: the drover's mark/);
    expect(xp()).toBeGreaterThan(before);
  }, 120000);
  // The box lay dug up at the company's feet, under "Time" beside a wait of an hour, and the page asked for somebody
  // to come to a fight that was not there (impatient-presser-v3-9, P12 and P94; OR-12677).
  it('leads to the box once it is dug up, before any help is asked for', async () => {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'map',
      party: [{ name: 'Leofric', raceId: 'human', classId: 'warrior' }] });
    for (const c of ['travel:region__s1_green', 'travel:region__s1_crypt', 'light_item(region__party_1__torch)',
      'go(region__s1_crypt_arch,region__s1_crypt_bones)', 'attack(region__s1_crypt_foe)',
      'go(region__s1_crypt_slab,region__s1_crypt_vault)']) { await Walked.fought(host, c); }
    const lit = (page: Frame) => page.question!.place!.rows.find(r => r.id === page.question!.place!.lit)!;
    const dug = await host.handle({ kind: 'perform', command: 'search(region__s1_crypt_vault)' }) as Frame;
    // The torch burns low by then, and the next light is lit before the prize is taken up (OR-12255).
    expect(lit(dug).command).toBe('light_item(region__party_1__candle)');
    const page = await host.handle({ kind: 'perform', command: lit(dug).command! }) as Frame;
    const place = page.question!.place!, row = lit(page);
    expect(row.command).toStartWith('take_item(origin__cache,');
    expect(RowLit.bears(place, row, 'undertaking')).toBe(true);
    expect(JSON.stringify(page.question!.told)).not.toContain('beyond you alone');
  }, 120000);
});
