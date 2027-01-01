import type { BuiltStuff, BuiltWindows } from './built-types';

type More = 'leaf' | 'bark' | 'lamp' | 'cloth' | 'field' | 'canvas' | 'clay' | 'rope' | 'tar';

// What things are made of, by the number that the card knows each by (built-surface). The last of them are what a
// drawing needs beside what buildings are built of.
export class BuiltStuffs {
  static readonly all: readonly (BuiltStuff | More)[] = ['ashlar', 'rubble', 'brick', 'timber', 'plaster', 'marble',
    'slate', 'tile', 'thatch', 'lead', 'copper', 'cobble', 'earth', 'grass', 'gravel', 'boards', 'leaf', 'bark', 'lamp',
    'cloth', 'field', 'canvas', 'clay', 'rope', 'tar'];
  static readonly windows: readonly (BuiltWindows | 'door')[] = ['none', 'slits', 'small', 'tall', 'great', 'door'];
  static of(stuff: BuiltStuff | More): number { return this.all.indexOf(stuff); }
  static window(kind: BuiltWindows | 'door'): number { return this.windows.indexOf(kind); }
}
