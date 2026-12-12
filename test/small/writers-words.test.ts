import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { ModuleSource } from 'kyr-lang';
import '../../src/campaign/node-bundle-source';
import { Content } from '../../src/content';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionWriter, type Region } from '../../src/world/region-writer';
import { RegionGrowth } from '../../src/world/region-growth';
import { RegionAnimals } from '../../src/world/region-animals';
import { RegionBorders } from '../../src/world/region-borders';
import { RegionZones } from '../../src/world/region-zones';
import { RegionMarvels } from '../../src/world/region-marvels';
import { RegionThreads } from '../../src/world/region-threads';
import { RegionRumours } from '../../src/world/region-rumours';
import { RegionFellows } from '../../src/world/region-fellows';
import { RegionGates } from '../../src/world/region-gates';
import { RegionRovers } from '../../src/world/region-rovers';
import { RegionMeetings } from '../../src/world/region-meetings';
import { RegionTracts } from '../../src/world/region-tracts';
import { RegionRoads } from '../../src/world/region-roads';
import { RegionTraffic } from '../../src/world/region-traffic';
import { RegionSights } from '../../src/world/region-sights';
import { RegionTies } from '../../src/world/region-ties';

// What the country's writers say, read as words, is what they wrote as text (OR-8360). The differential harness
// (test/generated-ir) holds the module and the game a world begun with values makes to the one its text makes; it
// never reads the words. On 14 December the writers' values landed with the game the same, and main went red: four
// specs read a writer's lines or a country's files as they were written (a regex for `Thing … is scenery`, a file's
// text for ` at s1_green.`), and found a value's line, or nothing, where the Kyr had been. Here, on one country:
// its files read whole (ModuleSource.whole, the values put back where their lines were) are the files written as
// text, byte for byte; each writer's lines read as Kyr (ModuleSource.text) are its lines written as text; and no
// spec reads a writer's lines that hold values except as Kyr, so a writer moved to values next cannot hide behind
// the game's sameness.
const writers = { RegionGrowth, RegionAnimals, RegionBorders, RegionZones, RegionMarvels, RegionThreads,
  RegionRumours, RegionFellows, RegionGates, RegionRovers, RegionMeetings, RegionTracts, RegionRoads, RegionTraffic,
  RegionSights, RegionTies } as Record<string, { lines(region: Region): string[] }>;
const region = WorldAssembler.region('a1', [0, 0]);
const asText = <T>(f: () => T): T => {
  ModuleSource.asText = true;
  try { return f(); } finally { ModuleSource.asText = false; }
};
// The writers whose lines hold values (a writer with none writes its Kyr, and some draw again each time they are
// called: the traffic's likenesses, RegionTraffic).
const valued = Object.entries(writers).filter(([, w]) => w.lines(region).some(l => ModuleSource.is(l)))
  .map(([n]) => n);
describe('a country\'s words, its declarations made as values', () => {
  it('are its files read whole, byte for byte the files written as text', () => {
    const text = asText(() => RegionWriter.files(region, null, {}, Content.vocabulary()));
    const values = RegionWriter.files(region, null, {}, Content.vocabulary());
    const read = Object.keys(values).filter(n => RegionWriter.readsAsKyr(n));
    expect(read).toEqual(Object.keys(text).filter(n => RegionWriter.readsAsKyr(n)));
    const ir = (n: string) => values[`${n}.ir.json`] ? JSON.parse(values[`${n}.ir.json`]!) : undefined;
    expect(read.filter(n => ModuleSource.whole(values[n]!, ir(n)) !== text[n])).toEqual([]);
    // And the values are most of it: the files hold little of the country's Kyr themselves.
    expect(read.filter(n => ir(n)).length).toBeGreaterThan(read.length / 2);
  }, 30000);
  it('are each writer\'s lines read as Kyr, the lines it writes as text', () => {
    expect(valued).toEqual(expect.arrayContaining(['RegionGrowth', 'RegionZones', 'RegionTracts']));
    const differ = valued.filter(n => ModuleSource.text(writers[n]!.lines(region)).join('\n')
      !== asText(() => writers[n]!.lines(region)).join('\n'));
    expect(differ).toEqual([]);
  });
  it('are read by every spec as Kyr, wherever a writer\'s lines hold values', () => {
    const raw: string[] = [];
    for (const spec of new Glob('test/**/*.test.ts').scanSync('.')) {
      readFileSync(spec, 'utf8').split('\n').forEach((line, i) => {
        const read = valued.filter(n => line.includes(`${n}.lines(`));
        if (read.length && !line.includes('ModuleSource.text(')) { raw.push(`${spec}:${i + 1} ${read.join(', ')}`); }
      });
    }
    expect(raw).toEqual([]);
  });
});
