#!/usr/bin/env bun
// Words that do not know the world (the owner, 28 December, from ten cold runs; DR-045, OR-10213): what a module tells
// as so now that its own acts and rules can make untrue, read from its Kyr and never by playing it. Each shape:
//   stale      a line says something of someone or something now ("Kell sits on the grate", a hook's bar, "'…' says
//              Wenna" of a place) that an act, a rule, a fight or a hand can change, and its condition reads neither
//              them nor anything written with that change (Fluents.unread).
//   role       a person's own name says where or how they are held ("in the snare"), and something moves them.
//   untraced   an act or a rule kills a named person, and no line anywhere stands on their death.
//   unspoken   someone who speaks of a person who can so die, and has no word that knows it.
//   countdown  a standing line says something will come in so many minutes, and its condition reads no clock.
//   nowhere    a line sends the company to a place or a fixture in plain words ("ask at the inn", "a notice by the
//              well") that is no reference ({house}) and that nothing declared is called: OR-10213's contract
//              (ToldNames, ToldIdentity.unreached) reads the references alone.
// Precision before recall: what it cannot see is a line that names nobody ("the way is clear"), a state in the past
// tense, a name said by another word (the girl, the brute), and words an engine page writes.
// Held: the openings and every template of data/generation, read as written (AsWritten), so that no seed's draw
// moves the count (ratchets.json's standing-words.*; test/standing-words-census). The rest of data/ is only counted.
//   bun scripts/census/standing-words.ts [--list] [--rest] [--write] [path…]
//   bun scripts/census/standing-words.ts --world talirawe [--opening oubliette]    a world as it is drawn
import '../../src/boot/preload';
import type { Module, Predicate } from 'kyr-lang';
import { Ratchets } from '../ratchet-ledger';
import { AsWritten, type Written } from './standing/as-written';
import { Claims } from './standing/claims';
import { Directions } from './standing/directions';
import { Fluents, type Write } from './standing/fluents';

export type Shape = 'stale' | 'role' | 'untraced' | 'unspoken' | 'countdown' | 'nowhere';
export interface Finding { shape: Shape; id: string; who?: string; by: string[]; text: string }
// Something told: a place's line, a talk's answer or an act's words, an aim. own: the act or rule that tells it.
interface Telling { id: string; text: string; when: Predicate; place?: string; beside?: string; about?: string;
  own?: string;
  speaker?: string; topic?: true; kind: 'seen' | 'said' | 'aim' }
