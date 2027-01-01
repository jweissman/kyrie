import type { CityMass, CityStuff } from 'kyr-cartographer';

// What things are made of, by the number that the card knows each by (city-surface). The first are the plan's own; those
// after are what the drawing needs beside them.
export class CityStuffs {
  static readonly all = ['ashlar', 'rubble', 'brick', 'timber', 'plaster', 'marble', 'slate', 'tile', 'thatch', 'lead',
    'copper', 'cobble', 'earth', 'grass', 'gravel', 'boards', 'leaf', 'bark', 'lamp', 'cloth', 'field'] as const;
  static readonly windows = ['none', 'slits', 'small', 'tall', 'great', 'door'] as const;
  static of(stuff: CityStuff | 'leaf' | 'bark' | 'lamp' | 'cloth' | 'field'): number { return this.all.indexOf(stuff); }
  static window(kind: CityMass['windows'] | 'door'): number { return this.windows.indexOf(kind); }
}
