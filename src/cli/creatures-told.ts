import { join } from 'node:path';

// A creature as the page of beasts is told of it: as much as its body is made from (web/arenas/beasts/rule.ts), and
// whether it is one of the game's own or of the books'.
interface Told { name: string; type: string; attacks: string[]; own?: true }
interface Species { name: string; type: string; size?: string; statistics?: { weapon?: string } }

// Every creature there is, read as the site is built: those of the books, and the game's own.
export class CreaturesTold {
  private static async json<T>(...path: string[]): Promise<T> { return await Bun.file(join(...path)).json() as T; }
  static async all(root: string): Promise<Told[]> {
    const { monsters } = await this.json<{ monsters: Record<string, { name: string; type: string;
      attacks: { name: string }[] }> }>(root, 'data/sources/srd35/monsters.json');
    const own = await Promise.all(['animals', 'monsters'].map(async file =>
      (await this.json<{ species: Record<string, Species> }>(root, 'data/catalog', `${file}.json`)).species));
    return [...Object.values(monsters).map(({ name, type, attacks }): Told =>
      ({ name, type, attacks: attacks.map(a => a.name) })),
    ...Object.values(Object.assign({}, ...own) as Record<string, Species>).map(({ name, type, size = 'medium',
      statistics }): Told => ({ name, type: `${size} ${type}`, attacks: statistics?.weapon ? [statistics.weapon] : [],
      own: true }))];
  }
}
