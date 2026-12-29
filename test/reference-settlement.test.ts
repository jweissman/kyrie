import { describe, expect, it } from 'bun:test';
import { Village } from '../src/world/village';
import { WorldAssembler } from '../src/world/world-assembler';
import { RegionWriter } from '../src/world/region-writer';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { RegionUndertown } from '../src/world/region-undertown';
import { DeepSites } from '../src/world/deep/deep-sites';
import { WoodsCounsel } from '../src/world/deep/woods-counsel';
import { Canon } from '../src/canon/canon';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { QuantityLadder } from '../scripts/quantity/ladder';

// The reference game's settlement (the owner, 25 November: doc/design/direction-2026-11-25-reference-game.md §2;
// register OR-611), since 28 December a farming village (DR-510): the first settlement of a country of a terrain it is
// written for, but for the worlds the specs walk by name (kite, kahitude). A trader at the gate, a healer, a smith and
// a priest, and nothing else; the country's town, by road, has the rest (test/small/village counts both). Kite's
// Newmeet, written as before, has a chandlery, a general store, shops, a Hall, a hill of old stones, a roster of
// townsfolk and a notice of troubles under the town. The old woods lie beside the village, and the deep place under
// them is reached from the fallen stones, found by searching, and from the crypt. The country's text only, no world.
const written = (seed: string) => {
  const region = WorldAssembler.region(seed, [0, 0]), t = region.settlements[0]!.id;
  const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
  return { region, t, text, people: [...text.matchAll(new RegExp(`^\\s*Person (${t}_\\w+) `, 'gm'))].map(m => m[1]!) };
};
describe('the reference game\'s settlement', () => {
  it('is the first town of a forest country, and only of one', () => {
    const s0 = WorldAssembler.region('s0', [0, 0]), iscoed = WorldAssembler.region('iscoed', [0, 0]);
    expect([s0.terrain, ReferenceSettlement.of(s0)?.name, iscoed.terrain, ReferenceSettlement.of(iscoed)])
      .toEqual(['forest', 'Streamhold', 'marsh', undefined]); // Oakhythe, renamed in the library's Common (OR-8722)
    expect(ReferenceSettlement.is({ ...s0, at: [0, 1] } as typeof s0, s0.settlements[0]!)).toBe(false);
    // A forest world the specs walk by name keeps the first town they were written against (OR-645).
    const kite = WorldAssembler.region('kite', [0, 0]);
    expect([kite.terrain, ReferenceSettlement.of(kite)]).toEqual(['forest', undefined]);
  });
  it('has a trader, a healer, a smith and a priest, someone who would come along, and its old woods', () => {
    const { region, t, text, people } = written('s0'), town = Village.town(region)!.id;
    expect(text).toContain(`is path between ${town}_taproom and mint_stone taking 80 minutes`);
    expect(text).toContain(`Topic mint_carrier with ${town}_innkeeper`);
    expect(text).toContain(`Topic mint_advice with ${town}_priest`);
    expect(text.match(/Place mint_\d+ "/g)).toHaveLength(41);
    // No sight tells of a thing that comes by the hour and never does: a dog of bones had, by the Mint (OR-12145).
    expect(text).not.toMatch(/\b(once an|every) hour\b/i);
    // (Its road's travellers are the road's, s1_s4_way_t: not the town's.)
    // Nor whoever is come on by exploring the wild beside it (RegionExplore, OR-8560).
    const own = people.filter(p => !new RegExp(`^${t}_(wood_|wx_|ud|s\\d+_way)`).test(p));
    // The Company's hand, away below until the first return, as its old hand is (the second expedition: TownReturn;
    // OR-5443); the delver overdue; whoever is under the church; the smith's straw man, nowhere until he is set up; and
    // the twelve for hire (VillageFolk), whose hours test/small/village holds. The owner's town encounters, the card
    // table and the surveyor are the town's (DR-510).
    expect(own.filter(p => !p.startsWith(`${t}_hire_`)).sort()).toEqual([`${t}_cohand`, `${t}_crypt_foe`,
      `${t}_innkeeper`, `${t}_merchant`, `${t}_overdue`, `${t}_priest`, `${t}_smith`, `${t}_straw`,
      `${t}_traveller`, `${t}_veteran`]);
    expect(own.filter(p => p.startsWith(`${t}_hire_`))).toHaveLength(12);
    const places = [...text.matchAll(new RegExp(`^\\s*Place (${t}_\\w+) .* is room within ${t}[ .]`, 'gm'))].map(m => m[1]!);
    expect(places.sort()).toEqual([`${t}_crypt`, `${t}_crypt_bones`, `${t}_crypt_vault`, `${t}_green`,
      `${t}_room`, `${t}_shop`, `${t}_shrine`, `${t}_smithy`, `${t}_taproom`, `${t}_ud`].sort());
    // Its night names no inn, for it has none (OR-12504).
    expect(text).toMatch(new RegExp(`Observe ${t}_night .*"\\w+ is shuttered for the night\\. A lamp burns in \\w+'s house\\."`));
    // No chandlery, general store, Hall or hill, notice of troubles, nor a letter sent up.
    expect(text).not.toMatch(new RegExp(`${t}_(chandlery|general|manor|stones_top|u_notice|letter_sent_up)\\b`));
    // The loft is the long haul's (OR-1130): asked for only once the company has been below.
    expect(text).toContain(`Topic ${t}_room_rent with ${t}_innkeeper "Ask {${t}_innkeeper} for the loft, by the week" when been(actor, ${t}_ud) and not`);
    // The gate sells provisions and light, and buys valuables; the smith sells arms; the healer buys what is gathered.
    const person = (id: string) => new RegExp(`^\\s*Person ${id} [^\\n]*`, 'm').exec(text)![0];
    expect(person(`${t}_merchant`)).toMatch(/Sells rations .* Sells torch /);
    expect(person(`${t}_smith`)).toMatch(/Sells spear /);
    // And a dearer shelf, the economy's first rung (OR-1127): each at its catalog worth, beyond a start's purse.
    for (const [what, fee] of ReferenceSettlement.dearer) {
      expect(person(`${t}_smith`)).toContain(`Sells ${what} for ${fee} coin from 1.`);
      expect(Canon.items[what]?.value).toBe(fee);
      expect(fee).toBeGreaterThanOrEqual(30);
    }
    // And the town's chest, the ladder above it (OR-1124): the SRD's wonders, each at its catalog worth, one of each.
    for (const [what, fee, n] of ReferenceSettlement.chest) {
      expect(person(`${town}_innkeeper`)).toContain(`Sells ${what} for ${fee} coin from ${n}.`);
      expect([Canon.items[what]?.value, n]).toEqual([fee, 1]);
      const item = Canon.items[what]!;
      if (what === 'ring_of_spell_turning') { expect(item.modifiers?.turnOnSave).toBeTrue(); }
      else { expect(item.source?.orsino ?? item.source?.srd35).toBeTruthy(); }
      expect(item.unsupported).toBeUndefined();
      expect(item.use ?? item.modifiers).toBeTruthy();
    }
    expect(person(`${town}_innkeeper`)).toContain('Sells silvered_bracers for 80 coin from 1.');
    expect(person(`${town}_innkeeper`)).toContain('Sells ring_of_strength for 150 coin from 1.');
    // Every rung of the ladder has a ware on it, each a few times the last's dearest.
    const wares = [...ReferenceSettlement.provisions, ...ReferenceSettlement.arms, ...ReferenceSettlement.dearer,
      ...ReferenceSettlement.remedies, ...ReferenceSettlement.chest];
    const on = QuantityLadder.rungs.map(r => wares.filter(([, fee]) => fee >= r.floor && fee <= r.ceiling)
      .map(w => w[1]));
    expect(on.map(fees => fees.length > 0)).toEqual([true, true, true, true]);
    expect(Math.max(...on[0]!)).toBeLessThanOrEqual(25);
    expect([Math.max(...on[1]!), Math.min(...on[2]!), Math.max(...on[2]!), Math.min(...on[3]!)])
      .toEqual([250, 300, 1200, 2500]);
    // And no stretch of it bare: from the first rung to the ring of protection, a ware within a third again of the
    // last, so that a purse grown by a trip finds something new (nothing had stood between 150 and 250).
    const climb = [...new Set(wares.map(w => w[1]))].filter(fee => fee >= 30 && fee <= 300).sort((x, y) => x - y);
    expect(climb.filter((fee, k) => k > 0 && fee > climb[k - 1]! * 1.34)).toEqual([]);
    // The village's own shelves have a ware on every rung too, at the catalog's worth, the dearest at its gate (the
    // purse's reading and the world gate's, 29 December: its dearest had been the plate; DR-510, OR-12260).
    const village = [...ReferenceSettlement.provisions, ...ReferenceSettlement.arms, ...ReferenceSettlement.dearer,
      ...ReferenceSettlement.remedies, ...ReferenceSettlement.dear].map(([, fee]) => fee);
    const held = QuantityLadder.rungs.filter(r => village.some(fee => fee >= r.floor && fee <= r.ceiling));
    expect(held).toHaveLength(QuantityLadder.rungs.length);
    // Nor does one good trip buy the whole of a rung: 465 coin, the middling life's best of eleven, had bought the
    // second's one ring and half as much again (the world gate, 29 December; OR-13488).
    const second = QuantityLadder.rungs[2]!, on2 = village.filter(fee => fee >= second.floor && fee <= second.ceiling);
    expect(on2.reduce((sum, fee) => sum + fee, 0)).toBeGreaterThan(465);
    for (const [what, fee] of ReferenceSettlement.dear) {
      expect(person(`${t}_merchant`)).toContain(`Sells ${what} for ${fee} coin from 1.`);
      expect(Canon.items[what]?.value).toBe(fee);
    }
    expect(text).toContain(`Initially Assert buysValuables(${t}_merchant).`);
    expect(person(`${t}_innkeeper`)).toMatch(/Buys herbs for \d+ coin/);
    // The gate buys back a wonder, at half its worth, as far as the purse goes (OR-1621, OR-13292).
    expect(text).toContain(`Initially Assert dealsIn(${t}_merchant, trade_rare).`);
    expect(person(`${t}_priest`)).toMatch(/Offers lodging .* Offers healing /);
    expect(text).toContain(`Initially Assert restful(${t}_shrine).`);
    // The woods are entered from the heart; the way down is found at the fallen stones.
    expect(text).toContain(`is path between ${t}_green and ${t}_wood_edge`);
    expect(text).toMatch(new RegExp(`Passage ${t}_wood_down .* between ${t}_wood_stones and ${t}_ud hidden until ${t}_wood_door`));
  });
  it('says of the deep place under the woods only what is so there: no town over it (OR-643)', () => {
    const { t, text } = written('s0');
    const deep = text.split('\n').filter(l => new RegExp(`\\b${t}_ud`).test(l)).join('\n');
    expect(deep).toContain('the barrow under the beeches');
    // Named as it is seen, never "the old dead" as a place (OR-2760).
    expect(text).not.toMatch(/the old dead under|"the old dead"|(Into|Set out for|at) the old dead\b/);
    expect(deep.match(/under Streamhold|the town was built|smelling of the town|town's cellars/g)).toBeNull();
  });
  // By who lives there, not by one country's: what turns an edge wants a club, what burns wants fire, and where there
  // are neither the keeper says neither.
  it('has its shrine-keeper say what each depth below the first wants, once the company has been above it (OR-644)', () => {
    const said = { club: 0, fire: 0 };
    for (const seed of ['s0', 's1', 's4', 's7']) {
      const { region, t, text } = written(seed), levels = RegionUndertown.purpose(region)!.levels;
      for (const n of [2, 3]) {
        const at = `${t}_ud_${levels[n - 1]!.id}_(?!beyond)`;
        const there = new RegExp(`Person \\w+ "[^"]*" at ${at}[^}]*?Species ([\\w/]+)\\.`, 'g');
        const wants = [...text.matchAll(there)].flatMap(m => WoodsCounsel.wanted(DeepSites.defenses(m[1]!)));
        const when = `been\\(party, \\?p\\) and deepLevelOf\\(\\?p, ${t}_ud_${levels[n - 2]!.id}\\)`;
        const topic = new RegExp(`Topic ${t}_ud_counsel_${n} with ${t}_priest "Ask [^"]*" when ${when} [^]*?\\n\\s*}`)
          .exec(text)?.[0] ?? '';
        const club = wants.includes('blunt'), fire = wants.includes('fire');
        expect([seed, n, topic.includes('a club'), topic.includes('Take fire')]).toEqual([seed, n, club, fire]);
        said.club += club ? 1 : 0;
        said.fire += fire ? 1 : 0;
      }
      expect(text).toMatch(new RegExp(`Person ${t}_merchant .*Sells oil_firebomb `));
      expect(text).toMatch(new RegExp(`Person ${t}_smith .*Sells club `));
    }
    expect([said.club > 0, said.fire > 0]).toEqual([true, true]);
  });
  it('leaves a first town of another terrain as it was', () => {
    const { t, text } = written('iscoed');
    expect(text).toContain(`${t}_u_notice`);
    expect(text).not.toContain(`${t}_wood_edge`);
  });
});
