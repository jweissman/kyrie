import { join } from 'node:path';
import { ArenaBook } from './arenas/arena-book';
import { SoftLight } from '../web/solids/soft-light';
import { SolidPlaces } from '../web/solids/solid-places';

// The light that comes about corners in each place made of solids, worked out as the site is built (SoftLight), beside
// the arenas' own pictures, where their page has it from (web/solids/solid-painter.ts).
export class SolidLights {
  // shown: the arenas that a site shows, so that no light is made for a place that nobody can come to.
  static async put(site: string, shown: readonly { kind: string; key: string }[]): Promise<void> {
    const names = new Set(shown.flatMap(({ kind, key }) => ArenaBook.all.laid(kind, key).storeyed?.solids?.of ?? []));
    for (const name of names) {
      await Bun.write(join(site, `arenas/made/${name}.light`), new SoftLight(SolidPlaces.of(name)!).bytes());
    }
  }
}
