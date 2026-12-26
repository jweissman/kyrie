import { describe, expect, it } from 'bun:test';
import { TongueNames } from '../src/world/tongue-names';
import { RegionKey } from '../src/world/region-key';
import { PlaceNames } from '../src/world/place-names';
import { RegionWriter, type Region } from '../src/world/region-writer';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { CommonNames } from '../src/world/common-names';
import { Foundings } from '../src/world/founding';
import { RegionLand } from '../src/world/region-land';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { Conceptory } from 'languages';

class Regions {
  static make(ancestry: string): Region {
    const town = { id: 's1', name: 'Coldhill', feature: 'cold', affix: 'hill', size: 'village', trade: 'wool',
      inn: 'the Red Ram', innkeeper: 'Iamond', priest: 'Cy', merchant: 'Ada', traveller: 'Tam', calling: 'drover' };
    return { name: 'Frostwold', feature: 'frost', affix: 'wold', terrain: 'mountain', ancestry, domain: 'life',
      deity: 'the Mother', settlements: [town], sites: [{ id: 'w1', kind: 'cave', name: 'Fern Cave', feature: 'fern',
        affix: 'cave', hours: 1 }], wonder: { kind: 'stone', description: 'a standing stone.' } };
  }
  private static drawn?: Region[];
  // Two dozen worlds' first regions, drawn as a world draws them.
  static first(): Region[] {
    this.drawn ??= Array.from({ length: 24 }, (_, i) => WorldAssembler.region(`heartland${i}`, [0, 0]));
    return this.drawn;
  }
  // The human countries among them.
  static heartland(): Region[] { return this.first().filter(r => r.ancestry === 'human'); }
  private static next?: Region[];
  // The countries beside a first country, west of it, where each people names its own (two dozen worlds' worth).
  static beyond(): Region[] {
    this.next ??= Array.from({ length: 24 }, (_, i) => WorldAssembler.region(`heartland${i}`, [-1, 0]));
    return this.next;
  }
  // Whether a settlement's name was drawn by the languages library's conceptory from one of its town templates: a
  // word of the land, then a word for a settlement (OR-8722).
  static templated(s: { feature?: string; affix?: string }): string | undefined {
    const kinds = Conceptory.conceptKinds as Record<string, string[]>;
    return Object.entries(Conceptory.townTemplates).find(([, [land, town]]) => kinds[land!]!.includes(s.feature!)
      && kinds[town!]!.includes(s.affix!))?.[0];
  }
}

