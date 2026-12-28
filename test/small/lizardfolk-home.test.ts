import { describe, expect, it } from 'bun:test';
import tongues from 'languages';
import { FreshSeeds } from '../../src/world/fresh-seeds';
import { WorldAssembler } from '../../src/world/world-assembler';
import { ProtagonistNames } from '../../src/world/protagonist-names';
import { TongueNames } from '../../src/world/tongue-names';
import { PlaceNames } from '../../src/world/place-names';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { Content } from '../../src/content';
import { CombatProjection } from '../../src/combat-projection';
import { ItemCatalog } from '../../src/item-catalog';
import folk from '../../data/generation/scenes/folk.json';

// A playable lizardfolk, named in Vyrmál (the owner, 29 November, night: "It would be nice to have a playable race
// that spoke Draconic/was named in it"; OR-2624): the languages project's elder wyrm-speech, its names made by meaning
// and then by the name chain, a marsh country of their own named in it, and a quick way in that begins a life there.
const seed = FreshSeeds.seed((n => () => `liz${n++}`)(0), 'lizardfolk');
const home = WorldAssembler.region(seed, [0, 0]);

describe('a lizardfolk at home, named in Vyrmál', () => {
  it('reads Vyrmál from the languages project, the other tongues saying what they said before it came', () => {
    const vyrmal = tongues.getDictionary('vyrmal');
    expect([vyrmal.name, vyrmal.translate('silver', 'river'), vyrmal.translate('fire', 'stronghold')])
      .toEqual(['Vyrmál', 'Silfrá', 'Eldborg']);
    const said = (l: string) => [['cold', 'hill'], ['black', 'water'], ['silver', 'river']]
      .map(p => tongues.getDictionary(l).translate(...p as [never, never]));
    expect(said('westron')).toEqual(['Chealdholm', 'Murkwaeter', 'Seolforex']);
    expect(said('khuzdul')).toEqual(['Kargiba', 'Shiachormayim', 'Khesefnahar']);
    expect(said('aenean')).toEqual(['Frigiduscollis', 'Nigeraqua', 'Argentumflumen']);
  });
  it('names the lizardfolk and the kobolds in Vyrmál: compounds by meaning first, then the chain\'s', () => {
    expect(PlaceNames.tongues.lizardfolk).toBe('vyrmal');
    expect(PlaceNames.tongues.kobold).toBe('vyrmal');
    const names = TongueNames.people('lizardfolk')!, compounds = TongueNames.compounds('vyrmal');
    expect(compounds).toContain('Svartrklær');
    expect(compounds).toContain('Eldkambr');
    const chained = names.filter(n => !compounds.includes(n));
    expect(chained.length).toBeGreaterThan(20);
    // Apart from every compound and every name the setting gives.
    const given = new Set(Object.values(folk.given).flatMap(o => Object.values(o).flat()).map(n => n.toLowerCase()));
    expect(chained.filter(n => given.has(n.toLowerCase()) || compounds.includes(n))).toEqual([]);
  });
  // A world's first country is called in plain Common, its first town too (the owner, 6 December: OR-7704), and
  // every place in it, the lizardfolk's own settlements too (the owner, 18 December: OR-8722); its lizardfolk
  // people keep their names in Vyrmál.
  it('finds a world whose first country is a lizardfolk marsh, its towns in Common, its people in Vyrmál', () => {
    expect([home.ancestry, home.terrain]).toEqual(['lizardfolk', 'marsh']);
    expect(ReferenceSettlement.of(home)).toBeUndefined();
    expect((home as { tongue?: string }).tongue).toBeUndefined();
    expect(home.settlements.filter(s => s.tongue)).toEqual([]);
    const own = home.settlements.filter(s => s.folk === 'lizardfolk');
    expect(own.length).toBeGreaterThan(0);
    // Its lizardfolk innkeepers are named in Vyrmál.
    expect(own.filter(s => s.people?.innkeeper === 'lizardfolk')
      .every(s => TongueNames.people('lizardfolk')!.includes(s.innkeeper))).toBe(true);
  });
  // Every drawn country offers a life of the peoples who have sat, and no lizardfolk has (DR-487, OR-12854); one
  // written as a lizardfolk (play --as, the play service's character) is named and played as ever.
  it('keeps names in Vyrmál for a lizardfolk life there, which creation offers once one of them has sat', () => {
    const offered = ProtagonistNames.drawn(home, seed).lizardfolk!;
    expect([...offered.she, ...offered.he].every(n => TongueNames.people('lizardfolk')!.includes(n))).toBe(true);
    expect(ReferenceSettlement.offers(home).ancestries).toEqual([...CompanySitters.peoples]);
    expect(Content.playableRaces).toContain('lizardfolk');
  });
  it('fights as one of its people in its first fight: its hide on it, its bite beside the blade (OR-2627, OR-2628)', () => {
    const made = new Content(seed).createCreature(ItemCatalog.canon, 'liz', { raceId: 'lizardfolk', classId: 'warrior',
      name: TongueNames.people('lizardfolk')![0]! });
    const f = CombatProjection.fighter(ItemCatalog.canon, made, 'fighters');
    expect(f.name).toBe('Svartrklær');
    expect(f.equipment.hide).toBe(2);
    expect(f.abilities).toContain('bite_and_blade');
  });
});
