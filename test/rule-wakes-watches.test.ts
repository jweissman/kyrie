import { afterEach, describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { CampaignTick } from '../src/campaign/campaign-tick';
import { QuietWatches } from '../src/campaign/quiet-watches';
import type { WatchHost } from '../src/campaign/watch-loop';
import type { World } from 'kyr-lang';
import { AsMeant } from './support/as-meant';
import { GoldenWalk } from './support/golden-walk';
import { HonestPlayer } from './support/honest-player';
import { ContinuityCensus } from '../scripts/continuity-census';
import { readFileSync } from 'node:fs';

// The engine's incremental execution held to its fresh oracles over the continuity census's walks (the warrior's
// golden walk, the mage's cold walk, and eighty steps of the page's lead), each walk played as the game plays it and
// once more for each oracle, every check read on those plays (OR-9510: test/rule-wakeups and test/quiet-watches had
// played the golden walk both ways again, each for its own check).
// - The world's rules woken by what was written, held at every watch (OR-1438): played with every rule asked and solved
//   afresh in every pass (CampaignTick.afresh: no rule held idle), and as the game plays it, each rule held on what it
//   reads of the one thing it asks of (KeyedReads), and a pass reading only the names written since. After every
//   watch's rules the world holds the same facts and measures both ways, and the same rules fired, in the same order,
//   for the same bindings, with the same changes.
// - The world's rules as an act wakes them (AX-10), on the golden walk: at every line the same rules fire, in the same
//   order, for the same bindings, with the same changes, and the world after it holds the same facts (test/rule-wakeups
//   holds the seeded worlds and the reach walks).
// - A quiet watch (OR-721), on the golden walk: played with every watch computed whole (QuietWatches.afresh), after
//   every act's watches the world, every creature's record and the campaign's own state are the same, and so are the
//   log at the end and every line the runner says (test/quiet-watches holds the seeded worlds).
type Walk = (typeof ContinuityCensus.walks)[number];
type Mode = 'kept' | 'rules afresh' | 'watches whole';
// Where a kept play differs from the fresh one, at its i-th watch or line: what each held there.
interface Differs<T> { i: number; kept: T; fresh: T }
// What a play read, as it played. Played afresh: the world at every watch's rules, and at every line what fired and the
// world after it. Played kept against a fresh play: how many of each, and only where they differ (each fresh entry
// let go once compared, so that a walk's two plays are never held whole at once). And the quiet watches' record,
// every act's watches and every line said, the log last.
interface Played {
  watches: string[]; lines: string[][]; quiet: { acts: string[]; lines: string[] };
  counted: { watches: number; lines: number; fired: number };
  differs: { watches: Differs<string>[]; lines: Differs<string[]>[] };
  fresh?: { watches: number; lines: number };
}
class Watched {
  static async walk(w: Walk, mode: Mode, fresh?: Played): Promise<Played> {
    CampaignTick.afresh = mode === 'rules afresh';
    QuietWatches.afresh = mode === 'watches whole';
    const out: Played = { watches: [], lines: [], quiet: { acts: [], lines: [] },
      counted: { watches: 0, lines: 0, fired: 0 }, differs: { watches: [], lines: [] } };
    let fired: string[] = [], line: string[] = [];
    CampaignTick.witness = (rule, changes) => {
      fired.push(`${rule}: ${changes.join(' ')}`); line.push(`${rule}: ${changes.join(' ')}`);
    };
    const read = mode !== 'watches whole';
    CampaignTick.ruled = (world: World) => {
      if (read) { Watched.keep({ all: out.watches, differs: out.differs.watches, fresh: fresh?.watches },
        out.counted.watches++, [...fired, Watched.held(world)].join('\n')); }
      fired = [];
    };
    // The quiet watches' record, of the golden walk as it is kept and with every watch whole (a hash of the world at
    // every act's watches, too dear to take where no check reads it).
    const quiet = w === warrior && mode !== 'rules afresh';
    if (quiet) { QuietWatches.witness = host => { out.quiet.acts.push(Watched.record(host)); }; }
    try {
      const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args(w.as, w.lines ?? GoldenWalk.file)));
      const s = journey.session, r = new Runner(s), honest = new HonestPlayer(s);
      const lines = w.lines ? readFileSync(w.lines, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')) : [];
      for (const text of lines) {
        line = [];
        const asked = await AsMeant.ask(r, text);
        if (quiet) { out.quiet.lines.push(JSON.stringify(asked)); }
        const { relations, measures } = s.campaign.world.view;
        const said = [text, ...line, Watched.facts(relations),
          measures.map(m => `${Watched.facts([m.call])}=${m.value}`).sort().join(' ')];
        out.counted.fired += said.filter(l => l.includes(': ')).length;
        if (read) {
          Watched.keep({ all: out.lines, differs: out.differs.lines, fresh: fresh?.lines }, out.counted.lines++, said);
        }
      }
      for (let n = 0; n < (w.steps ?? 0) && await honest.step(); n++) { /* the page's lead, step by step */ }
      if (quiet) { out.quiet.lines.push(String(Bun.hash(JSON.stringify(s.campaign.history)))); }
      return out;
    } finally { off(); }
  }
  // An entry kept whole, played afresh; or, played kept, held against the fresh play's and kept only where it differs.
  private static keep<T>(into: { all: T[]; differs: Differs<T>[]; fresh?: T[] }, i: number, entry: T) {
    const { all, differs, fresh } = into;
    if (!fresh) { all.push(entry); return; }
    const was = fresh[i];
    if (Bun.deepEquals(entry, was)) { fresh[i] = undefined as T; return; }
    differs.push({ i, kept: entry, fresh: was as T });
  }
  // Each walk played afresh and then kept against it, once a process; the golden walk with every watch whole too.
  private static played = new Map<string, Promise<{ kept: Played; whole?: Played }>>();
  static of(w: Walk): Promise<{ kept: Played; whole?: Played }> {
    const played = this.played.get(w.name) ?? (async () => {
      const fresh = await Watched.walk(w, 'rules afresh'), kept = await Watched.walk(w, 'kept', fresh);
      kept.fresh = { watches: fresh.counted.watches, lines: fresh.counted.lines };
      const whole = w === warrior ? await Watched.walk(w, 'watches whole') : undefined;
      return { kept, ...whole ? { whole } : {} };
    })();
    this.played.set(w.name, played);
    return played;
  }
  // What the world holds, facts and measures, in no order but their own.
  static held(world: World): string {
    const { relations, measures } = world.view;
    return [...relations.map(f => `${f.name}(${f.args.join(',')})`),
      ...measures.map(m => `${m.call.name}(${m.call.args.join(',')})=${m.value}`)].sort().join(' ');
  }
  static facts(relations: readonly { name: string; args: readonly string[] }[]): string {
    return relations.map(f => `${f.name}(${f.args.join(',')})`).sort().join(' ');
  }
  // An act's watches as the quiet watches' oracle reads them: the facts, the measures, and every creature's record
  // with the campaign's own state, hashed.
  static record(host: WatchHost): string {
    const { relations, measures } = host.world.view, { creatures, current } = host.tickState;
    const facts = relations.map(f => `${f.name}(${f.args.join(',')})`).sort().join(' ');
    const values = measures.map(m => `${m.call.name}(${m.call.args.join(',')})=${m.value}`).sort().join(' ');
    const kept = JSON.stringify({ creatures: creatures.snapshot, current: { ...current, world: undefined } });
    return `${current.elapsed} ${Bun.hash(facts)} ${Bun.hash(values)} ${Bun.hash(kept)}`;
  }
}
const off = () => {
  CampaignTick.afresh = false; CampaignTick.witness = undefined; CampaignTick.ruled = undefined;
  QuietWatches.afresh = false; QuietWatches.witness = undefined;
};
const warrior = ContinuityCensus.walks.find(w => w.lines === GoldenWalk.file && w.as === GoldenWalk.as)!;
describe("the world's rules, woken by what was written, at every watch", () => {
  afterEach(off);
  for (const w of ContinuityCensus.walks) {
    it(`leave the world as a fresh pass over every rule does, on the ${w.name} walk`, async () => {
      const { kept } = await Watched.of(w);
      expect(kept.counted.watches).toBe(kept.fresh!.watches);
      expect(kept.counted.watches).toBeGreaterThan(50);
      for (const { i, kept: watch, fresh } of kept.differs.watches) {
        expect({ i, watch }).toEqual({ i, watch: fresh });
      }
    }, 600000);
  }
});
describe("the world's rules, woken by what an act wrote", () => {
  afterEach(off);
  it('fire as a fresh pass over every rule fires them, at every line of the golden walk', async () => {
    const { kept } = await Watched.of(warrior);
    expect(kept.counted.lines).toBe(GoldenWalk.lines().length);
    for (const { i, kept: line, fresh } of kept.differs.lines) { expect({ i, line }).toEqual({ i, line: fresh }); }
    expect(kept.counted.fired).toBeGreaterThan(50);
  }, 300000);
});
describe('a quiet watch, passed over where nothing it reads was written', () => {
  afterEach(off);
  it('leaves the world as every watch computed whole leaves it, at every act of the golden walk', async () => {
    const { kept: { quiet: kept }, whole } = await Watched.of(warrior), { quiet: all } = whole!;
    for (const [i, act] of kept.acts.entries()) { expect({ i, act }).toEqual({ i, act: all.acts[i]! }); }
    expect(kept.acts.length).toBe(all.acts.length);
    for (const [i, line] of kept.lines.entries()) { expect({ i, line }).toEqual({ i, line: all.lines[i]! }); }
    expect(kept.lines.length).toBe(all.lines.length);
    expect(kept.acts.length).toBeGreaterThan(GoldenWalk.lines().length);
  }, 300000);
});
