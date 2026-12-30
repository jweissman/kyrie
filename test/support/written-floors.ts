import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { EntityIndex, ModuleParser, Spatial, type Entity, type Module } from 'kyr-lang';
import { ModuleGraph } from '../../src/topology/module-graph';
import type { PlaceGraph } from '../../src/topology/place-graph';
import type { Cell } from '../../src/topology/plan-layout';
import { PlanPlaces } from '../../src/topology/plan-places';

export interface WrittenFloor { name: string; graph: PlaceGraph; floor: string[]; cells: ReadonlyMap<string, Cell> }

// Every floor an author wrote by hand, from the lines of data/ that say its places and its ways and nothing else of
// it: no world is made, and no adventure installed. A floor is a level of a site, or a site or a building that has
// none, as the page's plan has it (ChartModel.floor); a town and open country are not floors.
export class WrittenFloors {
  private static readonly place = /^\s*Place (\w+) ("(?:[^"\\]|\\.)*") is (\w+)(?: within (\w+))?([^.{"]*)/gm;
  private static readonly way = new RegExp('^\\s*Passage (\\w+) ("(?:[^"\\\\]|\\\\.)*") is (\\w+) between (\\w+) and (\\w+)'
    + '(?: taking \\d+ \\w+)?((?: running [\\w-]+)?)([^.{"]*)', 'gm');
  static all(root = 'data'): WrittenFloor[] { return this.modules(root).flatMap(([name, module]) => this.floors(name, module)); }
  // The places and the ways of each folder's files, as a module of their own.
  static modules(root = 'data'): [name: string, module: Module][] {
    const by = new Map<string, string>();
    for (const file of [...new Glob('**/*.kyr').scanSync(root)].sort()) {
      const text = readFileSync(`${root}/${file}`, 'utf8');
      if (/^\s*Place \w+ "/m.test(text)) { by.set(dirname(file), `${by.get(dirname(file)) ?? ''}\n${text}`); }
    }
    return [...by].map(([name, text]) => [name, this.module(text)]);
  }
  // What a place is a room of: the first about it that is no room itself.
  static of(module: Module, id: string): Entity | undefined {
    return Spatial.ancestry(EntityIndex.of(module.entities).byId, id).slice(1).find(up => up.space!.kind !== 'room');
  }
  private static module(text: string): Module {
    const places = new Map([...text.matchAll(this.place)].map(m => [m[1]!, m]));
    const above = [...places.values()].map(m => m[4]).filter(p => p && !places.has(p));
    const lines = [...places.values()].map(([, id, name, kind, within, how]) => `Place ${id} ${name} is ${kind}${
      within ? ` within ${within}` : ''}${/ (outdoors|indoors|underground)/.exec(how!)?.[0] ?? ''}.`);
    const ways = new Map([...text.matchAll(this.way)].map(m => [m[1]!, m]));
    const joined = [...ways.values()].filter(m => places.has(m[4]!) && places.has(m[5]!)).map(m =>
      `Passage ${m[1]} ${m[2]} is ${m[3]} between ${m[4]} and ${m[5]}${m[6]}${
        m[7]!.includes('hidden until') ? ' hidden until seen_it' : ''}.`);
    return ModuleParser.parse(`Module t "T" { Discovery seen_it "It is seen.". ${[...new Set(above)].map(id =>
      `Place ${id} "${id}" is region.`).join(' ')} ${[...lines, ...joined].join('\n')} Goal false. }`);
  }
  private static floors(name: string, module: Module): WrittenFloor[] {
    const by = new Map<string, string[]>();
    for (const e of module.entities) {
      if (e.space?.kind !== 'room') { continue; }
      const of = this.of(module, e.id);
      if (of && ['level', 'site', 'building'].includes(of.space!.kind)) { by.set(of.id, [...by.get(of.id) ?? [], e.id]); }
    }
    return [...by].map(([id, floor]) => ({ name: `${name}/${id}`, graph: ModuleGraph.of(module, floor[0]!), floor,
      cells: PlanPlaces.of(module, `floor ${id}`, () => new Map(floor.map(r => [r, r]))) }));
  }
}
