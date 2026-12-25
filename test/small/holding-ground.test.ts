import { afterEach, describe, expect, it } from 'bun:test';
import { ModuleSource, ModuleWriter } from 'kyr-lang';
import { Canon } from '../../src/canon/canon';
import { Challenge } from '../../src/world/challenge';
import type { Species } from '../../src/rules/catalog-schema';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Terrain } from '../../src/world/land/terrain';
import { RegionAnimals } from '../../src/world/region-animals';
import { RegionEcology } from '../../src/world/region-ecology';
import { RegionGeography } from '../../src/world/region-geography';
import { RegionGrowth } from '../../src/world/region-growth';
import { WorldAssembler } from '../../src/world/world-assembler';
import { BestiaryTool } from '../../src/cli/bestiary-tool';
import { Tiny } from '../support/tiny';

// A beast that holds its ground, on ground where nothing gives it a den (OR-11105). A kind that meets a company in
// some temper was placed by a den alone, and a den is a room of a work, in a cave, a barrow, a ruin or the country's
// own terrain: one whose ground is a meadow, a heath, the heights or a shore (a three-horn, a brooder on the strand)
// was drawn nowhere, and the animals seen in the open are only those that let a company be. Such a one now stands in
// a few stretches of its ground, two or more from any road or town, by its record alone, and warns before it fights.
const ox = (temperament: string, habitats: string[]): Species => ({ name: 'Moor ox', type: 'beast', kind: 'animal',
  description: 'A shaggy wild ox.', looks: 'A shaggy black ox with a white stripe down its back, head lowered.',
  statistics: { attributes: 'rolled', hitDie: 8, primary: 'strength', weapon: 'horns' }, abilities: ['charge'],
  temperament, habitats, abundance: 2, source: { kyr: true } } as unknown as Species);
const added: string[] = [];
const write = (id: string, s: Species) => { (Canon.species as Record<string, Species>)[id] = s; added.push(id); };
afterEach(() => { for (const id of added.splice(0)) { delete (Canon.species as Record<string, Species>)[id]; } });
const seeds = ['k1', 'k2', 'k3', 'k4', 'k5'];
// As the animals' one line writes it (data/generation/wild/animals.kyrt): its id says it holds its ground.
const written = new RegExp(['^\\s*Person wh(\\d+) "a moor ox" at t\\1 \\{ Role "a shaggy black ox.*"\\.',
  'Species moor_ox\\. Lair t\\1\\. \\}$'].join(' '));
const drawn = (seed: string) => {
  const region = WorldAssembler.region(seed, [0, 0]), lines = RegionAnimals.lines(region);
  return { region, lines, held: lines.filter(l => / wh\d+ /.test(l)) };
};

