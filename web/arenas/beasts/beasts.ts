import told from './beasts.json';
import type { Beast } from './kinds';

// A beast as it is told in the data: with those measures alone that are not those of the one it is made from.
type Told = Readonly<Record<string, unknown>> & { like?: string };

// Every beast that is given by its measures, by its name.
export class Beasts {
  static readonly all: Readonly<Record<keyof typeof told.beasts, Beast>> = Beasts.read(told.beasts);
  private static read<K extends string>(all: Readonly<Record<K, Told>>): Record<K, Beast> {
    const names = Object.keys(all) as K[];
    return Object.fromEntries(names.map(name => [name, this.whole(all, name)])) as Record<K, Beast>;
  }
  private static whole(all: Readonly<Record<string, Told>>, name: string): Beast {
    const { like, ...own } = all[name]!, from = like ? this.whole(all, like) : {};
    const both: [string, unknown][] = Object.entries({ ...from, ...own });
    return Object.fromEntries(both.filter(([, v]) => v !== null)) as unknown as Beast;
  }
}
