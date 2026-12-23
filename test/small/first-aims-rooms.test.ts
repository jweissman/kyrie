import { describe, expect, it } from 'bun:test';
import { FirstAims } from '../../src/world/first-aims';
import { ModuleSource } from '../../src/world/kyr-values';
import { RegionUndertown } from '../../src/world/region-undertown';
import { WorldAssembler } from '../../src/world/world-assembler';

// The rooms the first aims ask of a town's workings are read from the troubles drawn for it, no line written (OR-7850):
// they are the rooms the country does write there, in every town of a country.
describe('the first aims\' rooms', () => {
  it('are those the town\'s undertown is written with', () => {
    let held = 0;
    for (const seed of ['aims-1', 'aims-2']) {
      const region = WorldAssembler.region(seed, [0, 0]);
      for (const s of region.settlements.filter(x => RegionUndertown.noticed(region, x))) {
        const written = ModuleSource.text(RegionUndertown.lines(region, s)).join('\n');
        const has = (r: string) => written.includes(`Place ${s.id}_u_${r} `), rooms = FirstAims.rooms(region, s);
        expect(rooms).toEqual({ found: FirstAims.found.filter(has), explored: FirstAims.explored.filter(has) });
        held += rooms.found.length;
      }
    }
    expect(held).toBeGreaterThan(3);
  });
});
