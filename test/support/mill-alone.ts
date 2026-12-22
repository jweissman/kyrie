import { DeclaredLines } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StockOpenings } from '../../src/world/stock-openings';
import { Tiny } from './tiny';

// The mill at the ford (data/openings/oubliette) played alone: its own script as lowered, its slots filled and its
// four places set side by side in a tiny world, no country drawn round it. A second or two, where a walk of it on a
// drawn world is ten: for what is told and held within the mill. What the town makes of it is a drawn world's.
export class MillAlone {
  private static readonly slots: Record<string, string> = { town: 'Ford', held: '', storekeeper: 'Nan', reason: 'default',
    road: 'the road' };
  // Where each of its rooms stands: the script says how they join, a drawn country where.
  private static readonly rooms = ['pit', 'cellar', 'yard', 'road'];
  static async start(seed = 'tiny'): Promise<Tiny> {
    const { source } = await StockOpenings.load(NodeBundleSource.shared, 'oubliette');
    const filled = DeclaredLines.text(source).replace(/\{(\w+)\}/g, (all, slot: string) => MillAlone.slots[slot] ?? all)
      .replace('Entity party: group "You".', 'Company party "You" of 1 at pit. Initially Assert unlit(pit).')
      // Installed, its names are its own (oubliette__shut); alone, one is the shared rules'.
      .replace(/(Entity |teaches |, )shut\b/g, '$1shut_out');
    const placed = MillAlone.rooms.reduce((text, id, x) => text.replace(new RegExp(`(Place ${id} "[^"]+" is room)\\.`),
      `$1 at ${x}, 0 ${x < 2 ? 'underground' : 'outdoors'}.`), filled);
    return Tiny.start(placed, { horizon: ['inhabitants', 'probing', 'belongings', 'bonds'], seed });
  }
  // Lit at the first match, Kell taken off his ladder, the rats beaten and both the Hales free.
  static async freed(): Promise<Tiny> {
    const t = await MillAlone.start();
    t.journey.roll('pass');
    await t.play('Turn your back', 'Strike a match', 'Ask Wenna how to get out', 'Bank the fire', 'Take Kell',
      'To the wheel-race cellar', 'Attack', 'Take the iron bar', 'Lever up', 'Cut Aled');
    return t;
  }
}
