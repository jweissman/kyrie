import type { SceneFile } from './scene-types';

// Who and what a scene script names, read from every file of its module at once (SceneLowering): the cast (the front
// matter's `cast:`, each PERSON page, each Person a fence declares), the sets (each Place) and the things (each Thing).
// A name is found by its id, by its name or a part of it ("Ysmay" for Ysmay Dreel), or by its role ("the crime boss"),
// case aside and a leading "the" aside. What no entry answers is said where it is written, never guessed.
interface Named { id: string; name: string; also: string[] }
export class SceneNames {
  readonly cast: Named[] = [];
  readonly sets: Named[] = [];
  readonly things: Named[] = [];
  // What a guard's conditions name (SceneConditions, OR-5980): the module's flags (a Relation of one), its queries and
  // measures of none, its facts (each Discovery), and each thing's states.
  readonly flags: Named[] = [];
  readonly queries: Named[] = [];
  readonly measures: Named[] = [];
  readonly facts: Named[] = [];
  readonly states = new Map<string, Set<string>>();
  // Each person's pronoun, where their Kyr gives one (`Pronouns she.`): how a line of theirs is tagged in view.
  readonly pronouns = new Map<string, string>();
  static of(files: readonly SceneFile[]): SceneNames {
    const names = new SceneNames();
    for (const f of files) { names.read(f); }
    return names;
  }
  // A SET page's head (`: the sloop-quay, room within maing at 1, 0 outdoors`): its name (in quotes where it holds a
  // comma), and what the place is, as Kyr writes it after `is`.
  static set(head: string): { name: string; is: string } | undefined {
    const m = /^:\s*("(?:[^"\\]|\\.)*"|[^,]+?)\s*,\s*(.+)$/.exec(head);
    return m ? { name: m[1]!.startsWith('"') ? JSON.parse(m[1]!) as string : m[1]!, is: m[2]!.trim() } : undefined;
  }
  // A Kyr name made of words: hyphens and spaces to underscores (`street-debts`, `The Wayworn Cult`).
  static ident(words: string): string {
    const w = words.trim();
    if (/^[A-Za-z][\w]*$/.test(w)) { return w; }
    return w.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }
  private read(f: SceneFile): void {
    for (const entry of SceneNames.list(f.front.cast ?? '')) {
      const m = /^([\w-]+)\s*(?:\(([^)]*)\))?$/.exec(entry);
      if (m) { this.add(this.cast, m[1]!, SceneNames.titled(m[1]!), m[2] ? [m[2]] : []); }
    }
    for (const b of f.lead) { if (b.kind === 'fence') { this.declared(b.text); } }
    for (const page of f.pages) {
      if (page.kind === 'PERSON') {
        const name = /^:\s*([^,]+)/.exec(page.head)?.[1]?.trim() ?? SceneNames.titled(page.id);
        this.add(this.cast, page.id, name, page.beats.flatMap(b => b.kind === 'plain'
          ? [...b.text.matchAll(/Role "([^"]*)"/g)].map(r => r[1]!) : []));
        const pronoun = page.beats.map(b => b.kind === 'plain' ? /\bPronouns (\w+)\./.exec(b.text)?.[1] : undefined)
          .find(Boolean);
        if (pronoun) { this.pronouns.set(page.id, pronoun); }
      }
      if (page.kind === 'SET') {
        this.add(this.sets, page.id, SceneNames.set(page.head)?.name ?? SceneNames.titled(page.id), []);
      }
      if (page.kind === 'THING') {
        this.add(this.things, page.id, /^:\s*([^,]+)/.exec(page.head)?.[1]?.trim() ?? SceneNames.titled(page.id), []);
        this.states.set(page.id, new Set(page.beats.flatMap(b => b.kind === 'speech'
          ? [b.speaker.toLowerCase().replace(/[- ]/g, '_')] : [])));
      }
      for (const b of page.beats) { if (b.kind === 'fence') { this.declared(b.text); } }
    }
  }
  private declared(kyr: string): void {
    for (const [, kind, id, name] of kyr.matchAll(/\b(Place|Thing|Person)\s+(\w+)\s+"([^"]*)"/g)) {
      this.add(kind === 'Place' ? this.sets : kind === 'Thing' ? this.things : this.cast, id!, name!, []);
    }
    this.conditionNames(kyr);
    for (const [, id, body] of kyr.matchAll(/\bPerson\s+(\w+)\s+"[^"]*"[^{}\n]*\{([^}]*)\}/g)) {
      const pronoun = /\bPronouns (\w+)\./.exec(body!)?.[1];
      if (pronoun) { this.pronouns.set(id!, pronoun); }
    }
  }
  // A flag, a query, a measure and a fact are named by their id, or by its words (`holinAboard`: "holin aboard"; a
  // Discovery `ear_known`: "the ear").
  private conditionNames(kyr: string): void {
    const words = SceneNames.words;
    for (const [, id] of kyr.matchAll(/\bRelation\s+(\w+)\(\s*\w+\s*\)/g)) {
      this.add(this.flags, id!, words(id!), []);
    }
    for (const [, id] of kyr.matchAll(/\bQuery\s+(\w+)\(\s*\)/g)) { this.add(this.queries, id!, words(id!), []); }
    for (const [, id] of kyr.matchAll(/\bMeasure\s+(\w+)\(\s*\)/g)) { this.add(this.measures, id!, words(id!), []); }
    for (const [, id] of kyr.matchAll(/\bDiscovery\s+(\w+)/g)) { this.add(this.facts, id!, words(id!), []); }
  }
  private static words(this: void, id: string): string {
    return id.replace(/_known$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
  }
  // Whoever or whatever has these words for its id: a thing, one of the cast, a place.
  id(words: string): string | undefined {
    const w = SceneNames.bare(words);
    return [...this.things, ...this.cast, ...this.sets].find(n => n.id.toLowerCase() === w)?.id;
  }
  // A name of the kind a condition's hole asks for, found as any other name is (SceneConditions).
  among(kind: 'flags' | 'queries' | 'measures' | 'facts', words: string): string | undefined {
    const found = SceneNames.find(this[kind], words);
    return found && (found.id === words.trim() || SceneNames.bare(found.name) === SceneNames.bare(words)
      || found.id.toLowerCase() === SceneNames.bare(words)) ? found.id : undefined;
  }
  private add(to: Named[], id: string, name: string, also: string[]): void {
    const known = to.find(n => n.id === id);
    if (known) { known.also.push(name, ...also); return; }
    to.push({ id, name, also });
  }
  static list(text: string): string[] {
    const out: string[] = [];
    let depth = 0, from = 0;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (c === '(') { depth++; } else if (c === ')') { depth--; }
      if (i === text.length || (c === ',' && depth === 0)) { out.push(text.slice(from, i).trim()); from = i + 1; }
    }
    return out.filter(Boolean);
  }
  private static titled(id: string): string {
    return id.split(/[-_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }
  static bare(words: string): string { return words.trim().toLowerCase().replace(/^the\s+/, ''); }
  private static find(among: readonly Named[], words: string): Named | undefined {
    const w = this.bare(words);
    return among.find(n => n.id.toLowerCase() === w || this.ident(w) === n.id.toLowerCase())
      ?? among.find(n => [n.name, ...n.also].some(x => this.bare(x) === w))
      ?? among.find(n => this.bare(n.name).split(/\s+/).includes(w));
  }
  person(words: string): string | undefined { return SceneNames.find(this.cast, words)?.id; }
  place(words: string): string | undefined {
    return SceneNames.find(this.sets, words)?.id ?? (/^[a-z]\w*$/.test(words.trim()) ? words.trim() : undefined);
  }
  thing(words: string): string | undefined {
    return SceneNames.find(this.things, words)?.id ?? SceneNames.find(this.cast, words)?.id;
  }
  // How a speaker is tagged ("says Ysmay"): the cast's own name where the capitals are it or a part of it, else the
  // capitals as words. Undefined where the cast knows no one by them.
  speaker(caps: string): { id: string; tag: string } | undefined {
    const who = SceneNames.find(this.cast, caps);
    if (!who) { return undefined; }
    const words = caps.toLowerCase().split(/\s+/), parts = who.name.split(/\s+/);
    const own = words.map(w => parts.find(p => p.toLowerCase() === w));
    return { id: who.id, tag: own.every(Boolean) ? own.join(' ')
      : words.map((w, i) => i && ['the', 'of', 'a'].includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ').replace(/^The /, 'the ') };
  }
  // The first of the cast a passage names by a part of their name (`Avert is looking at the Weatherwife`: Avert): who
  // a narration is about, so that their next line is tagged by their pronoun (SceneVoice).
  named(text: string): string | undefined { return this.mentions(text)[0]; }
  // Every one of the cast a passage names, in the order it names them.
  mentions(text: string): string[] {
    const found: { id: string; at: number }[] = [];
    for (const n of this.cast) {
      const at = n.name.split(/\s+/).filter(p => /^[A-Z][a-z'’-]+$/.test(p))
        .map(part => new RegExp(`\\b${part}\\b`).exec(text)?.index ?? Infinity);
      const first = Math.min(Infinity, ...at);
      if (first < Infinity) { found.push({ id: n.id, at: first }); }
    }
    return found.sort((a, b) => a.at - b.at).map(f => f.id);
  }
  // A cast member named in capitals at the start of a direction (`DIEGO, the crime boss, lumbers …`).
  introduced(direction: string): string | undefined {
    const caps = /^([A-Z][A-Z' -]*[A-Z])\b/.exec(direction)?.[1];
    return caps ? this.speaker(caps)?.id : undefined;
  }
}
