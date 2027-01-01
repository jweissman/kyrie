import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// What a cold round's own log counts, beside the judge's scores and never one of them (doc/cold-play/rubric.md, version
// 2's third rule; OR-14173): presses to an outcome, presses wasted, outcomes untold, sentences told again, and how soon
// the first talk, fight and place came. Read from the runner's two files: what was pressed (lines.txt) and the page
// that answered each press (out.jsonl, the first page before any).
//   bun scripts/cold-play/counts.ts <round dir>        (writes counts.json there; judge.sh runs it)
export interface Turn { turn?: number; moment?: string; at?: string; error?: string; by?: string;
  scene?: { lines?: string[] }; offer?: { primary?: { label: string }[]; rest?: { label: string }[] } }
export interface Press { act?: string; look?: boolean; follow?: string; key?: string }
export type Outcome = 'place' | 'person' | 'fight' | 'gain' | 'learned';
export interface Counts {
  presses: number; outcomes: Record<Outcome, number>; withOutcome: number; pressesPerOutcome: number | null;
  wasted: { paging: number[]; back: number[]; refused: number[]; again: number[] }; fallback: number[];
  untold: number[]; repeated: { times: number; most: { said: string; times: number }[] };
  pacing: Record<'talkOrFight' | 'fight' | 'explored', { press: number | null; by: number }>; unread: string[];
}
export class ColdCounts {
  // The owner's targets of 2 December that a log can be read for; the others are named, never guessed.
  private static readonly by = { talkOrFight: 5, fight: 10, explored: 20 };
  private static readonly unread = ['the Atlas by screen 2', 'a point spent by screen 3'];
  private static readonly gains = /\bYou (each )?(gain|earn) |\bthinks better of you\b/;
  private static readonly book = /In the Book: (.+)$/;
  private readonly seen = { place: new Set<string>(), person: new Set<string>(), learned: new Set<string>() };
  private readonly told = new Map<string, number>();
  private readonly outcomes: Record<Outcome, number> = { place: 0, person: 0, fight: 0, gain: 0, learned: 0 };
  private readonly first = new Map<Outcome, number>();
  private readonly wasted: Counts['wasted'] = { paging: [], back: [], refused: [], again: [] };
  private readonly untold: number[] = [];
  private readonly fallback: number[] = [];
  private with = 0;
  private presses = 0;
  static of(turns: readonly Turn[], presses: readonly Press[]): Counts {
    const c = new ColdCounts(), [began, ...answers] = turns;
    if (began) { c.met(began); c.tell(began, undefined); }
    let was = began, pressed: string | undefined;
    answers.forEach((now, i) => {
      const press = presses[i] ?? {}, act = press.act ?? press.follow ?? press.key;
      if (act === undefined) { was = now.error === undefined ? now : was; return; }
      c.read(act, { now, was, again: act === pressed });
      pressed = act;
      if (now.error === undefined) { was = now; }
    });
    return c.counted();
  }
  // A press by its number, the round's first being 1, and the page before and after it.
  private read(act: string, { now, was, again }: { now: Turn; was: Turn | undefined; again: boolean }): void {
    const n = ++this.presses;
    if (now.by === 'fallback') { this.fallback.push(n); }
    if (now.error !== undefined) { this.wasted.refused.push(n); return; }
    const came = this.met(now), fresh = this.tell(now, was);
    if (was?.moment === 'combat' && now.moment !== 'combat') { came.push('fight'); }
    for (const o of came) { this.outcomes[o]++; if (!this.first.has(o)) { this.first.set(o, n); } }
    if (now.moment === 'combat' && was?.moment !== 'combat' && !this.fought) { this.fought = n; }
    if (came.length) { this.with++; return; }
    const kind = ColdCounts.kind(act);
    if (kind) { this.wasted[kind].push(n); }
    else if (!fresh && again) { this.wasted.again.push(n); }
    else if (!fresh) { this.untold.push(n); }
  }
  private fought?: number;
  // Turned or left a page only, by the act's own name.
  private static kind(act: string): 'paging' | 'back' | undefined {
    return /^Escape$|^(place|lens|talk|trade):(back|away|leave)$/.test(act) ? 'back'
      : /^(lens|view|place:page|talk:more):?|:more$/.test(act) ? 'paging' : undefined;
  }
  // What a page shows come about, each thing counted the first time alone.
  private met(now: Turn): Outcome[] {
    const lines = ColdCounts.lines(now), came: Outcome[] = [], { seen } = this;
    const shown = [['place', now.moment === 'talk' ? undefined : now.at],
      ['person', now.moment === 'talk' ? now.scene?.lines?.[0] : undefined],
      ...lines.map(l => ['learned', ColdCounts.book.exec(l)?.[1]] as const)] as const;
    for (const [o, id] of shown) { if (id && !seen[o].has(id)) { seen[o].add(id); came.push(o); } }
    return lines.some(l => ColdCounts.gains.test(l)) ? [...came, 'gain'] : came;
  }
  // The page's told lines, its rows apart: whether any is new since the page before, each such one counted.
  private tell(now: Turn, was: Turn | undefined): boolean {
    const before = new Set(was ? ColdCounts.lines(was) : []), fresh = ColdCounts.lines(now).filter(l => !before.has(l));
    for (const l of fresh) { if (ColdCounts.sentence(l)) { this.told.set(l, (this.told.get(l) ?? 0) + 1); } }
    return fresh.length > 0;
  }
  // A sentence of some length, which is not to be told twice; a name, a place or a state is.
  private static sentence(l: string): boolean { return l.length >= 40 && /[.!?’]$/.test(l); }
  static lines({ scene, offer }: Turn): string[] {
    const rows = [...offer?.primary ?? [], ...offer?.rest ?? []].map(r => r.label).filter(Boolean);
    return (scene?.lines ?? []).filter(l => !/^(More ways|Something else)…/.test(l)
      && !rows.some(r => l.startsWith(r)));
  }
  private counted(): Counts {
    const { presses, outcomes, first, wasted, untold, fallback, fought } = this;
    const soonest = [first.get('person'), fought].filter(n => n !== undefined), { by } = ColdCounts;
    const again = [...this.told].filter(([, n]) => n > 1).map(([said, n]) => ({ said, times: n }));
    return { presses, outcomes, withOutcome: this.with,
      pressesPerOutcome: this.with ? Math.round(presses / this.with * 10) / 10 : null, wasted, fallback, untold,
      repeated: { times: again.reduce((n, a) => n + a.times - 1, 0),
        most: again.toSorted((a, b) => b.times - a.times).slice(0, 5) },
      pacing: { talkOrFight: { press: soonest.length ? Math.min(...soonest) : null, by: by.talkOrFight },
        fight: { press: fought ?? null, by: by.fight }, explored: { press: first.get('place') ?? null, by: by.explored } },
      unread: ColdCounts.unread };
  }
  static round(dir: string): Counts {
    return this.of(this.read<Turn>(join(dir, 'out.jsonl')), this.read<Press>(join(dir, 'lines.txt')));
  }
  private static read<T>(file: string): T[] {
    return (existsSync(file) ? readFileSync(file, 'utf8') : '').split('\n').filter(l => l.startsWith('{'))
      .map(l => JSON.parse(l) as T);
  }
}
if (import.meta.main) {
  const dir = process.argv[2];
  if (!dir || !existsSync(join(dir, 'out.jsonl'))) { console.error('usage: counts.ts <round dir, with its out.jsonl>'); process.exit(1); }
  const counts = ColdCounts.round(dir);
  writeFileSync(join(dir, 'counts.json'), `${JSON.stringify(counts, null, 1)}\n`);
  console.log(`${dir}/counts.json: ${counts.presses} presses, one outcome in ${counts.pressesPerOutcome ?? 'none'}`);
}
