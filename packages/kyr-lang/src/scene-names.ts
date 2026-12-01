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
  static of(files: readonly SceneFile[]): SceneNames {
    const names = new SceneNames();
    for (const f of files) { names.read(f); }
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
      const m = /^([\w-]+)\s*(?:\(([^)]*)\))?$/.exec(entry);
      if (m) { this.add(this.cast, m[1]!, SceneNames.titled(m[1]!), m[2] ? [m[2]] : []); }
    }
    for (const b of f.lead) { if (b.kind === 'fence') { this.declared(b.text); } }
    for (const page of f.pages) {
      if (page.kind === 'PERSON') {
        const name = /^:\s*([^,]+)/.exec(page.head)?.[1]?.trim() ?? SceneNames.titled(page.id);
        this.add(this.cast, page.id, name, page.beats.flatMap(b => b.kind === 'plain'
          ? [...b.text.matchAll(/Role "([^"]*)"/g)].map(r => r[1]!) : []));
      }
      for (const b of page.beats) { if (b.kind === 'fence') { this.declared(b.text); } }
    }
  }
  private declared(kyr: string): void {
    for (const [, kind, id, name] of kyr.matchAll(/\b(Place|Thing|Person)\s+(\w+)\s+"([^"]*)"/g)) {
      this.add(kind === 'Place' ? this.sets : kind === 'Thing' ? this.things : this.cast, id!, name!, []);
    }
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
  private static bare(words: string): string { return words.trim().toLowerCase().replace(/^the\s+/, ''); }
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
  // A cast member named in capitals at the start of a direction (`DIEGO, the crime boss, lumbers …`).
  introduced(direction: string): string | undefined {
    const caps = /^([A-Z][A-Z' -]*[A-Z])\b/.exec(direction)?.[1];
    return caps ? this.speaker(caps)?.id : undefined;
  }
}
