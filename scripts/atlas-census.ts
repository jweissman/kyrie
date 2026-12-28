#!/usr/bin/env bun
// The Atlas provenance and epistemology census (the owner's commission, 28 November;
// doc/history/reviews/atlas-epistemology-census-2026-11-28.md (archived: docs-archive-2026-12-28)): a life begun as "A
// new life, at once" begins one on s0
// (the reference game's first town, Streamhold, Oakhythe before OR-8722's Common names, and the old woods above it),
// played by a fixed sequence a careful player makes, the page's own host driving it as the page does. At every step,
// every row of the one menu drawn with an Atlas indicator, every likeness and the folded lenses' diamond, each traced
// through its claim and aspect, its witness (Attest), the act or fact in the world it stands for, the company's
// knowledge of it and its source
// (Grounds), the signal's class, and the words the interface is entitled to; and every claim the engine could make
// and the company has no grounds for (Glance.unjustified), with why.
//   bun scripts/atlas-census.ts [--strict] [--more step...]
import { PlaceQuestion } from '../src/frame/place-question';
import { writeFileSync } from 'node:fs';
import { EngineHost } from '../web/engine/engine-host';
import { Fold, type Leaf } from '../src/presentation/fold';
import { Grounds, type GroundsMode } from '../src/presentation/grounds';
import type { Frame } from '../src/creation/protocol';
import type { Choice } from '../src/presentation/choice-list';
import type { Aspect, Ground, Unjustified } from '../src/presentation/glance-types';

