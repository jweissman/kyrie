import { existsSync, readFileSync } from 'node:fs';
import { PortClaims } from './claims';
import type { PortSupport } from './support';
import { Unsayable } from './unsayable';

// One life of an old spec, read statement by statement into the dialect's: how it began (its seed, its company), and
// each play, roll, coin and claim (scripts/spec-port.ts).
export interface Life {
  seed: string; campaign?: string; party?: string; lines: string[]; told: number; dropped: number; from?: string;
}
// An opening a helper of several statements stands for (OR-5760): its company and its plays.
export interface PortOpening { party?: string; lines: string[] }
export interface PortScope {
  claims: PortClaims; walks: Map<string, string[]>; walkNames: Map<string, string>; values: Record<string, unknown>;
  campaign: string; prefix: string; seed: string; adventure: string; walkFile: Record<string, string[]>;
  openings: Map<string, PortOpening>; stem: string; support: PortSupport;
  // A campaign of the support's fixtures a spec is played in, copied into the specs' folder: its source by its name.
  copies: Map<string, string>;
}
export class PortLives {
  readonly lives = new Map<string, Life>();
  readonly marks = new Map<string, string>();
  private static readonly then = new RegExp('^City\\.start\\(([\\s\\S]*?)\\)\\.then\\(async (\\w+) => \\{ await \\2\\.play\\(([\\s\\S]*?)\\); return \\2; \\}\\)$');
  private static readonly some = new RegExp('^\\w+\\.choices\\(\\)\\.some\\(c => (?:\\/(\\^Pack)\\/\\.test\\(c\\.full\\) && )?\\/(.+?)\\/i?\\.test\\(c\\.(label|full)\\)\\)$');
  constructor(readonly scope: PortScope) {}
  statement(text: string): void {
    // A curried helper called whole (await talked('a')()) is the helper called.
    const s = text.replace(/^(\s*\/\/[^\n]*(\n|$))+/, '').trim().replace(/^((?:const|let)\s+\w+\s*=\s*await\s+\w+\([^()]*\))\(\)$/, '$1');
    if (!s) { return; }
    const begun = /^(?:const|let)\s+(\w+)\s*=\s*await\s+([\w.]+)\(([\s\S]*)\)$/.exec(s);
    if (begun) { this.begin(begun[1]!, begun[2]!, PortClaims.split(begun[3]!)); return; }
    const acted = /^(?:await\s+)?(\w+)\.(play|step|fight|fixture|roll|coin|until)\(([\s\S]*)\)$/.exec(s);
    if (acted && this.lives.has(acted[1]!)) {
      this.act(this.lives.get(acted[1]!)!, acted[2]!, PortClaims.split(acted[3]!));
      return;
    }
    // A support's play given the journey first (await Calamy.play(j, ...steps)).
    const handed = /^(?:await\s+)?[A-Z]\w*\.play\((\w+),\s*([\s\S]*)\)$/.exec(s);
    if (handed && this.lives.has(handed[1]!)) { this.act(this.lives.get(handed[1]!)!, 'play', PortClaims.split(handed[2]!)); return; }
    if (s.startsWith('expect(')) { this.expect(s); return; }
    // Several marks in one (const from = j.taken.length, w = j.watch()).
    const several = /^const\s+([\s\S]+)$/.exec(s);
    const declared = several ? PortClaims.split(several[1]!) : [];
    if (declared.length > 1 && declared.every(d => /^\w+\s*=[^=]/.test(d))) {
      for (const d of declared) { this.statement(`const ${d}`); }
      return;
    }
    // Where the page stands, for the words told since (const from = j.taken.length: Mark page.).
    const paged = /^const\s+(\w+)\s*=\s*(\w+)\.taken\.length$/.exec(s);
    if (paged && this.lives.has(paged[2]!)) {
      this.marks.set(paged[1]!, 'page');
      this.lives.get(paged[2]!)!.lines.push('Mark page.');
      return;
    }
    // A measure marked, for a claim of how it changes (const g0 = City.gold(j)).
    const marked = /^const\s+(\w+)\s*=\s*([\s\S]+)$/.exec(s);
    const who = marked && [...this.lives.keys()].find(n => new RegExp(`\\b${n}\\b`).test(marked[2]!));
    if (marked && who && !marked[2]!.includes(',') ) {
      const measure = this.scope.claims.measure(marked[2]!);
      this.marks.set(marked[1]!, measure);
      this.lives.get(who)!.lines.push(`Mark ${measure}.`);
      return;
    }
    throw new Unsayable(`a statement the dialect has no words for: ${s.slice(0, 100)}`);
  }
  private value(text: string): unknown {
    const names = Object.keys(this.scope.values);
    try {
      return new Function(...names, `return (${text});`)(...names.map(n => this.scope.values[n])) as unknown;
    } catch { throw new Unsayable(`a value not written out: ${text}`); }
  }
  private begin(name: string, how: string, args: string[]): void {
    // A helper of the file's that begins a life and plays a way (const start = (seed, party, way) =>
    // City.start(seed, party).then(async j => { await j.play(...way); return j; })).
    const body = this.scope.claims.inline(how, args)?.trim();
    const then = body && PortLives.then.exec(body);
    if (then) {
      this.begin(name, 'City.start', PortClaims.split(then[1]!));
      this.act(this.lives.get(name)!, 'play', PortClaims.split(then[3]!));
      return;
    }
    if (this.scope.claims.helpers.get(how)?.block) { this.open(name, how, args); return; }
    // A helper of one call that begins a life (const as = (c, b) => Pellam.start(home, 'lisk', Pellam.one(c, b))).
    const begun = body && PortClaims.call(body);
    if (begun && /\.start$/.test(begun.callee) && begun.callee !== how) {
      this.begin(name, begun.callee, begun.args);
      return;
    }
    const journey = this.scope.support.journey(how, args);
    if (journey) { this.begin(name, 'Journey.start', journey); return; }
    const life: Life = { seed: this.scope.seed, lines: [], told: 0, dropped: 0 };
    if (how === 'City.start' || how === 'Reach.start' && !args.length) {
      life.seed = (how === 'City.start' ? this.at(args, 0) : undefined) ?? life.seed;
      if (args[1]) { life.party = this.party((this.value(args[1]) as { party?: unknown[] }).party ?? []); }
    } else if (how === 'Journey.start' || how === 'Reach.start') {
      life.seed = this.at(args, 1) ?? (how === 'Journey.start' ? 'journey' : life.seed);
      // A campaign of the adventure's fixtures, now in its specs' folder.
      const dirs = [this.scope.adventure, this.scope.support.fixtures].filter(Boolean).join('|');
      const own = new RegExp(`^(?:test/fixtures/(?:${dirs})|data/adventures/${this.scope.adventure}/specs)/([\\w.-]+\\.campaign\\.json)$`)
        .exec(this.at(args, 0) ?? '')?.[1];
      if (own && /"bundle":\s*"(?!\.\.\/)/.test(readFileSync(this.at(args, 0)!, 'utf8'))) {
        throw new Unsayable(`a campaign of a module of its own fixtures: ${this.at(args, 0)}`);
      }
      if (own) {
        life.campaign = own;
        this.scope.copies.set(own, this.at(args, 0)!);
      } else if (this.at(args, 0) !== this.scope.campaign) {
        throw new Unsayable(`a campaign of its own: ${this.at(args, 0)}`);
      }
      const options = args[2] ? this.value(args[2]) as { party?: unknown[]; source?: unknown } : {};
      if (options.source) { throw new Unsayable('a stand-in source for the campaign\'s modules'); }
      if (options.party?.length) { life.party = this.party(options.party); }
    } else if (how === 'Ds.start') {
      if (args[2]) { life.seed = this.at(args, 2)!; }
      if (args[0]) { life.party = `${(this.value(args[0]) as string[]).join(', ')} at level ${this.at(args, 1) ?? 4}`; }
    } else { throw new Unsayable(`a life begun some other way: ${how}`); }
    this.lives.set(name, life);
  }
  // A life begun by a helper of several statements: the helper played as a life of its own, its plays an opening of
  // the file's (the same plays, the same opening), and the life begun from it on its seed, with its company where the
  // opening's is not its own.
  private open(name: string, how: string, args: string[]): void {
    const body = PortClaims.split(PortClaims.decomment(this.scope.claims.inline(how, args)!), ';');
    const first = /^(?:const|let)\s+(\w+)\s*=\s*await\s+([\w.]+)\(([\s\S]*)\)$/.exec(body[0] ?? '');
    const back = /^return\s+(\w+)$/.exec(body.at(-1) ?? '');
    if (!first || back?.[1] !== first[1]) { throw new Unsayable(`a helper that does not begin and return a life: ${how}`); }
    const inner = new PortLives(this.scope), me = first[1]!;
    inner.begin(me, first[2]!, PortClaims.split(first[3]!));
    for (const st of body.slice(1, -1)) { inner.statement(st); }
    const sub = inner.lives.get(me)!;
    if (sub.from || sub.lines.some(l => !/^(Play|Roll|Coin|Fight) /.test(l))) { throw new Unsayable(`a helper that claims: ${how}`); }
    const same = [...this.scope.openings].find(([, o]) => o.lines.join() === sub.lines.join()
      && (o.party === sub.party || !!sub.party));
    let id = same?.[0] ?? `${this.scope.stem.replace(/-/g, '_')}_${how}`;
    for (let n = 2; !same && this.scope.openings.has(id); n++) { id = `${this.scope.stem.replace(/-/g, '_')}_${how}_${n}`; }
    if (!same) { this.scope.openings.set(id, { lines: sub.lines, ...sub.party ? { party: sub.party } : {} }); }
    const party = this.scope.openings.get(id)!.party;
    this.lives.set(name, { seed: sub.seed, lines: [], told: 0, dropped: 0, from: id,
      ...sub.campaign ? { campaign: sub.campaign } : {},
      ...sub.party && sub.party !== party ? { party: sub.party } : {} });
  }
  private at(args: string[], i: number): string | undefined {
    return args[i] !== undefined ? String(this.value(args[i]!)) : undefined;
  }
  // A company, written as the dialect writes it: each member's ancestry (if not human), calling and background, at
  // one level; a member with more than these (a name that matters, a kit) is not said.
  private party(members: unknown[]): string {
    const all = members as { name?: string; raceId: string; classId: string; level?: number; backgroundId?: string }[];
    const levels = new Set(all.map(m => m.level));
    if (levels.size > 1) { throw new Unsayable('a company of several levels'); }
    const more = all.flatMap(m => Object.keys(m).filter(k => !['name', 'raceId', 'classId', 'level', 'backgroundId'].includes(k)));
    if (more.length) { throw new Unsayable(`a company member's ${more[0]}`); }
    const level = [...levels][0];
    return `${all.map(m => PortLives.member(m)).join(', ')}${level ? ` at level ${level}` : ''}`;
  }
  private static member(m: { raceId: string; classId: string; backgroundId?: string }): string {
    return `${m.raceId === 'human' ? '' : `${m.raceId} `}${m.classId}${m.backgroundId ? ` (${m.backgroundId})` : ''}`;
  }
  private act(life: Life, verb: string, args: string[]): void {
    switch (verb) {
      case 'roll': life.lines.push(`Roll ${args[0] ? String(this.value(args[0])) : 'free'}.`); return;
      case 'coin': life.lines.push(`Coin ${String(this.value(args[0]!))}.`); return;
      case 'fight': life.lines.push(`Fight ${JSON.stringify(String(this.value(args[0]!)))}.`); return;
      case 'until': {
        if (!this.scope.support.waits || args.length !== 1) { throw new Unsayable(`a wait of the support's own: until(${args.join(', ')})`); }
        life.lines.push(`Play ${JSON.stringify(`=${String(this.value(args[0]!))}`)}.`);
        return;
      }
      case 'fixture': {
        const [name, ...phases] = args.map(a => String(this.value(a)));
        this.fixture(name!);
        const all = Object.keys(this.scope.walkFile).filter(k => k.startsWith(`${name}_`));
        life.lines.push(`Play ${(phases.length ? phases.map(p => `${name}_${p.replace(/[^\w]/g, '_')}`) : all).join(', ')}.`);
        return;
      }
    }
    const moves = args.flatMap(a => this.moves(a));
    life.lines.push(`Play ${moves.join(', ')}.`);
  }
  // A fixture of the support's, its phases taken into the adventure's walks (<name>_<phase>) where they are not yet.
  private fixture(name: string): void {
    const walks = this.scope.walkFile, file = `test/fixtures/${this.scope.support.fixtures}/${name}.json`;
    if (Object.keys(walks).some(k => k.startsWith(`${name}_`)) || !this.scope.support.fixtures || !existsSync(file)) { return; }
    const phases = JSON.parse(readFileSync(file, 'utf8')) as Record<string, string[]> | string[];
    if (Array.isArray(phases)) { throw new Unsayable(`a fixture of no phases: ${name}`); }
    for (const [phase, steps] of Object.entries(phases)) { walks[`${name}_${phase.replace(/[^\w]/g, '_')}`] = steps; }
  }
  // A play's argument: a label, a walk spread whole (named), or steps made by a call (written out).
  private moves(arg: string): string[] {
    const spread = /^\.\.\.\s*([\w.]+)!?$/.exec(arg)?.[1];
    if (spread && this.scope.walkNames.has(spread)) { return [this.scope.walkNames.get(spread)!]; }
    const v = arg.startsWith('...') ? this.value(arg.slice(3).replace(/!$/, '')) : this.value(arg);
    const steps = Array.isArray(v) ? v as unknown[] : [v];
    if (!steps.every(x => typeof x === 'string')) { throw new Unsayable(`a play not written out: ${arg}`); }
    const goes = this.scope.support.goes;
    return (steps as string[]).map(x => JSON.stringify(goes && x.startsWith('go:') ? `>${this.scope.prefix}__${x.slice(3)}` : x));
  }
  private expect(s: string): void {
    let depth = 0, end = -1;
    for (let i = 'expect'.length; i < s.length; i++) {
      depth += s[i] === '(' ? 1 : s[i] === ')' ? -1 : 0;
      if (depth === 0) { end = i; break; }
    }
    const inner = s.slice('expect('.length, end), rest = /^\.(not\.)?(\w+)\(([\s\S]*)\)$/.exec(s.slice(end + 1));
    if (!rest) { throw new Unsayable(`an expectation the dialect has no words for: ${s.slice(0, 100)}`); }
    const who = [...this.lives.keys()].find(n => new RegExp(`\\b${n}\\b`).test(inner));
    if (!who) { throw new Unsayable(`an expectation of no life: ${s.slice(0, 100)}`); }
    const life = this.lives.get(who)!;
    // At most one check of the page's words (the doctrine): a second is held out before it is read.
    if (['toContain', 'toMatch'].includes(rest[2]!) && this.scope.claims.text(inner) && life.told++) { life.dropped++; return; }
    const claim = this.claim(inner, !!rest[1], rest[2]!, rest[3]!);
    life.lines.push(`Expect ${claim}.`);
  }
  private claim(inner: string, not: boolean, matcher: string, value: string): string {
    const c = this.scope.claims, v = value.trim();
    const once = /^[\w.]+\.page\.match\(\/(.+)\/g\)\?\.length$/.exec(inner.trim());
    if (once && matcher === 'toBe' && v === '1' && !not) { return `told once ${JSON.stringify(c.words('toMatch', `/${once[1]}/`))}`; }
    const matches = /^[\w.]+\.(matches|find|offers)\(([\s\S]*)\)(\.length)?$/.exec(inner.trim());
    const later = this.later(inner.trim(), { not, matcher, v });
    if (later) { return later; }
    if (matches) {
      const label = String(this.value(matches[2]!));
      return this.choice({ how: matches[1]!, label, length: !!matches[3], not }, matcher, v);
    }
    // A choice offered, as a pattern over its label, or over its whole path (a thing carried, in the pack).
    const some = PortLives.some.exec(inner.trim());
    if (some && matcher === 'toBe' && (v === 'true' || v === 'false')) {
      return `${(v === 'true') !== not ? '' : 'no '}choice ${JSON.stringify(some[1] ? `^Pack.*(${some[2]})` : some[2])}`;
    }
    const at = /^\w+\.at\(([\s\S]*)\)$/.exec(inner.trim());
    if (at && matcher === 'toBe' && !not) { return `at(${c.arg(at[1]!)}, ${c.arg(v)})`; }
    if (/^\w+\.ending\(\)$/.test(inner.trim()) && matcher === 'toEqual') {
      const ends = /^\[(.*)\]$/.exec(v)?.[1]?.trim();
      if (ends === '') { return 'count(reached(?ending)) == 0'; }
      if (ends && PortClaims.split(ends).length === 1) { return `reached(${c.arg(ends)}) and count(reached(?ending)) == 1`; }
    }
    if ((matcher === 'toContain' || matcher === 'toMatch') && c.text(inner)) { return `${not ? 'not ' : ''}told ${JSON.stringify(c.words(matcher, v))}`; }
    if (matcher === 'toBe' && (v === 'true' || v === 'false')) {
      const p = c.predicate(inner);
      return (v === 'false') !== not ? (p.includes(' and ') ? `not (${p})` : `not ${p}`) : p;
    }
    if (matcher === 'toBe' && /^-?[\d\s+*-]+$/.test(v) && !not) { return `measure ${c.measure(inner)} = ${String(this.value(v))}`; }
    // A change since a mark (g0 + 20, gold - 6).
    const since = /^(\w+)\s*([+-])\s*(\d+)$/.exec(v);
    if (matcher === 'toBe' && since && this.marks.get(since[1]!) === c.measure(inner)) {
      return `measure ${c.measure(inner)} = ${since[3]} ${since[2] === '+' ? 'more' : 'less'}`;
    }
    if (matcher === 'toBe' && this.marks.get(v) === c.measure(inner)) { return `measure ${c.measure(inner)} = 0 more`; }
    // A measure's bound, as a Kyr comparison.
    const bound = { toBeGreaterThan: '>', toBeGreaterThanOrEqual: '>=', toBeLessThan: '<', toBeLessThanOrEqual: '<=' }[matcher];
    if (bound && /^-?\d+$/.test(v) && !not) { return `${c.measure(inner)} ${bound} ${v}`; }
    throw new Unsayable(`an expectation the dialect has no words for: expect(${inner.slice(0, 60)}).${matcher}(${v.slice(0, 40)})`);
  }
  // The claims the dialect came to say later (OR-5761): a count of choices, someone nowhere, the warning a grave act
  // asked, words told since a mark, a bound on a measure's change since its mark.
  private later(inner: string, { not, matcher, v }: { not: boolean; matcher: string; v: string }): string | undefined {
    const c = this.scope.claims, matches = /^[\w.]+\.(matches|find|offers)\(([\s\S]*)\)(\.length)?$/.exec(inner);
    // A count of choices (OR-5761).
    if (matches?.[1] === 'matches' && matches[3] && matcher === 'toBe' && /^\d+$/.test(v) && Number(v) > 1 && !not) {
      return `${v} choices ${JSON.stringify(String(this.value(matches[2]!)))}`;
    }
    // Someone nowhere (OR-5761): no place holds them.
    const where = /^\w+\.at\(([\s\S]*)\)$/.exec(inner);
    if (where && (matcher === 'toBeUndefined' || matcher === 'toBeDefined') && !not) {
      return `count(at(${c.arg(where[1]!)}, ?place)) ${matcher === 'toBeUndefined' ? '==' : '>'} 0`;
    }
    // The warning a grave act asked (OR-5761).
    if (/^\w+\.taken\.at\(-1\)!?\.grave$/.test(inner) && matcher === 'toContain' && !not) {
      return `asked ${JSON.stringify(c.words(matcher, v))}`;
    }
    // Words told since the page was marked (OR-5761), through a helper of the file's (text(j, from)) or not.
    const call = PortClaims.call(inner), via = call && c.inline(call.callee, call.args);
    const lately = /^[A-Z]\w*\.(said|pages)\(\w+,\s*(\w+)\)(\.toLowerCase\(\))?$/.exec((via ?? inner).trim());
    if (lately && this.marks.get(lately[2]!) === 'page' && !lately[3] && (matcher === 'toContain' || matcher === 'toMatch')) {
      return `${not ? 'not ' : ''}told since ${JSON.stringify(c.words(matcher, v))}`;
    }
    if (lately && /^[a-z]\w*$/i.test(lately[2]!) && this.marks.get(lately[2]!) !== 'page') {
      throw new Unsayable(`words told since a step not marked: ${inner.slice(0, 60)}`);
    }
    // A bound on a measure's change since its mark (j.minutes() - before >= 180).
    const change = /^([\s\S]+?)\s*-\s*(\w+)$/.exec(inner);
    const bounded = { toBeGreaterThan: '>', toBeGreaterThanOrEqual: '>=', toBeLessThan: '<', toBeLessThanOrEqual: '<=' }[matcher];
    if (change && bounded && /^\d+$/.test(v) && !not && this.marks.get(change[2]!) === c.measure(change[1]!)) {
      return `measure ${c.measure(change[1]!)} ${bounded} ${v} more`;
    }
    return undefined;
  }
  private choice(of: { how: string; label: string; length: boolean; not: boolean }, matcher: string,
    v: string): string {
    const { how, label, length, not } = of;
    let offered: boolean | undefined;
    if (how === 'offers' && matcher === 'toBe') { offered = v === 'true'; }
    if (how === 'find') { offered = matcher === 'toBeDefined' ? true : matcher === 'toBeUndefined' ? false : undefined; }
    if (how === 'matches' && !length && matcher === 'toEqual' && v === '[]') { offered = false; }
    if (how === 'matches' && length && matcher === 'toBe' && v === '0') { offered = false; }
    if (how === 'matches' && length && (matcher === 'toBeGreaterThan' && v === '0' || matcher === 'toBe' && v === '1')) { offered = true; }
    if (offered === undefined) { throw new Unsayable(`a count of choices: ${how}(${label}).${matcher}(${v})`); }
    return `${offered !== not ? '' : 'no '}choice ${JSON.stringify(label)}`;
  }
}
