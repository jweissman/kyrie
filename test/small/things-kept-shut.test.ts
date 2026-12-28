import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { ModuleSource } from '../../src/world/kyr-values';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionShut } from '../../src/world/region-shut';
import { SettlementWriter } from '../../src/world/settlement-writer';
import { Village } from '../../src/world/village';
import { WorldAssembler } from '../../src/world/world-assembler';
import { Tiny } from '../support/tiny';

// A town's keepers each keep something shut in the room they stand in (OR-12680): it can be forced before them, and is
// answered by who they are (OR-12574); and something of theirs is in it.
const written = (lines: string[]) => ModuleSource.text(lines).join('\n');
const towns = Array.from({ length: 10 }, (_, n) => {
  const region = WorldAssembler.region(`shut-${n}`, [0, 0]), s = Village.town(region) ?? region.settlements[0]!;
  return { region, s, text: written([...RegionShut.lines(region, s), ...RegionShut.inn(region, s)]) };
});
describe('what a town\'s keepers keep shut', () => {
  it('is a thing each in the town of every country, in the room they stand in, with something of theirs in it', () => {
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
  const manner = (text: string, id: string) => new RegExp(`manner\\(${id}, manner_(\\w+)\\)`).exec(text)![1]!;
  it('is by keepers of three manners in each town, and not the same three in every country', () => {
    for (const { s, text } of towns) { expect(new Set(RegionShut.keepers.map(k => manner(text, `${s.id}_${k}`))).size).toBe(3); }
    expect(new Set(towns.map(({ s, text }) => manner(text, `${s.id}_innkeeper`))).size).toBeGreaterThanOrEqual(4);
  });
  // A taproom with its fiddle and its cards: a row more had made its menu a page longer (test/one-menu-census). The
  // reference game's has neither.
  it('is in the shop and not the inn of a town the company begins in: three things still, and none alike', () => {
    for (const { region, s } of towns) {
      const home = region.settlements.find(x => x !== s && !ReferenceSettlement.is(region, x))!;
      const own = written(RegionShut.lines(region, home));
      const begun = written(region.settlements.flatMap(t => RegionShut.inn(region, t, home)));
      expect(begun).not.toContain(`${home.id}_shut_innkeeper`);
      const there = [...`${own}\n${begun}`.matchAll(new RegExp(`Thing ${home.id}_shut_\\w+ "([^"]+)"`, 'g'))].map(m => m[1]);
      expect([there.length, new Set(there).size]).toEqual([3, 3]);
      expect(begun).toContain(`in ${home.id}_shut_second owned by ${home.id}_merchant.`);
      // The village a life begins in keeps nothing shut, for its pages are kept spare (DR-510).
      const village = ReferenceSettlement.of(region);
      if (village) {
        const all = written([...RegionShut.lines(region, village), ...RegionShut.inn(region, village, village)]);
        expect(all).not.toContain('_shut_');
      }
    }
  });
  it('is answered by a proud keeper when it is broken open before them, and what is in it is theirs still', async () => {
    const { region, s, text } = towns.find(t => manner(t.text, `${t.s.id}_innkeeper`) === 'proud')!;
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
    expect(told()).toMatch(/Finnan comes to look at the .*‘Under my nose! Nothing for you until it is paid for\.’/);
    expect(t.world.test(ModuleWriter.call('refusesService', keeper, 'party'))).toBe(true);
    await t.perform(row(`take_out(party,${had}`)!);
    expect(told()).toContain('‘That is mine.’');
  });
});
