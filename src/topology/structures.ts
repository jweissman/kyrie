import type { Structure } from 'kyr-cartographer';
import type { Entity, Module } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { InstalledBy } from '../installed-by';
import { PresentationResources } from '../ports/presentation-resources';

// A building of the world, by the record it was made from: which of the world's places each of the record's rooms is,
// and which of its passages each of the record's ways.
export interface Raised { record: Structure; rooms: ReadonlyMap<string, string>; ways: ReadonlyMap<string, string> }

// The buildings that the setting keeps as records (data/structures, DR-665), and those of them that stand in a world. A
// module that names a record among its sources has its rooms and ways by the record's own words (BuildingRecords), so
// an installation that declared every one of them is that building, and no fact of the world needs to say so.
export class Structures {
  static all(): readonly Structure[] { return PresentationResources.structures(); }
  // The building a place is a room of, as the world has it.
  static at(module: Module, place: string): Raised | undefined { return this.raised(module).get(place); }
  // Those an installation may be: the one laid for it as it came into the world (LaidRecords), or any that
  // the setting keeps.
  private static of(module: Module, installation: string): readonly Structure[] {
    const laid = module.laid?.[installation];
    return laid ? [laid as Structure] : this.all();
  }
  private static raised(module: Module): ReadonlyMap<string, Raised> {
    return HexBoundary.laid(module, 'structures', () => {
      const by = new Map<string, Map<string, string>>(), out = new Map<string, Raised>();
      for (const e of module.entities) { this.declared(by, e); }
      for (const [installation, own] of by) {
        for (const record of this.of(module, installation)) {
          const [rooms, ways] = [record.rooms, record.ways].map(all => this.found(own, all));
          if (rooms && ways) { for (const id of rooms.values()) { out.set(id, { record, rooms, ways }); } }
        }
      }
      return out;
    });
  }
  private static declared(by: Map<string, Map<string, string>>, e: Entity): void {
    const installation = InstalledBy.of(e), name = InstalledBy.as(e);
    if (installation === undefined || name === undefined) { return; }
    const own = by.get(installation) ?? new Map<string, string>();
    by.set(installation, own.set(name, e.id));
  }
  private static found(own: ReadonlyMap<string, string>,
    all: readonly { id: string }[]): Map<string, string> | undefined {
    const ids = all.map(({ id }) => [id, own.get(id)] as const);
    return ids.every((pair): pair is [string, string] => pair[1] !== undefined) ? new Map(ids) : undefined;
  }
}