const always: Predicate = { kind: 'boolean', value: true };
export class StandingWords {
  static readonly shapes: Shape[] = ['stale', 'role', 'untraced', 'unspoken', 'countdown', 'nowhere'];
  static readonly fixed = new Set(['thing', 'item', 'scenery', 'passage', 'place', 'feature']);
  static readonly deaths = new Set(['dead', 'slain', 'struckDead', 'fallen', 'able']);
  // (Never the last half of a word that is joined: a brass-bound book holds nobody.)
  private static readonly restraint = new RegExp('(?<!-)\\b(?:roped|bound|chained|tied|trapped|caged|pinned|asleep|sleeping|lying|'
    + 'hanging|kneeling|waiting|standing|sitting|stuck|sits|stands|lies|waits|hangs)\\b'
    + '|\\b(?:in|behind|under) (?:(?:the|a|an) )?(?:\\w+ )?(?:water|grille|cage|pit|cell|snare|trap|net|stocks)\\b');
  private static readonly soon = new RegExp('\\b(?:in|within) (?:a few|a couple of|[a-z]+) (?:minutes?|hours?|moments?)\\b'
    + '|\\bany (?:moment|minute)\\b|\\bin a moment\\b', 'i');
  private static readonly clock = new Set(['day', 'hour', 'watch', 'untilLight', 'dark', 'warned', 'patience', 'minute']);
  readonly fluents: Fluents;
  private readonly claims: Claims;
  private readonly tellings: Telling[];
  private readonly items: Set<string>;
  // items: what lies somewhere to be taken; named: names declared beside this module, that its words may use.
  constructor(readonly module: Module, items: ReadonlySet<string> = new Set(), readonly named: readonly string[] = []) {
    this.fluents = new Fluents(module);
    this.items = new Set(module.entities.filter(e => e.type === 'item').map(e => e.id));
    for (const id of items) { this.fluents.add(id, { by: Fluents.taken, how: 'taken', facts: [] }); }
    for (const id of this.fluents.fighting()) { this.fluents.add(id, { by: Fluents.fight, how: 'fought', facts: [] }); }
    this.claims = new Claims(module, new Set(this.fluents.writes.keys()), id => this.fluents.places(id));
    this.tellings = this.told();
  }
  static of(w: Pick<Written, 'module'> & Partial<Written>, named: readonly string[] = []): Finding[] {
    return new StandingWords(w.module, w.items, named).findings();
  }
  // Where a line beside something is told: where that stands, if it only ever stands in one place.
  private room(place: string): string {
    const where = [...this.fluents.places(place)];
    return where.length === 1 ? where[0]! : place;
  }
  private told(): Telling[] {
    const m = this.module;
    return [
      ...(m.observations ?? []).map(o => ({ id: o.id, text: o.text, when: o.when, place: this.room(o.place),
        kind: 'seen' as const, beside: o.place,
        ...o.about ? { about: o.about } : {} })),
      ...m.actions.flatMap(a => [a.report, a.otherwise, a.description].filter(t => !!t).map(text => ({ id: a.id,
        own: a.id, text: text!, when: a.requires, kind: 'said' as const, ...this.fluents.standing(a.requires),
        ...a.speaker ? { speaker: a.speaker } : {}, ...a.topic ? { topic: true as const } : {} }))),
      ...(m.rules ?? []).flatMap(r => [r.say, ...(r.lines ?? []).map(l => l.text)].filter(t => !!t).slice(0, 1).map(
        () => ({ id: r.id, own: r.id, when: r.when, kind: 'said' as const, ...r.by ? { speaker: r.by } : {},
          text: r.say ?? r.lines!.map(l => l.text).join(' ') }))),
      // An aim stands no longer than until what ends it.
      ...(m.objectives ?? []).map(o => ({ id: o.id, text: o.text, kind: 'aim' as const, when: o.until
        ? { kind: 'and' as const, left: o.when, right: { kind: 'not' as const, value: o.until } } : o.when }))];
  }
  findings(): Finding[] {
    return [...this.stale(), ...this.roles(), ...this.deathsUntold(), ...this.countdowns(), ...this.nowhere()];
  }
  private stale(): Finding[] {
    return [...this.selves(), ...this.tellings.flatMap(t => [...this.claims.of(t.text, t.kind === 'seen', t)].flatMap(([who, text]) => {
      if (who === 'party' || who === t.about || who === t.beside || who === t.speaker) { return []; }
      const by = this.unread(who, t).map(w => w.by);
      return by.length ? [{ shape: 'stale' as const, id: t.id, who, by: [...new Set(by)], text }] : [];
    }))];
  }
  // A line told beside someone, of themself: that they are there is so wherever it is told, but not how they are held.
  private selves(): Finding[] {
    const people = new Set(this.module.entities.filter(e => e.type === 'group').map(e => e.id));
    const held = this.tellings.filter(t => t.beside && people.has(t.beside) && StandingWords.restraint.test(t.text));
    return held.flatMap(t => {
      const by = this.fluents.unread(t.beside!, t.when).filter(w => w.how !== 'fought').map(w => w.by);
      return by.length ? [{ shape: 'stale' as const, id: t.id, who: t.beside!, by: [...new Set(by)], text: t.text }] : [];
    });
  }
  // The changes of someone a telling knows nothing of: not one that only brings them where it is told, nor a thing
  // taken from some other place than that.
  private unread(who: string, t: Telling): Write[] {
    const writes = this.fluents.unread(who, t.when, t.own), item = this.items.has(who);
    const leaves = new Set(writes.filter(w => w.from === t.place).map(w => w.by));
    const brings = new Set(writes.filter(w => t.place && w.to === t.place && !leaves.has(w.by)).map(w => w.by));
    return writes.filter(w => !brings.has(w.by) && !(item && t.place && w.from && w.from !== t.place));
  }
  private roles(): Finding[] {
    return this.module.entities.filter(e => e.type === 'group').flatMap(e => {
      const said = [{ name: e.name.slice(e.name.indexOf(',') + 1 || e.name.length), when: StandingWords.always }, ...e.roles ?? [],
        ...(this.module.people ?? []).filter(p => p.id === e.id).flatMap(p => p.roles ?? [])
          .map(r => ({ name: r.role, when: r.when }))];
      return said.filter(r => StandingWords.restraint.test(r.name)).flatMap(r => {
        const by = [...new Set(this.fluents.unread(e.id, r.when).filter(w => w.how !== 'fought').map(w => w.by))];
        return by.length ? [{ shape: 'role' as const, id: e.id, who: e.id, by, text: r.name.trim() }] : [];
      });
    });
  }
  private knows(who: string, when: Predicate): boolean {
    const reads = this.fluents.reads(when);
    return reads.some(c => StandingWords.deaths.has(c.name) && (c.args.includes(who)
      || reads.some(m => m.name === 'memberOf' && m.args[1] === who && m.args[0] === c.args[0])));
  }
  private deathsUntold(): Finding[] {
    const people = new Map(this.module.entities.filter(e => e.type === 'group' && /^(?:[A-Z]|\{)/.test(e.name) && !/^The /.test(e.name))
      .map(e => [e.id, e]));
    return [...this.fluents.writes].filter(([who]) => people.has(who)).flatMap(([who, writes]) => {
      const by = [...new Set(writes.filter(w => ['struckDead', 'slain', 'dead'].includes(w.how)).map(w => w.by))];
      if (!by.length) { return []; }
      const traced = this.tellings.some(t => t.kind === 'seen' && this.knows(who, t.when));
      const names = Claims.names(people.get(who)!), speakers = new Map<string, Telling[]>();
      for (const t of this.tellings) {
        if (!t.topic || t.speaker === who || Claims.home(t.speaker!) !== Claims.home(who)) { continue; }
        speakers.set(t.speaker!, [...speakers.get(t.speaker!) ?? [], t]);
      }
      const silent = [...speakers].filter(([, said]) => !said.some(t => this.knows(who, t.when)) && said.some(t =>
        names.some(n => Claims.plain(t.text).includes(n)))).map(([s]) => s);
      return [...traced ? [] : [{ shape: 'untraced' as const, id: who, who, by, text: people.get(who)!.name }],
        ...silent.map(s => ({ shape: 'unspoken' as const, id: s, who, by, text: people.get(s)?.name ?? s }))];
    });
  }
  private countdowns(): Finding[] {
    return this.tellings.filter(t => t.kind !== 'said' && StandingWords.soon.test(t.text)
      && /\b(?:will|is going to|is about to|comes?|goes)\b/.test(t.text)
      && !this.fluents.reads(t.when).some(c => StandingWords.clock.has(c.name)))
      .map(t => ({ shape: 'countdown' as const, id: t.id, by: [], text: t.text }));
  }
  private nowhere(): Finding[] {
    const by = new Map<string, Set<string>>(), beside = StandingWords.words(this.named);
    return this.tellings.flatMap(t => {
      const home = Claims.home(t.id), own = by.get(home)
        ?? StandingWords.words(StandingWords.places(this.module, home));
      by.set(home, own);
      // A place's own line that tells of a notice is what shows it; a voice there sends the company to one.
      const sent = Directions.of(t.text).filter(d => t.kind !== 'seen' || /['‘]/.test(d.text));
      return sent.filter(d =>
        ![d.noun, `${d.noun}s`].some(n => own.has(n) || beside.has(n)))
        .map(d => ({ shape: 'nowhere' as const, id: t.id, who: d.noun, by: [], text: d.text }));
    });
  }
  private static words(names: readonly string[]): Set<string> {
    return new Set(names.flatMap(n => Claims.plain(n).split(/[^a-z]+/)));
  }
  // What is held: each opening, and each template of the generated country, by its folder.
  static held(): Written[] {
    const openings = ['adit', 'hole', 'oubliette', 'ravine', 'undercroft'].map(o => AsWritten.folder(`data/openings/${o}`));
    return [...openings, ...AsWritten.files('data/generation', /\.kyrt$/).flatMap(f => AsWritten.template(f))];
  }
  static async main(args: string[]): Promise<number> {
    const { StandingReport } = await import('./standing/report');
    return StandingReport.main(args);
  }
  // The names of what stands somewhere to be gone to, read or used: never a person's ("whoever keeps the inn").
  static places(m: Module, home?: string): string[] {
    return m.entities.filter(e => (home === undefined || Claims.home(e.id) === home) && this.fixed.has(e.type))
      .map(e => e.name);
  }
  static counts(found: ReadonlyMap<string, Finding[]>): Record<string, number> {
    const all = [...found.values()].flat();
    return Object.fromEntries(this.shapes.map(s => [s, all.filter(f => f.shape === s).length]));
  }
  private static key(f: Finding): string { return JSON.stringify([f.shape, f.id, f.who, f.text]); }
  static census(written = this.held()): Map<string, Finding[]> {
    const named = written.flatMap(w => this.places(w.module));
    const out = new Map<string, Finding[]>();
    for (const w of written) {
      const known = out.get(w.file) ?? [], key = StandingWords.key, said = new Set(known.map(key));
      out.set(w.file, [...known, ...this.of(w, named).filter(f => !said.has(key(f)))]);
    }
    return out;
  }
  static write(counts: Record<string, number>): void { Ratchets.update(Ratchets.falling('standing-words', counts)); }
  static readonly always = always;
}
if (import.meta.main) { process.exitCode = await StandingWords.main(process.argv.slice(2)); }