describe('generated places are named in their folk\'s tongue', () => {
  it('names a village of the human heartland in plain Common, and a dwarvish one in Khuzdul with its meaning', () => {
    const human = PlaceNames.render(Regions.make('human')), dwarf = PlaceNames.render(Regions.make('dwarf'));
    // With no land to lie by, a village is named from the words of the country it is in, by the languages library's
    // conceptory (OR-8722: the mountain's, a word for a settlement after it).
    expect(human.settlements[0]).toMatchObject({ name: 'Hillwatch', feature: 'hill', affix: 'watch' });
    expect(Regions.templated(human.settlements[0]!)).toBe('mountain');
    expect(human.settlements[0]).not.toHaveProperty('gloss');
    expect(human.settlements[0]).not.toHaveProperty('tongue');
    expect(dwarf.settlements[0]).toMatchObject({ gloss: 'cold hill', tongue: 'Khuzdul' });
    expect(dwarf.settlements[0]!.name).not.toBe('Hillwatch');
    // A part of Deem's the library's Common has no concept for ("wold") is said by the nearest it has (a hill), its
    // Westron name kept as its key; its sites in Common, said by the languages library, its words apart (OWN-51).
    expect([human.name, human.key]).toEqual(['Frosthill', 'Frostwold']);
    expect(human.sites[0]).toMatchObject({ name: 'Fern Cave', feature: 'fern', affix: 'cave' });
    expect(human.sites[0]!.gloss).toBeUndefined();
    // A Common name needs no meaning told: nothing says what one is "Common for", in a place or on the chart, where
    // only the works' old names are glossed.
    const laid = PlaceNames.render(WorldAssembler.lay(Regions.make('human'), 'frostwold'));
    const source = RegionWriter.source(laid, null, {}, CanonVocabulary.context()),
      manifest = RegionWriter.manifest(laid) as { chart: { glosses: object } };
    expect(source.split('\n').filter(l => /Observe \S+ at /.test(l) && l.includes('The name is'))).toEqual([]);
    expect(`${source}${JSON.stringify(manifest)}`).not.toContain('Common for');
    expect(Object.keys(manifest.chart.glosses).filter(id => /^s\d+$/.test(id))).toEqual([]);
    // What Deem drew a place to mean, said in Common, is there to fall back on.
    expect(CommonNames.meant({ feature: 'lofty', affix: 'town' }).map(c => c.name)).toEqual(['Hightown']);
    // A part drawn twice is said once; a heartland country is called in Common, as its villages are (OR-82: it had
    // been Westron, "Merscfaenn" for a1), and keeps the Westron name it was drawn under as the key of its draws, so
    // its land, its people and its towns are as they were.
    const fen = PlaceNames.render({ ...Regions.make('human'), name: 'Fenfen', feature: 'fen', affix: 'fen' });
    expect([fen.name, fen.gloss, fen.key]).toEqual(['Fen', undefined, 'Faenn']);
    const a1 = WorldAssembler.region('a1', [0, 0]);
    expect([a1.name, a1.key, RegionKey.of(a1)]).toEqual(['Marshfen', 'Merscfaenn', 'Merscfaenn']);
  });
  it('is the same name for the same seed', async () => {
    const [a, b] = await Promise.all([1, 2].map(() => WorldAssembler.assemble('thorn', NodeBundleSource.shared,
      { region: { terrain: 'mountain' } }))) as [Awaited<ReturnType<typeof WorldAssembler.assemble>>,
      Awaited<ReturnType<typeof WorldAssembler.assemble>>];
    expect(a.report.region.settlements.map(s => s.name)).toEqual(b.report.region.settlements.map(s => s.name));
    const first = a.report.region.settlements[0]!;
    expect(first).toMatchObject({ name: 'Havenhold', feature: 'haven', affix: 'hold' });
    expect(first).not.toHaveProperty('gloss');
  }, 60000);
  // CO-11: a cold player laughed at a statue cut from the first tree felled in Hollywood. No name our own world has
  // made its own is made, whatever its two words; the next is taken.
  it('never makes a name our own world has given a meaning to', () => {
    expect(CommonNames.land('wood', 'holly', 'forest')).toEqual([]);
    expect(CommonNames.land('wood', 'oak', 'forest')).toEqual(['Oakwood']);
    expect(CommonNames.meant({ feature: 'winter', affix: 'fell' })).toEqual([]);
    expect(CommonNames.meant({ feature: 'raven', affix: 'holm' })).toEqual([]);
  });
  // "The next town is Grassland" read as open country, the name of no place (25 December).
  it('never names a town by a word for open country', () => {
    const lands = ['grass', 'wood', 'marsh', 'fen', 'swamp', 'moss', 'lake', 'field', 'island'];
    expect(lands.flatMap(feature => CommonNames.meant({ feature, affix: 'land' }))).toEqual([]);
    expect(CommonNames.meant({ feature: 'brook', affix: 'land' }).map(c => c.name)).toEqual(['Brookland']);
  });
  // OWN-16 and OWN-30, and OR-8722: the heartland's settlements in the languages library's Common, plain names drawn
  // by its conceptory from what they lie by.
  it('names each settlement of the heartland from what it lies by, in the library\'s Common, and none like another', () => {
    let crossings = 0, river = 0, common = 0, templated = 0;
    for (const region of [...Regions.heartland(), ...Regions.beyond().filter(r => r.ancestry === 'human')]) {
      const kinds = Foundings.kinds(region), names = [region.name, ...(region.land ?? []).map(l => l.name)];
      region.settlements.forEach((s, i) => {
        expect(names.filter(n => RegionLand.confusable(s.name, n))).toEqual([]);
        names.push(s.name);
        if (s.tongue || s.seat) { return; }
        expect(s.name).toMatch(/^[A-Z][a-z]+$/);
        // Its two words are the library's concepts, said by its Common: a word of the land and a word for a
        // settlement as its town templates draw them, but for one that keeps what Deem drew it to mean.
        expect([s.name, CommonNames.concept(s.feature!) && CommonNames.concept(s.affix!)]).toEqual([s.name, true]);
        common++;
        templated += Regions.templated(s) ? 1 : 0;
        // One that is there for its crossing is named from the river's words, unless the names they give are taken.
        const marks = CommonNames.marks(region, i, kinds[i]);
        if ([...marks].some(m => m.startsWith('crossed:'))) {
          crossings++;
          river += Regions.templated(s) === 'river' ? 1 : 0;
        }
      });
    }
    expect(crossings).toBeGreaterThan(0);
    expect(river / crossings).toBeGreaterThan(0.8);
    expect(templated / common).toBeGreaterThan(0.9);
  }, 60000);
  it('keeps elves\' and dwarves\' own tongues where they settled beyond the first country, and an old name where the makers built', () => {
    // b2's country west of its first: a dwarf hold among human villages is named in Khuzdul; Holmfeallan, built round
    // the makers' work, keeps the Westron name it had in the old kingdom's day; the half-orcs' hamlet is named in
    // Common like its neighbours.
    const b2 = WorldAssembler.region('b2', [-1, 1]);
    expect(b2.settlements.map(s => [s.name, s.folk, s.tongue ?? 'Common'])).toEqual([['Grovewatch', 'human', 'Common'],
      ['Streamstead', 'human', 'Common'], ['Gladevillage', 'half_orc', 'Common'], ['Holmfeallan', 'human', 'Westron'],
      ['Barzelhatzik', 'dwarf', 'Khuzdul']]);
    expect(Foundings.of(b2, 3).kind).toBe('ancient');
    // Across the heartland beyond the first country, a name not in Common is elves', dwarves' or a people's of a
    // tongue of its own (the lizardfolk's Vyrmál: TongueNames), or as old as the makers' work it is built round.
    for (const region of Regions.beyond().filter(r => r.ancestry === 'human')) {
      const foreign = region.settlements.map((s, i) => ({ s, kind: Foundings.of(region, i).kind }))
        .filter(x => x.s.tongue);
      expect(foreign.filter(x => !['elf', 'dwarf', ...Object.keys(TongueNames.peoples)].includes(x.s.folk!)
        && x.kind !== 'ancient')).toEqual([]);
    }
    // A dwarf country is named in its own tongue, but for a world's first country, every place in Common (OR-8722).
    const first = WorldAssembler.region('b2', [0, 0]);
    expect(first.ancestry).toBe('dwarf');
    expect(first.settlements.filter(s => s.tongue)).toEqual([]);
    expect(Regions.beyond().some(r => r.ancestry === 'dwarf' && r.settlements.every(s => s.tongue === 'Khuzdul')))
      .toBe(true);
  }, 60000);
});

