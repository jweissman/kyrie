import type { Find, Motif } from 'kyr-cartographer';
import type { World } from 'kyr-lang';
import { Knowing } from './knowing';
import type { Screen } from './screen-types';

// A cache's contents are never inferred from its room, nor a letter from a word in its name.
export class FloorFinds {
  private static readonly motifs: Partial<Record<string, Motif>> = {
    fieldNotebook: 'book', openNotebook: 'openBook', foldedPaper: 'folded', tallyBoard: 'tally',
    sealedJar: 'jar', writingSlate: 'slate', ancient_map: 'chart', tattered_map: 'chart', faded_map: 'plan',
    dead_mans_map: 'chart', celestial_chart: 'stars', ancient_tome: 'book', tattered_tome: 'book',
    faded_tome: 'book', lost_tome: 'book', intelligent_book: 'book', spellbook: 'book', map: 'plan',
    looseCoin: 'coins', toll_silver: 'coins', simple_ring: 'ring', grave_rings: 'ring', diamond_necklace: 'necklace',
    jeweled_crown: 'crown', ancient_crown: 'crown', royal_crown: 'crown', emerald: 'jewel', ruby: 'ruby',
    star_ruby: 'ruby', sapphire: 'sapphire', crystal_orb: 'orb', keeper_mask: 'mask', chapel_plate: 'plate',
    bell_teeth: 'bell', hand_mirror: 'mirror', golden_torc: 'hoop', antique_compass: 'compass', bronze_bearing: 'cog',
    priceless_painting: 'frame', faded_painting: 'frame', unusual_seashell: 'shell', phoenix_feather: 'feather',
  };
  static of(world: World, { things, chart }: Pick<Screen, 'things' | 'chart'>): Find[] {
    const here = chart?.places.find(p => p.here)?.id;
    if (!here) { return []; }
    return things.flatMap(({ id, within }) => {
      const kind = within === undefined && Knowing.floorKind(world, here, id);
      const draw = kind && this.motifs[kind];
      return draw ? [{ id, draw }] : [];
    }).sort((a, b) => a.id.localeCompare(b.id));
  }
}
