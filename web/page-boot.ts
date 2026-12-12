import { Kyrie } from '../src/Kyrie';
import { Composition } from '../src/world/compose/composition';

// Kyrie booted in a page before anything is asked of it (each page's entry imports this first: the reader, the
// compositions, the lookbook's specimens): the setting and its paintings given, nothing carried, no store on disk.
Kyrie.boot({ realiser: Composition.realiser, store: false });
