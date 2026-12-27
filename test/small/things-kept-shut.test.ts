import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { ModuleSource } from '../../src/world/kyr-values';
import { RegionShut } from '../../src/world/region-shut';
import { SettlementWriter } from '../../src/world/settlement-writer';
import { WorldAssembler } from '../../src/world/world-assembler';
import { Tiny } from '../support/tiny';

// A town's keepers each keep something shut in the room they stand in (OR-12680): it can be forced before them, and is
// answered by who they are (OR-12574); and something of theirs is in it.
const towns = Array.from({ length: 10 }, (_, n) => {
  const region = WorldAssembler.region(`shut-${n}`, [0, 0]), s = region.settlements[0]!;
  const written = (lines: string[]) => ModuleSource.text(lines).join('\n');
  const own = [...RegionShut.lines(region, s), ...RegionShut.inns({ ...region, settlements: [s] })];
  return { region, s, text: written(own), begun: written(RegionShut.inns(region, s)) };
});
describe('what a town\'s keepers keep shut', () => {
  it('is a thing each in the first town of every country, in the room they stand in, with something of theirs in it', () => {
    const drawn = new Set<string>();
    for (const { region, s, text } of towns) {
      for (const who of RegionShut.keepers) {
        const thing = `${s.id}_shut_${who}`, room = SettlementWriter.standing(region, s, who);
        const name = new RegExp(`Thing ${thing} "([^"]+)" at ${room} `).exec(text)?.[1];
        expect(name).toBeDefined();
        drawn.add(name!);
        expect(text).toContain(`in ${thing} owned by ${s.id}_${who}.`);
        expect(text).toContain(`keyholder(${s.id}_${who}, ${thing})`);
        expect(text).toContain(`manner(${s.id}_${who}, manner_`);
      }
      expect(text.match(/from locked to open needing brawn/g)?.length).toBe(3);
      expect(RegionShut.keepers.some(k => SettlementWriter.standing(region, s, k) !== `${s.id}_green`)).toBe(true);
    }
    expect(drawn.size).toBeGreaterThan(4);
  });
  // Its taproom has its fiddle and its cards: a row more had made its menu a page longer (test/one-menu-census).
  it('is nothing in the inn of the town the company begins in, and is in the inns of the others', () => {
    for (const { region, s, begun } of towns) {
      expect(begun).not.toContain(`${s.id}_shut_`);
      for (const other of region.settlements.slice(1)) { expect(begun).toContain(`Thing ${other.id}_shut_innkeeper `); }
    }
  });
  it('is answered by its keeper when it is broken open before them, and what is in it is theirs still', async () => {
    const { region, s, text } = towns[0]!;
    const rooms = [...new Set(RegionShut.keepers.map(k => SettlementWriter.standing(region, s, k)))];
    const person = (k: typeof RegionShut.keepers[number]) => `Person ${s.id}_${k} "Finnan" at
      ${SettlementWriter.standing(region, s, k)} { Role "a neighbour". Ancestry human. Peaceable. Pronouns he. }`;
    const t = await Tiny.start(`${rooms.map(r => `Place ${r} "the room" is room indoors.`).join('\n')}
      ${RegionShut.keepers.map(person).join('\n')} ${text}
      Company party "You" of 1 at ${SettlementWriter.standing(region, s, 'innkeeper')}. Goal false.`,
    { horizon: ['roles', 'station', 'probing'], party: [{ name: 'Averil', raceId: 'human', classId: 'warrior', level: 1 }] });
    const thing = `t__${s.id}_shut_innkeeper`, had = `${thing}_had`, keeper = `t__${s.id}_innkeeper`;
    const row = (act: string) => t.session.campaign.offered().find(o => o.id.startsWith(act))?.id;
    const told = () => (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    // Not a curiosity to be listened at, nor what the page leads with.
    expect([row(`take_out(party,${had}`), row(`listen(party,${thing}`)]).toEqual([undefined, undefined]);
    expect(t.glance.acts.map(a => a.subject)).not.toContain(thing);
    await t.perform(row(`change_thing(party,${thing}_break`)!);
    expect(told()).toMatch(/Finnan comes to look at the .*‘Three coin,’ and not a word more\./);
    expect(t.world.test(ModuleWriter.call('refusesService', keeper, 'party'))).toBe(true);
    await t.perform(row(`take_out(party,${had}`)!);
    expect(told()).toContain('‘That is mine.’');
  });
});
