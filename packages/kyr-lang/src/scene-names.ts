import { SceneSockets } from './scene-sockets';
import type { SceneFile } from './scene-types';
// What comes before a name and is none itself.
const titles = new Set(['Mr', 'Mrs', 'Miss', 'Ms', 'Dr', 'Doctor', 'Master', 'Mistress', 'Lord', 'Lady', 'Sir', 'Dame', 'Old',
  'Young', 'Canon', 'Father', 'Mother', 'Brother', 'Sister', 'Prior', 'Abbess', 'Sergeant', 'Captain', 'Alderman',
  'Parson', 'Widow', 'Goody', 'Gammer', 'Gaffer', 'Cantor', 'Overseer', 'A', 'An', 'The']);

// Who and what a scene script names, read from every file of its module at once (SceneLowering): the cast (the front
// matter's `cast:`, each PERSON page, each Person a fence declares), the sets (each Place) and the things (each Thing).
// A name is found by its id, by its name or a part of it ("Ysmay" for Ysmay Dreel), or by its role ("the crime boss"),
// case aside and a leading "the" aside. What no entry answers is said where it is written, never guessed.
// titled: named by nothing but its id yet.
interface Named { id: string; name: string; also: string[]; roles: string[]; titled?: true }
export class SceneNames {
  readonly cast: Named[] = [];
  readonly sets: Named[] = [];
  readonly things: Named[] = [];
  // What the script's people may hold true and what tells for or against it (`claims:`, `facts:`), by the words the
  // front matter keys each by ("the legend", "his hand shakes"): what a testimony names (`you tell the children that
  // his hand shakes`).
  readonly beliefs: Named[] = [];
  // Each person's pronoun, where their Kyr gives one (`Pronouns she.`): how a line of theirs is tagged in view.
  readonly pronouns = new Map<string, string>();
  // And the module's own Kyr beside its scripts (kyr): whom and what it declares, and their pronouns, as a fence's are;
  // read after the scripts, so a script's own word for someone stands (the scene raise had left Hal Brewin, declared
  // in quell.kyr, no pronoun: "'No,' they say").
  static of(files: readonly SceneFile[], kyr: readonly string[] = []): SceneNames {
    const names = new SceneNames();
    for (const f of files) { names.read(f); }
    for (const k of kyr) { names.declared(k); }
    return names;
  }
  // A Kyr name made of words: hyphens and spaces to underscores (`street-debts`, `The Wayworn Cult`).
  static ident(words: string): string {
    const w = words.trim();
    if (/^[A-Za-z][\w]*$/.test(w)) { return w; }
    return w.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }
  private read(f: SceneFile): void {
    for (const entry of SceneNames.list(f.front.cast ?? '')) {
      // `brazier (the Brazier, she)`: how whoever has no page of their own is said, their pronoun after their name.
      const m = /^([\w-]+)\s*(?:\(([^)]*?)(?:,\s*(he|she|they|it))?\))?$/.exec(entry);
      if (m?.[3]) { this.pronouns.set(m[1]!, m[3]); }
      // `assessor (Hanne Orrow)`: a name, each word capitalised, is who they are called, and a part of it finds them as
      // their own does (HANNE); a role (`the fixer`) is found only whole.
      const named = m?.[2] && (m[3] ? /^(?:the )?[A-Z]/ : /^[A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*)*$/).test(m[2].trim());
      if (m) {
        this.add(this.cast, m[1]!, named ? m[2]!.trim() : SceneNames.titled(m[1]!),
          { roles: m[2] && !named ? [m[2]] : [], titled: !named });
      }
    }
    // `bound: merchant (the store-keeper)`: someone of the world around the script, bound to it by its installation
    // (an opening's binds), found by their role, and called by the name the world gives them ({merchant}, filled in
    // as the world tells it), as the cast is (OR-9160: whom Morrow answers to).
    // A place or a thing it is bound to is one of its sets, or its things.
    for (const { id, name, type } of SceneSockets.of(f.front.bound)) {
      const to = type === 'group' ? this.cast : type === 'place' ? this.sets
        : type === 'thing' || type === 'item' ? this.things : undefined;
      if (to) { this.add(to, id, `{${id}}`, { roles: [name] }); }
    }
    // `things: bellrope (the alarm-bell rope)`: what the script's things are called, as its cast is.
    for (const entry of SceneNames.list(f.front.things ?? '')) {
      const m = /^([\w-]+)\s*(?:\(([^)]*)\))?$/.exec(entry);
      if (m) { this.add(this.things, m[1]!, m[2]?.trim() ?? SceneNames.titled(m[1]!)); }
    }
    for (const key of ['claims', 'facts']) {
      for (const entry of SceneNames.list(f.front[key] ?? '')) {
        const m = SceneNames.held.exec(entry);
        if (m) { this.add(this.beliefs, SceneNames.ident(m[1]!), m[2]!.trim(), { also: [m[1]!] }); }
      }
    }
    for (const b of f.lead) { if (b.kind === 'fence') { this.declared(b.text); } }
    for (const page of f.pages) {
      if (page.kind === 'PERSON') {
        const name = SceneNames.headed(page.head) ?? SceneNames.titled(page.id);
        this.add(this.cast, page.id, name, { roles: page.beats.flatMap(b => b.kind === 'plain'
          ? [...b.text.matchAll(/Role "([^"]*)"/g)].map(r => r[1]!) : []) });
        const pronoun = page.beats.map(b => b.kind === 'plain' ? /\bPronouns (\w+)\./.exec(b.text)?.[1] : undefined)
          .find(Boolean);
        if (pronoun) { this.pronouns.set(page.id, pronoun); }
      }
      if (page.kind === 'THING') {
        this.add(this.things, page.id, SceneNames.headed(page.head) ?? SceneNames.titled(page.id));
      }
      for (const b of page.beats) { if (b.kind === 'fence') { this.declared(b.text); } }
    }
  }
  // A claim or a fact in the front matter: the words it is known by, then in parentheses what it says and, after `;`,
  // who holds it or what it tells for or against (`the legend (Garrick Thorne kills wolves; held by the children)`).
  static readonly held = /^([^()]+?)\s*\(([^;()]+)(?:;([^()]*))?\)$/;
  // The name a PERSON's or THING's head gives: bare, to its first comma; or quoted, where it holds a comma of its own
  // (`PERSON finder: "Odo Pannick, Finder of Wendmouth", at well_square`; OR-7827).
  static readonly headName = String.raw`"(?:[^"\\]|\\.)*"|[^,"]+?`;
  static headed(head: string): string | undefined {
    const m = new RegExp(String.raw`^:\s*(${SceneNames.headName})\s*(?:,|$)`).exec(head)?.[1]?.trim();
    return m?.startsWith('"') ? JSON.parse(m) as string : m || undefined;
  }
  private declared(kyr: string): void {
    for (const [, kind, id, name] of kyr.matchAll(/\b(Place|Thing|Person)\s+(\w+)\s+"([^"]*)"/g)) {
      this.add(kind === 'Place' ? this.sets : kind === 'Thing' ? this.things : this.cast, id!, name!);
    }
    for (const [, id, body] of kyr.matchAll(/\bPerson\s+(\w+)\s+"[^"]*"[^{}\n]*\{([^}]*)\}/g)) {
      const pronoun = /\bPronouns (\w+)\./.exec(body!)?.[1];
      if (pronoun && !this.pronouns.has(id!)) { this.pronouns.set(id!, pronoun); }
    }
  }
  private add(to: Named[], id: string, name: string,
    more: { also?: string[]; roles?: string[]; titled?: boolean } = {}): void {
    const also = more.also ?? [], roles = more.roles ?? [], titled = more.titled ? { titled: true as const } : {};
    const known = to.find(n => n.id === id);
    if (!known) { to.push({ id, name, also, roles, ...titled }); return; }
    // A name made of an id alone gives way to the one their own page has (`cast: carter (the carter)`, then `PERSON
    // carter: the carter`: "says Carter", OR-10366).
    known.also.push(known.titled ? known.name : name, ...also); known.roles.push(...roles);
    if (known.titled) { known.name = name; delete known.titled; }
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
  private static bare(words: string): string { return words.trim().toLowerCase().replace(/^the\s+/, ''); }
  // A word of a role finds whoever it is (a speaker tagged MAGPIE), but not where a thing is meant: there `tide` is the
  // tide, never Piers, a clerk of the Tide Board (the Light on Scarth Holm's `[if tide is low]`).
  private static find(among: readonly Named[], words: string, byRole = true): Named | undefined {
    return this.whole(among, words) ?? this.part(among, words, byRole);
  }
  // By its id or a name or role said whole.
  private static whole(among: readonly Named[], words: string): Named | undefined {
    const w = this.bare(words);
    return among.find(n => n.id.toLowerCase() === w || this.ident(w) === n.id.toLowerCase())
      ?? among.find(n => [n.name, ...n.also, ...n.roles].some(x => this.bare(x) === w));
  }
  // By a word of what it is called.
  private static part(among: readonly Named[], words: string, byRole: boolean): Named | undefined {
    const w = this.bare(words);
    return among.find(n => this.called(n, byRole).some(x => this.bare(x).split(/[\s,]+/).includes(w)));
  }
  private static called(n: Named, byRole: boolean): string[] {
    return byRole ? [n.name, ...n.also, ...n.roles] : [n.name, ...n.also];
  }
  person(words: string): string | undefined { return SceneNames.find(this.cast, words)?.id; }
  belief(words: string): string | undefined { return SceneNames.find(this.beliefs, words)?.id; }
  place(words: string): string | undefined {
    return SceneNames.find(this.sets, words)?.id ?? (/^[a-z]\w*$/.test(words.trim()) ? words.trim() : undefined);
  }
  // Said whole first, a thing or one of the cast, before a word inside another's name: `heron to quay` is the cast's
  // heron, never "the chained book on the heron lectern" (A Parliament of Books, OR-8672: its heron had never come).
  thing(words: string): string | undefined {
    return (SceneNames.whole(this.things, words) ?? SceneNames.whole(this.cast, words)
      ?? SceneNames.part(this.things, words, true) ?? SceneNames.part(this.cast, words, false))?.id;
  }
  // What an aim leads toward: named whole, one of the cast, a thing or a place, before a word inside another's name.
  // The Lull's own place `gap` was read as "the gap in the Shift Bridge", and the aim led nowhere. An id is read first
  // of all, whatever else is called by the word: Windfall's place `orchard` was its trees, "the orchard" (OR-13219).
  toward(words: string): string | undefined {
    const all = [this.cast, this.things, this.sets], own = all.flat().find(n => n.id === words.trim());
    const whole = all.flatMap(among => SceneNames.whole(among, words) ?? []);
    return own?.id ?? whole[0]?.id ?? this.person(words.trim()) ?? this.thing(words.trim());
  }
  // How a speaker is tagged ("says Ysmay"): the cast's own name where the capitals are it or a part of it, else the
  // capitals as words. Undefined where the cast knows no one by them. byRole: found by a word of their role too.
  // A word two of the cast are called by is whoever is in view (likely, the likeliest first), before the first of the
  // cast's: the Phoenix's THREE wardens had pleaded as "three children with a rope", and MASTER, said as Master Orlick
  // is told of, was another master (OR-9547).
  speaker(caps: string, byRole = true, likely: readonly (string | undefined)[] = []):
    { id: string; tag: string } | undefined {
    const inView = likely.flatMap(id => this.cast.filter(n => n.id === id));
    const who = SceneNames.whole(this.cast, caps) ?? SceneNames.part(inView, caps, byRole)
      ?? SceneNames.part(this.cast, caps, byRole);
    if (!who) { return undefined; }
    // One the world names (`bound:`): tagged by the name it gives them, filled in as it tells the line.
    if (/^\{\w+\}$/.test(who.name)) { return { id: who.id, tag: who.name }; }
    const words = caps.toLowerCase().split(/\s+/), parts = who.name.split(/[\s,]+/);
    const own = words.map(w => parts.find(p => p.toLowerCase() === w));
    // Written by a title alone (`MR. The west road is long.`): their whole name, since no one is spoken of as "Mr".
    if (own.every(w => w && titles.has(w)) && parts.length > own.length) { return { id: who.id, tag: who.name }; }
    // Called by what they are, "the carter", they are tagged so, and not as if it were a name.
    if (own.every(Boolean) && who.name.startsWith('the ') && words[0] !== 'the') {
      return { id: who.id, tag: `the ${own.join(' ')}` };
    }
    return { id: who.id, tag: own.every(Boolean) ? own.join(' ')
      : words.map((w, i) => i && ['the', 'of', 'a'].includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ').replace(/^The /, 'the ') };
  }
  // The first of the cast a passage names by a part of their name (`Avert is looking at the Weatherwife`: Avert): who
  // a narration is about, so that their next line is tagged by their pronoun (SceneVoice).
  named(text: string): string | undefined { return this.mentions(text)[0]; }
  // Every one of the cast a passage names, in the order it names them: where one name begins as another's does, whoever
  // is named by the most of it ("Mr Pyne wraps a loaf" is Pyne, never the first of the cast who is a Mr).
  mentions(text: string): string[] {
    const found: { id: string; at: number; words: number }[] = [];
    for (const n of this.cast) {
      const parts = n.name.split(/[\s,]+/).filter(p => /^[A-Z][a-z'’-]+$/.test(p));
      const at = parts.map(part => new RegExp(`\\b${part}\\b`).exec(text)?.index ?? Infinity);
      const first = at.reduce((least, i) => Math.min(least, i), Infinity);
      if (first < Infinity) {
        // How many words on from there are of the name, its middle ones left out or not ("Mistress Pickersgill").
        const run = text.slice(first).split(/[\s,]+/).findIndex(w => !parts.includes(w.replace(/['’]s$|[^\w'’-]+$/g, '')));
        found.push({ id: n.id, at: first, words: run < 0 ? parts.length : run });
      }
    }
    return found.filter(f => !found.some(o => o.at === f.at && o.words > f.words)).sort((x, y) => x.at - y.at)
      .map(f => f.id);
  }
  // A cast member named in capitals at the start of a direction (`DIEGO, the crime boss, lumbers …`): by their name,
  // or their role said whole, never by a word inside their role (the Banns at Hessel's chapter `SUNDAY: the third time
  // of asking` had brought on Kit Danby, "a young chairman in his Sunday coat", and been told as "Sunday: …": OR-8672).
  introduced(direction: string): string | undefined {
    const caps = /^([A-Z][A-Z' -]*[A-Z])\b/.exec(direction)?.[1];
    return caps ? this.speaker(caps, false)?.id : undefined;
  }
}
