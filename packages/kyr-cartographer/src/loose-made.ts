import type { StructureThing } from './structure-types';

// What a thing is made of, for whoever would break it.
export type Stuff = 'wax' | 'wood' | 'clay' | 'iron' | 'stone' | 'cloth';

// Which kinds of things are loose, apart from how they are drawn, which a page that only asks this has no use for.
export class LooseMade {
  static readonly of: Partial<Record<StructureThing, readonly [Stuff, number]>> = { chair: ['wood', 15],
    gabledchair: ['wood', 18], pegchair: ['wood', 27], latticechair: ['wood', 14],
    bentchair: ['wood', 11], bronzechair: ['wood', 36], sailchair: ['wood', 9], stool: ['wood', 8],
    crate: ['wood', 40], barrel: ['wood', 70], urn: ['clay', 15], candles: ['wax', 6], bench: ['wood', 25],
    shelf: ['wood', 110], bier: ['stone', 500], chest: ['wood', 60], table: ['wood', 40], books: ['cloth', 9] };
}
