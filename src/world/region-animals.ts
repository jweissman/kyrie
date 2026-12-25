import text from '../../data/generation/wild/animals.kyrt' with { type: 'text' };
import { Canon } from '../canon/canon';
import { Draw } from './land/draw';
import { KyrTemplates } from './kyr-template';
import { RegionGrowth } from './region-growth';
import { RegionMeetings } from './region-meetings';
import { RegionTracts } from './region-tracts';
import { RegionEcology } from './region-ecology';
import type { Region } from './region-writer';
import { RegionKey } from './region-key';
import { RegionGeography } from './region-geography';
import { Terrain } from './land/terrain';
import { Challenge } from './challenge';
import { Counted } from '../counted';

// The animals of a country met where they live (the owner, 5 November, late: an animal added to animals.json is met
// where it lives, with nothing else to write): about one stretch in eight of the open country that no meeting holds
// has an animal of its habitats, drawn by how common each is, and never more than a few dozen. What is written for one
// is the author's, in data/generation/wild/animals.kyrt.
// And the beasts that hold their ground where nothing gives them a den (RegionEcology.holding: a three-horn on the
// meadow, a brooder on the strand): a few stretches more, two or more from any road or town as every danger of the open
// country is, each with one such beast of its ground, which warns whoever comes on it and lets go whoever goes on.
export class RegionAnimals {
  static readonly template = KyrTemplates.parse(text);
  static readonly most = 30;
  // At most so many stretches hold a beast that keeps its ground, of the first so many looked at.
  static readonly few = 3;
  static readonly looked = 40;
  static lines(region: Region): string[] {
    const met = new Set(RegionMeetings.meetings(region).map(m => m.cell));
    const standing = new Set(RegionTracts.built(region).map(s => s.cell));
    const cells = RegionTracts.cells(region).filter(c => !met.has(c) && !standing.has(c));
    const chosen = Draw.ranked(`${RegionKey.of(region)}:animals`, cells).slice(0, Math.min(this.most, Math.round(cells.length / 8)));
    const lines = this.line({});
    // A kind of country known by its terrain alone (the desert, the snows) is every stretch of it.
    const country = Object.entries(Canon.habitats).filter(([, h]) => !h.covers && h.terrains?.includes(region.terrain))
      .map(([id]) => id);
    const kept = this.holding(region, cells.filter(c => !chosen.includes(c)), country);
    return [...chosen.sort((a, b) => a - b).flatMap(c => {
      const kinds = RegionEcology.seen(new Set([...RegionGrowth.habitats(region, [c]), ...country]));
      if (!kinds.length) { return []; }
      // Each kind by a key of its own (an exponential race, the least wins: OR-10361), so that an animal added to the
      // records is seen where it wins a stretch, and moves no other sighting.
      const key = `${RegionKey.of(region)}:animal:${c}`;
      const [species, s] = kinds.reduce((x, y) =>
        Draw.race(`${key}:${y[0]}`, y[1].abundance) < Draw.race(`${key}:${x[0]}`, x[1].abundance) ? y : x);
      const name = s.name.toLowerCase(), called = `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
      // Said after its name, so not its name again: "a beetle, as big as a hand", where the record's own looks begin
      // "A beetle as big as a hand" (kyrie lint's role: "a beetle, a beetle as big as a hand").
      const looks = (s.looks ?? s.description).replace(/^./, ch => ch.toLowerCase()).replace(/\.$/, '');
      return KyrTemplates.declared(lines, { a: `wa${c}`, tract: RegionTracts.id(c), species, name: called,
        looks: looks.startsWith(`${called} `) ? looks.slice(called.length + 1) : looks }, 'animals');
    }), ...kept];
  }
  // The stretches where a beast holds its ground, and which: drawn apart from the animals seen, each stretch and each
  // kind by a key of its own, so that every sighting is as it was and a kind added moves no other. One alone, or a pair
  // of a kind too slight to hold ground alone (a sail-wing).
  private static holding(region: Region, free: number[], country: string[]): string[] {
    if (!RegionEcology.holding(new Set(Object.keys(Canon.habitats))).length) { return []; }
    const land = RegionGeography.atlas(region).land, key = `${RegionKey.of(region)}:holding`;
    const busy = [...RegionGeography.roads(region).flatMap(r => r.route.cells),
      ...region.settlements.flatMap(s => s.cell === undefined ? [] : [s.cell])];
    const away = free.filter(c => busy.every(o => Terrain.distance(land, o, c) >= 2));
    const stood = Draw.ranked(key, away).slice(0, this.looked).map(c => [c, RegionEcology.holding(
      new Set([...RegionGrowth.habitats(region, [c]), ...country]))] as const).filter(([, kinds]) => kinds.length);
    return stood.slice(0, this.few).sort((a, b) => a[0] - b[0]).flatMap(([c, kinds]) => {
      const [species, s] = kinds.reduce((x, y) =>
        Draw.race(`${key}:${c}:${y[0]}`, y[1].abundance) < Draw.race(`${key}:${c}:${x[0]}`, x[1].abundance) ? y : x);
      const name = s.name.toLowerCase(), count = Challenge.of(species) < 0.5 ? 2 : 1;
      const looks = (s.looks ?? s.description).replace(/^./, ch => ch.toLowerCase()).replace(/\.$/, '');
      // A pair is told as each of its kind ("two sail-wings, each a flying animal with a skin wing…").
      // A pair takes the template's own line for how many (its section "if count").
      const values = { a: `wh${c}`, tract: RegionTracts.id(c), species, ...count > 1 ? { count: String(count) } : {},
        looks: count > 1 ? `each ${looks}` : looks,
        name: count > 1 ? `two ${Counted.plural(name)}` : `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}` };
      return KyrTemplates.declared(this.line(values), values, 'animals');
    });
  }
  // The template's declaration as its one line, of the sections these values meet (a pair's "if count" among them).
  private static line(values: Record<string, string>): string[] {
    return [`  ${KyrTemplates.met(this.template, 'animal', values).map(l => l.trim()).join(' ')}`];
  }
}
