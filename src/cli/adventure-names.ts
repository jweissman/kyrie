import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CanonicalNames } from './canonical-names';

// What a file declares: its kind (Person, Place, Kind), its id and its name.
type Given = [string, string, string];

// One world holds every authored adventure (Mission 16's XIII), so no two of them may give one name to different
// people or places: a Coyle in the Corrow and another on the Ghessil Uplands read as kin who are not (What Tessary
// Owes' W25: fourteen such names were found only by a search made by hand). A person's surname, or a one-word name,
// and a place's proper name, are each one adventure's own; first names may be shared, as in any country. The world
// itself (Imbar) is everyone's. `kyrie lint` says so as an author drafts, not a test after (the Liberty of the Ice's
// 26; A Winter in Carth's 15).
export class AdventureNames {
  static readonly root = resolve(import.meta.dir, '../../data/adventures');
  static readonly shared = new Set(['Imbar']);
  static readonly declared = /^\s*(Person|Place|Kind)\s+(\w+)\s+"([^"]+)"/gm;
  // The people a scene script's pages give, and a person's own file (OR-11753: five of one adventure's seven surnames
  // were another's, and each was said to be free).
  static readonly paged = /^PERSON (\w+): ([^,\n]+)|^person: *(\w+) *\nname: *([^,\n]+)/gm;
  static readonly titles = new Set(['Speaker', 'Precentor', 'Sir', 'Lady', 'Lord', 'Master', 'Mother', 'Father',
    'Brother', 'Sister', 'Old', 'Young', 'Captain', 'Warden', 'Steward', 'Reeve', 'Saint', 'Dame', 'Doctor']);
  // A person's surname, or the name of one called by one name; a place's name without its article, if it is a
  // proper name.
  // A kind of thing by its id, which is the world's one namespace of kinds (Fair Weather's 13: a clash found by a
  // test, not as an author drafts).
  static of(kind: string, name: string, id = ''): string[] {
    if (kind === 'Kind') { return [id]; }
    const words = name.replace(/^(the|a|an) /i, '').replace(/'s\b|’s\b/g, '').split(/\s+/);
    if (kind === 'Person') {
      const proper = words.filter(w => /^[A-Z][a-z]+$/.test(w) && !this.titles.has(w));
      return proper.length && /^[A-Z]/.test(name) && !/^The /.test(name) ? [proper.at(-1)!] : [];
    }
    return /^(the |)[A-Z]/.test(name) && !/^[A-Z][a-z]+ of /.test(name) && words.every(w => /^[A-Z]/.test(w))
      ? [words.join(' ')] : [];
  }
  // What an adventure's files declare: its Kyr's (`Person ann "Ann Holt" …`), and with every file read (whole), its
  // scene scripts' and its persons' own files' too.
  static given(dir: string, whole = false): Given[] {
    const read = whole ? /\.(kyr|scene|persona)$/ : /\.kyr$/;
    return readdirSync(dir).filter(f => read.test(f)).sort().flatMap(f => {
      const text = readFileSync(join(dir, f), 'utf8');
      const paged = f.endsWith('.kyr') ? [] : [...text.matchAll(this.paged)];
      return [...[...text.matchAll(this.declared)].map((m): Given => [m[1]!, m[2]!, m[3]!]),
        ...paged.map((m): Given => ['Person', (m[1] ?? m[3])!, (m[2] ?? m[4])!.trim()])];
    });
  }
  private static dirs(root: string): string[] {
    return readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
      .sort((a, b) => a.localeCompare(b));
  }
  // People's names against people's, places' against places' (a dog called Tip and a place called the Tip are not
  // taken for one another): each name, and the adventures that give it, with what each calls it.
  static read(root = this.root, whole = false): Map<string, Map<string, string>> {
    const names = new Map<string, Map<string, string>>();
    for (const adventure of this.dirs(root)) {
      for (const [kind, id, name] of this.given(join(root, adventure), whole)) {
        for (const n of this.of(kind, name, id).map(n => `${kind}: ${n}`)) {
          if (!names.has(n)) { names.set(n, new Map()); }
          names.get(n)!.set(adventure, name);
        }
      }
    }
    return names;
  }
  // `kyrie names Pargeter Tench …`: whether each name is free, or which adventure has it, before a page is written with
  // it (Quittance's friction 1: nine of the first twenty surnames were taken, found one at a time by the lint). --in an
  // adventure: its own names are its own ("yours"), and any two of its surnames a letter apart are said (Fendley's
  // friction: its author read "taken by Fendley (bounds)" of their own village, and had an Undler and an Undley).
  static main(args: string[]): number {
    const i = args.indexOf('--in'), own = i < 0 ? undefined : args[i + 1];
    const words = i < 0 ? args : [...args.slice(0, i), ...args.slice(i + 2)];
    if (!words.length) { return this.owned(own); }
    const names = [...this.read(this.root, true)], given = this.firsts(this.root, true), lines = words.map(w => {
      const all = names.filter(([n]) => n.replace(/^\w+: /, '').toLowerCase() === w.toLowerCase()).flatMap(([, m]) => [...m]);
      const by = all.filter(([a]) => a !== own).map(([a, said]) => `${said} (${a})`);
      const firsts = [...given.get(w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()) ?? []]
        .map(([a, said]) => `${said} (${a})`);
      const also = firsts.length ? `; as a first name, given by ${firsts.join(', ')} (advisory)` : '';
      // A name the canon gives a relation, measure or query, said too (AU-35).
      const canon = CanonicalNames.said(w);
      // "settled: free", over the line that says it is not, was read no further (Kettlewarm's friction).
      const free = all.length ? 'yours' : canon ? 'free as a person\'s or a place\'s' : 'free';
      return `${w}: ${by.length ? `taken by ${by.join(', ')}` : free}${also}${canon ? `\n${canon}` : ''}`;
    });
    console.log([...lines, ...own ? this.alike(own).map(a => `nearly alike: ${a}`) : []].join('\n'));
    return lines.some(l => l.includes(': taken by ') || l.includes("not for an adventure's own")) ? 1 : 0;
  }
  // Asked of an adventure and no name (`names --in bounds` had printed nothing, which read as all free): each of its
  // own names that another has too, and any two alike; asked of neither, how it is asked.
  private static owned(own?: string): number {
    if (!own || !existsSync(join(this.root, own))) {
      console.log(own ? `There is no adventure ${own}` : 'usage: kyrie names <Surname> <Place> ... [--in <adventure>]');
      return 1;
    }
    const mine = [...this.read(this.root, true)].filter(([, by]) => by.has(own));
    const taken = mine.map(([n, by]) => [n.replace(/^\w+: /, ''), by] as const)
      .filter(([n, by]) => by.size > 1 && !this.shared.has(n)).map(([n, by]) =>
        `${n}: taken by ${[...by].filter(([a]) => a !== own).map(([a, said]) => `${said} (${a})`).join(', ')}`);
    // And every name its files give a relation, a measure, a query, a rule or an ending that is not free, together: the
    // lint had said the first and stopped (The Hill Goes Home's friction, OR-12863).
    const canon = [...CanonicalNames.shadows(join(this.root, own)), ...CanonicalNames.doubled(join(this.root, own))];
    console.log([...taken, ...canon, ...this.alike(own).map(a => `nearly alike: ${a}`),
      `${mine.length} names of ${own}'s own, ${taken.length || 'none'} of them another's too`].join('\n'));
    return taken.length + canon.length ? 1 : 0;
  }
  // Two people of one adventure whose surnames are a letter apart, and so read as one or as kin: "Bram Undley, Mabyn
  // Undler".
  static alike(adventure: string, root = this.root): string[] {
    const dir = join(root, adventure);
    const people = !existsSync(dir) ? [] : this.given(dir, true).filter(([kind]) => kind === 'Person')
      .flatMap(([kind, , name]) => this.of(kind, name).map(n => [n, name] as const));
    const said = people.flatMap(([a, one], i) => people.slice(i + 1).filter(([b]) => this.near(a, b))
      .map(([, two]) => [one, two].sort().join(', ')));
    return [...new Set(said)].sort();
  }
  // One letter changed, added or left out, in a name of five letters or more.
  private static near(a: string, b: string): boolean {
    if (a === b || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) { return false; }
    let i = 0, j = 0;
    while (i < a.length && a[i] === b[i]) { i++; }
    while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) { j++; }
    return Math.max(a.length, b.length) - i - j <= 1;
  }
  // "Person: Coyle: Agnes Coyle (low-water), Dennet Coyle (the-patient-star)".
  static clashes(root?: string): string[] {
    return [...this.read(root)].filter(([n, by]) => by.size > 1 && !this.shared.has(n.replace(/^\w+: /, '')))
      .map(([n, by]) => `${n}: ${[...by].map(([a, said]) => `${said} (${a})`).join(', ')}`);
  }
  // Each module id the adventures declare, with the adventures that declare it: two adventures of one id are one module
  // to the engine (The Ninth Voice's friction 1, AU-19: `pellam` scaffolded over The Liberty of the Ice's).
  static modules(root = this.root): Map<string, Set<string>> {
    const ids = new Map<string, Set<string>>();
    for (const dir of readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory())) {
      for (const file of readdirSync(join(root, dir.name)).filter(f => /\.kyrt?$/.test(f))) {
        for (const m of readFileSync(join(root, dir.name, file), 'utf8').matchAll(/^\s*Module\s+(\w+)\b/gm)) {
          ids.set(m[1]!, new Set([...ids.get(m[1]!) ?? [], dir.name]));
        }
      }
    }
    return ids;
  }
  // "Module pellam: liberty-of-the-ice, pellam".
  static twice(root?: string): string[] {
    return [...this.modules(root)].filter(([, by]) => by.size > 1).map(([id, by]) => `Module ${id}: ${[...by].join(', ')}`);
  }
  // A person's first name another adventure gives a person too (The Ninth Voice's friction 3, AU-21: its choirmistress
  // Ysolde, and The Book of Faces' Registrar): advisory, as first names may be shared, but a small corpus feels it.
  static firsts(root = this.root, whole = false): Map<string, Map<string, string>> {
    const names = new Map<string, Map<string, string>>();
    // In the adventures' order by name, never the file system's (CI lists them otherwise than a desk does).
    for (const adventure of this.dirs(root)) {
      for (const [kind, , name] of this.given(join(root, adventure), whole)) {
        const first = kind === 'Person' ? this.first(name) : undefined;
        if (!first) { continue; }
        if (!names.has(first)) { names.set(first, new Map()); }
        names.get(first)!.set(adventure, name);
      }
    }
    return names;
  }
  // The first of a person's proper names where they have two or more ("Ysolde Marr"), or the one ("Ysolde").
  private static first(name: string): string | undefined {
    if (!/^[A-Z]/.test(name) || /^The /.test(name)) { return undefined; }
    return name.split(/\s+/).find(w => /^[A-Z][a-z]+$/.test(w) && !this.titles.has(w));
  }
  // "Ysolde: Ysolde (the-book-of-faces), Ysolde Venn (the-ninth-voice)", for the first names one adventure shares.
  static sharedFirsts(adventure: string, root?: string): string[] {
    return [...this.firsts(root)].filter(([, by]) => by.has(adventure) && by.size > 1)
      .map(([n, by]) => `${n}: ${[...by].map(([a, said]) => `${said} (${a})`).join(', ')}`);
  }
}
