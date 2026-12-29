import { describe, expect, it } from 'bun:test';
import { Histories } from '../src/world/history/histories';
import { ModuleSource } from '../src/world/kyr-values';
import { RegionUndertown } from '../src/world/region-undertown';
import { RegionWriter } from '../src/world/region-writer';
import { WorldAssembler } from '../src/world/world-assembler';

// Who made the deep place under the old woods is told alike at its door, in its halls and in the country's history
// (OR-13438; the impatient presser's v3-11, P59 and P130): of a people the country's history had not, its halls had
// been sung whole by the Stone-Singers, who used no chisel, and dressed by the Water-Wardens on the marks at its door.
describe('the makers of the deep under the old woods', () => {
  it('are one people, on the marks at its door and in the history they teach', () => {
    for (const seed of ['nuvabefu', 's0']) {
      const region = WorldAssembler.region(seed, [0, 0]), art = RegionUndertown.art(region), a = Histories.arts[art]!;
      // Neither country has them for its own.
      expect(region.history!.makers.map(m => m.art)).not.toContain(art);
      const text = ModuleSource.text(RegionUndertown.lines(region, region.settlements[0]!)).join('\n');
      const marks = /Observe \w+_makers_learned [^\n]* "([^"\n]+)" teaches (\w+)\./.exec(text)!;
      expect(marks.slice(1)).toEqual([`${a.craft} ${a.belief}`, `history_${art}`]);
      expect(text.split(`Discovery history_${art} `)).toHaveLength(2);
      expect(text).toContain(`Discovery history_${art}_fate "How ${a.epithet} ended: `);
      // And the country gives it, for a life sent to them (an order's errand imports it) to begin.
      expect(RegionWriter.manifest(region).exports).toEqual(expect.objectContaining({ [`history_${art}`]: expect.anything(),
        [`history_${art}_fate`]: expect.anything() }));
    }
  });
});
