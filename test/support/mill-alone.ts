import { DeclaredLines } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import type { CreatureGenerationContext } from '../../src/content';
import { OpeningHeld } from '../../src/world/opening-held';
import { StockOpenings, type OpeningManifest } from '../../src/world/stock-openings';
import { Tiny } from './tiny';

// The mill at the ford (data/openings/oubliette) played alone: its own script as lowered, its slots filled and its
// rooms set side by side in a tiny world, no country drawn round it. A second or two, where a walk of it on a drawn
// world is ten: for what is told and held within the mill. What the town makes of it is a drawn world's.
// given: what holds of it already, as of one who had learned or said it in the mill (knows(party, debt)).
export interface MillLife { seed?: string; calling?: string; reason?: string; given?: readonly string[] }
export class MillAlone {
  // The life begun in the pit, its gear taken from it as the opening takes it (OpeningHeld).
  static async start({ seed = 'tiny', calling = 'warrior', reason = 'default', given = [] }: MillLife = {}): Promise<Tiny> {
    const { source, manifest } = await StockOpenings.load(NodeBundleSource.shared, 'oubliette');
    const life = { name: 'Aud', raceId: 'human', classId: calling, perks: ['condemned'] } as CreatureGenerationContext;
    const gear = OpeningHeld.gear(life), slots: Record<string, string> = { town: 'Ford', storekeeper: 'Nan',
      reason, road: 'the road', held: OpeningHeld.lines(gear, 'cellar').join('\n'),
      held_lying: OpeningHeld.lying(gear.length, 'cellar') };
    const filled = DeclaredLines.text(source).replace(/\{(\w+)\}/g, (all, slot: string) => slots[slot] ?? all)
      .replace('Entity party: group "You".', ['Company party "You" of 1 at pit. Initially Assert unlit(pit).',
        // What is known is so (Initially's own demand of a fact known from the start).
        ...given.flatMap(call => [.../^knows\(\w+, (\w+)\)$/.exec(call)?.slice(1).map(f => `established(${f})`) ?? [], call])
          .map(call => `Initially Assert ${call}.`),
        ...manifest.contested ? manifest.rooms.map(r => `Initially Assert contested(${r.id}).`) : []].join(' '))
      // Installed, its names are its own (oubliette__shut); alone, one is the shared rules'.
      .replace(/(Entity |teaches |, )shut\b/g, '$1shut_out');
    return Tiny.start(this.placed(filled, manifest), { horizon: ['inhabitants', 'probing', 'belongings', 'bonds'], seed,
      party: [OpeningHeld.taken(life)] });
  }
  // Where each of its rooms stands, under a roof, a hill or the sky as its manifest says: the script says how they
  // join, a drawn country where. The road below it is the country's.
  private static placed(text: string, { rooms }: OpeningManifest): string {
    const all: Pick<OpeningManifest['rooms'][number], 'id' | 'under' | 'indoors'>[] = [...rooms, { id: 'road' }];
    return all.reduce((t, r, x) => t.replace(new RegExp(`(Place ${r.id} "[^"]+" is room)\\.`),
      `$1 at ${x}, 0 ${r.under ? 'underground' : r.indoors ? 'indoors' : 'outdoors'}.`), text);
  }
  // Lit at the first match, the draught behind it: Morrow come to the grate, the race full, and Kell with the key.
  static async lit(life?: MillLife): Promise<Tiny> {
    const t = await this.start(life);
    t.journey.roll('pass');
    await t.play('Turn your back', 'Strike a match');
    t.journey.roll();
    return t;
  }
  // And Morrow sent back up with nothing, Kell taken off his ladder by Wenna's ruse, and both the Hales free: Aled
  // first, so that the wheel takes nobody.
  static async freed(life?: MillLife): Promise<Tiny> {
    const t = await this.lit(life);
    t.journey.roll('pass');
    await t.play('Say nothing', 'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire', 'Take Kell',
      'To the wheel cellar', 'Gather up', 'Cut Aled', 'Draw the iron bar', 'To the wheel-pit', 'Lever');
    return t;
  }
}