export interface Traced {
  step: number; did: string; at: string; row: string; aspect: Aspect; witness: string; act: string;
  ground?: Ground; tone?: string;
}
export interface Walked {
  traced: Traced[]; unjustified: (Unjustified & { step: number; did: string })[];
  diamond: { step: number; aspects: Aspect[]; why: NonNullable<NonNullable<Frame['leaf']['glance']>['rail']>['why'] }[];
  steps: number;
  // Every surface the company had earned at any step (Screen.surfaces): the compact opening earns no map.
  earned: string[];
  played: { step: number; did: string; at: string }[];
  // Each step's rows drawn in the aim's gold, and whether the step was in a talk (OR-2036: from the aim followed, each
  // step at the place has a gold row toward the stair).
  gold: { step: number; at: string; talk: boolean; rows: string[] }[];
}
export class AtlasCensus {
  static readonly seed = 's0';
  // The careful player's first act on s0 in the brothers' errand, asked for by name as a tester's ?origin= asks it (a
  // rolled life's reason is drawn by who it is: CreationFlow.circumstance): the priestess and the
  // letter, the landing, the woodwright's house and the soldier there, the store, and up the old ride to the fallen
  // stones and down to the stair
  // under the fallen stones (and, in the woodwright's house, who drew the map pinned up by the door: the surveyor,
  // OR-7282). Each a row's words as the one menu draws them, matched from its start.
  // Re-premised 6 December (town-1210, OR-7931): the Wizard of the Wicks' door, seen, is among the store's four now,
  // and the careful player goes up to the woods by the landing; every claim is still held to its grounds.
  // Re-premised 13 December (talk-1213, OR-2324): a talk the four lead for a word says it as it opens, at one press
  // (Samwise's letter, the map by Finnan's door, whether Thea would come along), no step of its own.
  // Re-premised 28 December (speak-1228, OR-10824): told the company is bound for the stones, Finnan asks who goes with
  // it, and is answered (Thea cuts in from the fire, and is spoken to next).
  // Re-premised 25 December (bell-1225, DR-416): the shrine's empty frame seen, Finnan can be asked about its bell, and
  // is, before what the old folk say; the witness's word, told as told, is held to its grounds with the rest.
  // Re-premised 26 December (DR-441): the talk opens with the matter in the town, for the drover's red dragon is told
  // on it; so the map by the door is asked of, and the bell after the barrow and what the old folk say of it.
  // And again that day (OR-11795): the talk opens with what the old folk say, and the matter of the town, which Finnan
  // has to give, stands first until it is asked; the barrow after it.
  // Re-premised 28 December (loop-talk-1229, OR-13285): a talk is turned from by a row that does nothing, no leave
  // taken.
  static readonly steps: readonly string[] = ['Talk to Samwise', 'Ask how things are',
    'Leave it there', 'Take up this aim', 'To the landing at Streamhold', "To Finnan's house",
    'Talk to Finnan', 'Say you are going up to the old stones', 'Say you know no one here',
    'Ask who drew the map', 'Ask how things are', 'Ask about the barrow', 'Ask Finnan to go on',
    'Ask Finnan to go on', "Ask about the shrine's bell",
    'Leave it there', 'Talk to Thea', 'Ask Thea to join',
    'Leave it there', 'To the landing at Streamhold', "To Levan's store", 'To the landing at Streamhold',
    'Into the old woods above Streamhold',
    'To the old ride', 'To the fallen stones under the beeches', 'Down to the stair under the fallen stones'];
  static async walk(mode: GroundsMode, steps = this.steps, origin = 'order'): Promise<Walked> {
    const was = Grounds.mode;
    const out: Walked = { traced: [], unjustified: [], diamond: [], steps: 0, earned: [], played: [], gold: [] };
    Grounds.mode = mode;
    try {
      const host = new EngineHost(() => undefined);
      await host.handle({ kind: 'ahead', seed: this.seed });
      await host.handle({ kind: 'world', seed: this.seed });
      await host.handle({ kind: 'creation', step: 'origin', value: origin });
      // The town's first act, begun with no stock opening (7 December); the oubliette's own claims are to be added to
      // the census (OR-7962).
      let frame = await host.handle({ kind: 'set-out', rolled: true, opening: 'none' }) as Frame;
      this.read(frame, 0, 'set out', out);
      for (const [n, step] of steps.entries()) {
        frame = await this.turned(host, frame, { step, n, out });
        const row = this.row(frame, step);
        if (!row) { throw new Error(`step ${n + 1}: no row "${step}" among ${this.labels(frame)}`); }
        frame = await this.press(host, row);
        this.read(frame, n + 1, row.label, out);
        out.steps = n + 1;
      }
      return out;
    } finally { Grounds.mode = was; }
  }
  private static row(f: Frame, step: string) { return this.rows(f).rows.find(r => r.label.startsWith(step)); }
  private static async press(host: EngineHost, row: Choice): Promise<Frame> {
    const command = row.command ?? row.id;
    return await host.handle(command.startsWith('travel:') ? { kind: 'travel', destination: command.slice(7) }
      : { kind: 'perform', command }) as Frame;
  }
  // The question's pages turned until the step's row stands on one, each page's claims read as they are seen, as
  // a careful player turns them.
  private static async turned(host: EngineHost, from: Frame,
    at: { step: string; n: number; out: Walked }): Promise<Frame> {
    let frame = from;
    for (let pages = 0; pages < 5 && !this.row(frame, at.step); pages += 1) {
      const more = this.row(frame, 'Something else…');
      if (!more) { return frame; }
      frame = await this.press(host, more);
      this.read(frame, at.n, more.label, at.out);
    }
    return frame;
  }
  private static labels(f: Frame): string { return this.rows(f).rows.map(r => r.label).join(' | '); }
  // The question's rows and the leaves each one's mark is the fold of: at the place, or in a talk.
  static rows(f: Frame): { rows: Choice[]; marks: Record<string, Leaf[]> } {
    const q = f.question;
    return q?.talk ? { rows: q.talk.rows, marks: q.talk.marks }
      : q?.place ? { rows: PlaceQuestion.drawn(q.place), marks: q.place.marks }
      : { rows: [], marks: {} };
  }
  private static read(f: Frame, step: number, did: string, out: Walked): void {
    const g = f.leaf.glance, at = f.screen.place.name, { rows, marks } = this.rows(f);
    out.played.push({ step, did, at });
    out.gold.push({ step, at, talk: !!f.question?.talk,
      rows: rows.filter(r => Fold.mark(marks[r.id] ?? [], true)?.tone === 'gold').map(r => r.label) });
    for (const r of rows) {
      const mark = Fold.mark(marks[r.id] ?? [], true);
      for (const w of mark?.witnesses ?? []) {
        for (const aspect of w.aspects) {
          out.traced.push({ step, did, at, row: r.label, aspect, witness: w.id, act: r.command ?? r.id,
            ...mark?.tone ? { tone: mark.tone } : {}, ...this.ground(w.grounds, aspect) });
        }
      }
    }
    for (const [who, l] of Object.entries(g?.likenesses ?? {})) {
      for (const aspect of l.aspects) {
        out.traced.push({ step, did, at, row: `(likeness) ${who}`, aspect, witness: `subject:${who}`, act: who,
          ...this.ground(g?.grounds?.[`subject:${who}`], aspect) });
      }
    }
    out.earned = [...new Set([...out.earned, ...f.screen.surfaces ?? []])];
    if (g?.rail) { out.diamond.push({ step, aspects: g.rail.diamond, why: g.rail.why }); }
    for (const u of g?.unjustified ?? []) {
      if (!out.unjustified.some(x => x.id === u.id && x.aspect === u.aspect)) {
        out.unjustified.push({ ...u, step, did });
      }
    }
  }
  private static ground(grounds: readonly Ground[] | undefined, aspect: Aspect): { ground?: Ground } {
    const ground = grounds?.find(x => x.aspect === aspect);
    return ground ? { ground } : {};
  }
  static cell(s: string | undefined): string { return (s ?? '').replace(/\|/g, '\\|'); }
  static table(w: Walked): string[] {
    const cell = AtlasCensus.cell.bind(AtlasCensus);
    return ['| # | row (claim) | aspect (drawn) | witness | act in the world | known fact, or from | entitled words | source '
      + '| signal |', '|---|---|---|---|---|---|---|---|---|', ...w.traced.map(t => `| ${t.step} | ${cell(t.row)} | `
        + `${t.aspect}${t.tone ? ` (${t.tone})` : ''} | \`${t.witness}\` | \`${cell(t.act)}\` | `
        + `${cell(t.ground?.fact ? `\`${t.ground.fact}\`` : t.ground?.from)} | ${cell(t.ground?.said ?? '**none**')} | `
        + `${t.ground?.source ?? ''} | ${t.ground?.signal ?? ''} |`)];
  }
  // The sequence as played: each step, what was done and where the company came.
  static walked(w: Walked): string[] {
    const gold = new Map(w.gold.map(g => [g.step, g.rows.join('; ') || (g.talk ? '(a talk)' : '**none**')]));
    return ['| # | done | at | gold |', '|---|---|---|---|',
      ...w.played.map(t => `| ${t.step} | ${t.did} | ${t.at} | ${AtlasCensus.cell(gold.get(t.step))} |`)];
  }
  static async main(args: string[]): Promise<number> {
    // --more "a" "b": steps played after the sequence (to find the next of it).
    const more = args.includes('--more') ? args.slice(args.indexOf('--more') + 1) : [];
    const strict = args.includes('--strict');
    let w: Walked;
    try {
      w = await this.walk(strict ? 'strict' : 'census', [...this.steps, ...more]);
    } catch (e) {
      this.kept({ strict, passed: false, steps: 0, traced: 0, bare: 0, unjustified: 0, error: String(e) });
      throw e;
    }
    for (const line of [...this.walked(w), '', ...this.table(w)]) { console.log(line); }
    const bare = w.traced.filter(t => !t.ground).length;
    console.log(`\n${w.traced.length} claims traced over ${w.steps} steps; ${bare} without a ground`);
    for (const u of w.unjustified) {
      console.log(`unjustified at ${u.step} (${u.did}): ${u.id} ${u.aspect} "${u.label}": ${u.why}`);
    }
    for (const d of w.diamond.filter(x => x.aspects.length)) { console.log(`diamond at ${d.step}: ${JSON.stringify(d)}`); }
    this.kept({ strict, passed: w.steps === this.steps.length + more.length && !bare && !w.unjustified.length,
      steps: w.steps, traced: w.traced.length, bare, unjustified: w.unjustified.length });
    return 0;
  }
  // The census's verdict where ATLAS_READINGS names (the nightly's health job): whether every claim of the sequence was
  // grounded, for the health meter's acceptance component (scripts/health/acceptance.ts).
  private static kept(verdict: { strict: boolean; passed: boolean; steps: number; traced: number; bare: number;
    unjustified: number; error?: string }): void {
    const path = process.env.ATLAS_READINGS;
    if (path) { writeFileSync(path, JSON.stringify({ at: new Date().toISOString(), ...verdict })); }
  }
}

if (import.meta.main) { process.exit(await AtlasCensus.main(process.argv.slice(2))); }
