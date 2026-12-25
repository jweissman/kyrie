import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Origin } from '../presentation/source-links';

// Where each entry of the encyclopedia is read from (OR-9994, the owner's "rope-works", 24 December): the file and line
// of the record or declaration it is made of, so that an author's page can open the line in the editor. Carried on the
// book's model (BookEntry.origin), never in its words. Found by the record's key where it is defined: a JSON object
// keyed by it ("wolf": {), a record naming it ("id": "longman"), or a Kyr declaration of it (Entity steeped_willow:,
// Place imbar "Imbar"); each family looked for first in the files that hold it, the hand files before the generated.
// The files are read once, when first asked (some forty, a few milliseconds).
export class EncyclopediaOrigins {
  // Each family's files, in the order looked in (a directory: its files, by name). Tongues are read from the
  // languages package, outside the repository: they have no line to open.
  static readonly families: Record<string, string[]> = {
    background: ['data/catalog/backgrounds.json', 'data/catalog/orsino/backgrounds.json'],
    'background-kind': ['data/catalog/backgrounds.json'],
    item: ['data/catalog/items', 'data/catalog/devices.json', 'data/catalog/materials.json', 'data/catalog/plants.json'],
    ability: ['data/catalog/abilities.json', 'data/catalog/orsino/abilities.json'],
    condition: ['data/catalog/conditions.json', 'data/catalog/orsino/conditions.json'],
    trait: ['data/catalog/traits.json', 'data/rules/perks.mercy', 'data/catalog/orsino/traits.json'],
    species: ['data/catalog/monsters.json', 'data/catalog/animals.json'],
    plant: ['data/catalog/plants.json'],
    land: ['data/adventures/countries.json'],
    wonder: ['data/generation/scenes/wonders.json'],
    deity: ['data/catalog/religion.json'], domain: ['data/catalog/religion.json'],
    skill: ['data/catalog/skills.json'], ancestry: ['data/catalog/ancestries.json'],
    class: ['data/catalog/classes.json'],
    plane: ['data/imbar/planes.kyr', 'data/imbar/outer.kyr'],
    makers: ['data/generation/history/arts.json'], successors: ['data/generation/history/arts.json'],
    tradition: ['data/catalog/history.json'],
    recipe: ['data/rules/making.kyr'],
  };
  // Where a family's files hold no line for the key: the hand catalog's, then the generated one's.
  static readonly fallback = ['data/catalog'];
  private readonly files = new Map<string, Map<string, number>>();
  constructor(readonly root: string) {}
  // The origin of an entry by its id (family:key), or none where no file defines it. A thing made of its kind and a
  // variation (a fine longsword: data/catalog/item-variations.json) is read from its kind's record, its first words
  // let go one at a time, as the book files it (BookEntries.base).
  of(id: string): Origin | undefined {
    const cut = id.indexOf(':');
    if (cut < 0) { return undefined; }
    // A key as a record holds it: a god's by its name before its epithet (Veyra, Keeper of the Returning Path: veyra).
    const family = id.slice(0, cut), key = id.slice(cut + 1);
    if (!(family in EncyclopediaOrigins.families)) { return undefined; }
    if (family === 'item') {
      const table = 'data/catalog/implements.json';
      const worked = /^wand_of_(.+)$/.exec(key) ?? /^ring_of_(?:major_|greater_)?([a-z]+)_resistance$/.exec(key);
      if (worked && this.within(['data/catalog/items/implements.generated.json']).some(f => this.keys(f).has(key))) {
        const line = this.keys(table).get(worked[1]!);
        if (line) { return { file: table, line }; }
      }
    }
    const files = this.within([...EncyclopediaOrigins.families[family]!, ...EncyclopediaOrigins.fallback]);
    const named = key.replace(/,.*$/, '').replace(/[^a-zA-Z0-9]+/g, '_').toLowerCase();
    return this.found(files, key.split('_'), family === 'item') ?? this.template(files, key)
      ?? this.found(files, named.split('_'), false);
  }
  private template(files: string[], key: string): Origin | undefined {
    for (const file of files) {
      for (const [pattern, line] of this.keys(file)) {
        if (!pattern.includes('?')) { continue; }
        const expression = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&')
          .replace(/\?[a-z][a-z0-9_]*/g, '[a-z][a-z0-9_]*');
        if (new RegExp(`^${expression}$`).test(key)) { return { file, line }; }
      }
    }
  }
  private found(files: string[], words: string[], based: boolean): Origin | undefined {
    for (let i = 0; i < (based ? words.length : 1); i++) {
      const key = words.slice(i).join('_');
      for (const file of files) {
        const line = this.keys(file).get(key);
        if (line) { return { file, line }; }
      }
    }
    return undefined;
  }
  // The files a list names, a directory by its files (JSON and Kyr), in order, each once.
  private within(paths: string[]): string[] {
    const out: string[] = [];
    for (const p of paths) {
      const full = join(this.root, p);
      let dir = false;
      try { dir = statSync(full).isDirectory(); } catch { continue; }
      const files = dir ? readdirSync(full).filter(f => /\.(json|kyr|mercy)$/.test(f)).sort().map(f => `${p}/${f}`) : [p];
      for (const f of files) { if (!out.includes(f)) { out.push(f); } }
    }
    return out;
  }
  // Every key a file defines, to its line (from 1): the least indented of each, so that a record's own key is taken
  // before a field of the same name inside another.
  private keys(file: string): Map<string, number> {
    let keys = this.files.get(file);
    if (keys) { return keys; }
    keys = EncyclopediaOrigins.read(readFileSync(join(this.root, file), 'utf8'), !file.endsWith('.json'));
    this.files.set(file, keys);
    return keys;
  }
  static read(text: string, kyr: boolean): Map<string, number> {
    const keys = new Map<string, number>(), depth = new Map<string, number>();
    text.split('\n').forEach((line, i) => {
      const found = kyr ? /^(\s*)(?:Entity|Place|Kind|Creature|Item|Perk)\s+([a-z][a-z0-9_?]*)\b/.exec(line)
        : /^(\s*)"([^"]+)"\s*:\s*\{/.exec(line) ?? /^(\s*)(?:\{\s*)?"id"\s*:\s*"([^"]+)"/.exec(line)
          // What a plant yields is read from the plant's record (rowan berries, of the rowan).
          ?? /^(\s*).*"yields"\s*:\s*"([^"]+)"/.exec(line);
      if (!found) { return; }
      const indent = found[1]!.length, key = found[2]!;
      if (!keys.has(key) || indent < depth.get(key)!) { keys.set(key, i + 1); depth.set(key, indent); }
    });
    return keys;
  }
}