// The names a new life meets first are plain Common (the owner, 6 December: OR-7704): the first country and its first
// town, whatever its folk, each said by the languages library's Common from the words it means; beyond it each
// people names its own. Held as properties over a pool of seeds, not pinned names (variety over pins).
describe('the first country and its first town are named in Common', () => {
  // Its words said in Common, a word drawn twice said once (Fen), an "h" after "sh" dropped (Ashurst).
  const say = (...w: string[]) => CommonNames.tongue.translate(...w as Parameters<typeof CommonNames.tongue.translate>);
  const common = (p: { name: string; feature?: string; affix?: string }) => !!p.feature && !!p.affix
    && [say(...new Set([p.feature, p.affix])), say(p.feature, p.affix.replace(/^h/, ''))].includes(p.name);
  it('over a pool of worlds, of every folk', () => {
    const first = Regions.first();
    expect(first.some(r => r.ancestry !== 'human')).toBe(true);
    for (const r of first) {
      const town = r.settlements[0]!;
      expect([r.name, town.name, town.tongue ?? 'Common']).toEqual([r.name, town.name, 'Common']);
      expect(common({ ...r, name: r.name.replace(/ of .*/, '') })).toBe(true);
      expect(common(town) || CommonNames.meant(town).some(c => c.name === town.name)
        || !!r.seat).toBe(true);
    }
    expect(new Set(first.map(r => r.settlements[0]!.name)).size).toBeGreaterThan(first.length / 2);
    expect(new Set(first.map(r => r.name)).size).toBeGreaterThan(first.length / 3);
  }, 60000);
  it('every settlement of a first country is named in Common, whoever built it (OR-8722)', () => {
    const first = Regions.first();
    expect(first.some(r => r.ancestry !== 'human')).toBe(true);
    expect(first.flatMap(r => r.settlements.filter(s => s.tongue).map(s => s.name))).toEqual([]);
  });
});