describe('a beast that holds its ground in the open', () => {
  it('is one that warns first, on ground that is no site\'s and no country\'s own', () => {
    const before = RegionEcology.holding(new Set(Object.keys(Canon.habitats))).map(([id]) => id);
    write('moor_ox', ox('territorial', ['meadow', 'wood']));
    write('marsh_ox', ox('defensive', ['fen', 'cave']));
    write('lurking_ox', ox('ambush', ['meadow']));
    write('shy_ox', ox('wary', ['meadow']));
    const holding = (...grounds: string[]) => RegionEcology.holding(new Set(grounds)).map(([id]) => id)
      .filter(id => !before.includes(id));
    expect(holding('meadow')).toEqual(['moor_ox']);
    // The wood, the fen and a cave give a den (a tower in a forest country, a bog, a cave): theirs are met there.
    expect(holding('wood', 'fen', 'cave')).toEqual([]);
    expect(['meadow', 'heath', 'heights', 'sea', 'wood', 'fen', 'cave'].filter(h => RegionEcology.open(h)))
      .toEqual(['meadow', 'heath', 'heights', 'sea']);
  });
  it('stands in a few stretches of its ground, away from every road and town, and moves no sighting', () => {
    const before = seeds.map(drawn);
    write('moor_ox', ox('territorial', ['meadow']));
    const after = seeds.map(drawn), oxen = after.flatMap(c => c.held).filter(l => written.test(l));
    // Every animal seen is as it was, and every other holder but where the newcomer won its stretch.
    expect(after.map(c => c.lines.filter(l => !c.held.includes(l))))
      .toEqual(before.map(c => c.lines.filter(l => !c.held.includes(l))));
    expect(after.map((c, i) => c.held.filter(l => !written.test(l) && !before[i]!.held.includes(l))))
      .toEqual(seeds.map(() => []));
    expect(oxen.length).toBeGreaterThan(2);
    for (const { region, held } of after) {
      expect(held.length).toBeLessThanOrEqual(RegionAnimals.few);
      const land = RegionGeography.atlas(region).land, busy = [...RegionGeography.roads(region).flatMap(r =>
        r.route.cells), ...region.settlements.flatMap(s => s.cell === undefined ? [] : [s.cell])];
      for (const line of held) {
        const [, cell, kind] = /Person wh(\d+) .* Species (\w+)\./.exec(line) ?? [];
        const grounds = RegionGrowth.habitats(region, [Number(cell)]);
        expect([line, Canon.creature(kind!).habitats!.some(h => grounds.has(h) && RegionEcology.open(h))])
          .toEqual([line, true]);
        expect(Math.min(...busy.map(o => Terrain.distance(land, o, Number(cell))))).toBeGreaterThanOrEqual(2);
      }
    }
  });
  // As the template writes it (data/generation/wild/animals.kyrt), with no words of its own: its kind's temper.
  it('warns a company that comes on it, in its temper\'s plain words, and lets go one that goes on', async () => {
    const beast = ModuleSource.text(KyrTemplates.group(RegionAnimals.template, 'animal', { a: 'beast', tract: 'lea',
      species: 'rhino', name: 'a rhinoceros', looks: 'a grey beast with a horn on its nose', many: '' }, 'animals'));
    const t = await Tiny.start(`
      Place stones "the fallen stones" is room at 0, 0 outdoors.
      Place lea "the lea" is room at 1, 0 outdoors.
      Passage slope "the slope" is path between stones and lea.
      Company party "You" of 1 at stones.
      ${beast.join('\n')}
      Goal false.`, { horizon: ['inhabitants'] });
    await t.perform('go(t__slope,t__lea)');
    expect(t.world.one('temperament', 't__beast')).toBe('temper_territorial');
    expect(t.screen.warned?.id).toBe('t__beast');
    expect((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toMatch(/stands its ground and watches you/);
    expect(t.world.test(ModuleWriter.call('assails', 't__beast', 'party'))).toBe(false);
    await t.perform('go(t__slope,t__stones)');
    expect([t.world.one('at', 'party'), t.world.test(ModuleWriter.call('warned', 't__beast', 'party'))])
      .toEqual(['t__stones', false]);
  });
  // The kinds placed so, each by its record's own words: how many stand, and that one who stands up to them at the
  // first level wins at least as often as not (BestiaryTool.won: the challenge measure's twelve fights).
  const placed = (kinds: readonly string[], ground: string, countries: readonly string[]) => {
    const here = RegionEcology.holding(new Set([ground])).map(([id]) => id);
    expect(kinds.filter(k => !here.includes(k))).toEqual([]);
    expect(RegionEcology.seen(new Set([ground])).map(([id]) => id).filter(id => kinds.includes(id))).toEqual([]);
    const held = countries.map(drawn).flatMap(c => c.held);
    for (const kind of kinds) {
      const own = held.filter(l => l.includes(`Species ${kind}.`)), pair = own.some(l => l.includes('Numbers 2.'));
      expect([kind, own.length > 0, pair]).toEqual([kind, true, Challenge.of(kind) < 0.5]);
      // A pair is told as each of its kind: "two sail-wings", each "a flying animal…".
      expect(own.map(l => /Person wh\d+ "(two|an?) [^"]*" at \w+ \{ Role "(each )?an? /.exec(l)?.slice(1).join()))
        .toEqual(own.map(() => pair ? 'two,each ' : `${/^[aeiou]/.test(kind) ? 'an' : 'a'},`));
      expect([kind, BestiaryTool.won(kind, 1, { warrior: 1, foes: pair ? 2 : 1 }) >= 0.5]).toEqual([kind, true]);
    }
  };
  it('the three-horn, the plate-back and the lantern-neck hold the meadows, each alone', () => {
    placed(['three_horn', 'plate_back', 'lantern_neck'], 'meadow', ['k0', 'k2', 'k4', 'k6', 'k7']);
  });
  it('the shore-brooder holds the sea\'s shore alone, and the sail-wings by the pair', () => {
    placed(['shore_brooder', 'sail_wing'], 'sea', ['k8', 'k16', 'k28']);
  });
});
