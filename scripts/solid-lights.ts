import { join } from 'node:path';
import { SoftLight } from '../web/solids/soft-light';
import { SolidPlaces } from '../web/solids/solid-places';

// The light that comes about corners in each place made of solids, worked out as the site is built (SoftLight), beside
// the arenas' own pictures, where their page has it from (web/solids/solid-painter.ts).
export class SolidLights {
  static async put(site: string): Promise<void> {
    for (const name of SolidPlaces.names) {
      await Bun.write(join(site, `arenas/made/${name}.light`), new SoftLight(SolidPlaces.of(name)!).bytes());
    }
  }
}
