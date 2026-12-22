import { describe, expect, it } from 'bun:test';
import { Arrivals } from '../support/arrivals';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { PlayerView } from '../../src/presentation/player-view';
import { Knowing } from '../../src/presentation/knowing';
import { SkillReading } from '../../src/presentation/skill-reading';
import { CoinReading } from '../../src/presentation/coin-reading';
import { RefusalReading } from '../../src/presentation/refusal-reading';
import { ScreenModel } from '../../src/ui/screen-model';
import { Narrator } from '../../src/presentation/narrator';
import { MenuTree } from '../../src/frame/menu-tree';
import { Costs, type Stage } from '../../src/costs';
import { Runner } from '../../src/cli/runner';
import type { Campaign } from '../../src/campaign/campaign';
import { Played } from '../support/played';

// One player revision (OR-740's first slice): one value for a campaign as it stands, which the frame, what is
// perceived, the knowledge door and what is withheld (a skill lacked, coin short, a service refused) each read, in
// place of a key of their own. Two readers of one revision read one value; a changed world or log is a new revision,
// and every reading is worked out again for it; two campaigns never share one; and what is kept is what would be
// worked out afresh, at every place of the arrivals track (test/player-revision-oracle holds the golden walk and a
// journey to the same).
const readings = (c: Campaign) => ({ frame: PlayerFrame.of(c), seen: PlayerView.observe(c), knowing: Knowing.of(c),
  skills: SkillReading.read(c), coin: CoinReading.read(c), refused: RefusalReading.read(c) });
const plain = (c: Campaign) => {
  const r = readings(c), k = r.knowing;
  return { rows: r.frame.rows, seen: r.seen, inView: [...k.inView], present: [...k.present], visited: [...k.visited],
    skills: { uses: [...r.skills.uses], wanting: r.skills.wanting }, coin: r.coin, refused: r.refused };
};
const afresh = <T>(f: () => T): T => {
  PlayerRevision.keeping = false;
  try { return f(); } finally { PlayerRevision.keeping = true; }
};
describe('a player revision', () => {
  it('is one value for every reader while nothing of it changes', async () => {
    const c = (await Arrivals.start()).campaign, revision = PlayerRevision.of(c);
    const once = readings(c), again = readings(c);
    expect(PlayerRevision.of(c)).toBe(revision);
    expect(once.frame.revision).toBe(revision);
    for (const k of Object.keys(once) as (keyof typeof once)[]) { expect(again[k]).toBe(once[k] as never); }
    expect(once.seen.choices.every((choice, i) => choice === once.frame.rows[i]!.choice)).toBe(true);
  });
  it('does not ask for offers again on an unchanged between-command revision', async () => {
    const c = (await Arrivals.start()).campaign, offered = c.offered.bind(c);
    let calls = 0;
    c.offered = () => { calls++; return offered(); };
    const revision = PlayerRevision.of(c), made = calls;
    expect(PlayerRevision.of(c)).toBe(revision);
    expect(calls).toBe(made);
    c.fighting = true;
    PlayerRevision.of(c);
    expect(calls).toBe(made + 1);
  });
  it('is a new revision, and its readings new, where the world or the log changes', async () => {
    const s = await Arrivals.start(), c = s.campaign, before = readings(c), revision = PlayerRevision.of(c);
    Arrivals.returning(s);
    const world = PlayerRevision.of(c), after = readings(c);
    expect(world).not.toBe(revision);
    for (const k of Object.keys(before) as (keyof typeof before)[]) { expect(after[k]).not.toBe(before[k] as never); }
    await Played.leg(s, Arrivals.way(s, 'p1'));
    const moved = PlayerRevision.of(c);
    expect(moved).not.toBe(world);
    // The log's last entry written again, the world as it was: what is perceived (the chronicle) turns on it.
    const seen = PlayerView.observe(c);
    c.history[c.history.length - 1] = { ...c.history.at(-1)! };
    expect(PlayerRevision.of(c)).not.toBe(moved);
    expect(PlayerView.observe(c)).not.toBe(seen);
    expect(PlayerView.observe(c)).toEqual(seen);
  });
  // The sixth review's second step (28 November): the question the engine asks and the session's view are the
  // revision's own, so that a changed question is a new revision with the world unchanged; what is read of the
  // campaign alone (its rows) is kept across it, and what turns on the question (the frame) is read again.
  it('is a new revision where the question changes, the world as it was', async () => {
    const s = await Arrivals.start(), c = s.campaign, revision = PlayerRevision.of(c), frame = PlayerFrame.of(c);
    expect(revision.question).toEqual({ kind: 'place', focus: { kind: 'place' } });
    expect(revision.session.focus).toBe(s.focus);
    await Played.perform(s, 'focus:page:1');
    const turned = PlayerRevision.of(c);
    expect(turned).not.toBe(revision);
    expect(turned.question).toEqual({ kind: 'place', focus: { kind: 'place', page: 1 } });
    expect(turned.world).toBe(revision.world);
    expect(PlayerFrame.of(c)).not.toBe(frame);
    expect(PlayerFrame.of(c).rows).toBe(frame.rows);
    expect(PlayerRevision.of(c)).toBe(turned);
    await Played.perform(s, 'focus:place');
    expect(PlayerRevision.of(c)).not.toBe(turned);
    expect(PlayerRevision.of(c).question.focus).toEqual({ kind: 'place' });
  });
  it('is never shared between campaigns', async () => {
    const a = (await Arrivals.start()).campaign, b = (await Arrivals.start()).campaign;
    const ra = PlayerRevision.of(a), rb = PlayerRevision.of(b);
    expect(ra).not.toBe(rb);
    expect(ra.campaign).toBe(a);
    expect(rb.campaign).toBe(b);
    expect(PlayerFrame.of(a).campaign).toBe(a);
    expect(PlayerFrame.of(b)).not.toBe(PlayerFrame.of(a));
    expect(Knowing.of(b)).not.toBe(Knowing.of(a));
  });
  it('keeps what would be worked out afresh, at every place of the track', async () => {
    const s = await Arrivals.start(), c = s.campaign;
    for (const passage of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12']) {
      const kept = plain(c), fresh = afresh(() => plain(c));
      expect(fresh).toEqual(kept);
      expect(afresh(() => PlayerRevision.of(c))).not.toBe(afresh(() => PlayerRevision.of(c)));
      await Played.leg(s, Arrivals.way(s, passage));
    }
  });
  // The sixth review's third step (OR-2060): the screen, the narrator's leaf (and its glance) and the menu tree are
  // readings of the revision, each worked out once for it and read by every client as the one object; a question
  // changed alone (a page of the place turned) works out again only what turns on it (the frame, the question), the
  // screen, the leaf and the tree kept.
  const built = (stages: Stage[], run: () => void) => {
    const mark = Costs.mark();
    run();
    const spent = Costs.since(mark);
    return Object.fromEntries(stages.map(s => [s, spent[s]?.n ?? 0]));
  };
  const read = (c: Campaign) => {
    const screen = ScreenModel.build(c), leaf = Narrator.leaf(c, screen);
    return { screen, leaf, menu: MenuTree.kept({ screen, leaf }) };
  };
  it('works out its screen, leaf and menu tree once, for every reader', async () => {
    const c = (await Arrivals.start()).campaign;
    let once!: ReturnType<typeof read>, again!: ReturnType<typeof read>;
    expect(built(['screen', 'leaf', 'menu'], () => { once = read(c); again = read(c); }))
      .toEqual({ screen: 1, leaf: 1, menu: 1 });
    expect(again.screen).toBe(once.screen);
    expect(again.leaf).toBe(once.leaf);
    expect(again.leaf.glance).toBe(once.leaf.glance!);
    expect(again.menu).toBe(once.menu);
    // And worked out afresh, the same.
    const fresh = afresh(() => read(c));
    expect(fresh.screen).not.toBe(once.screen);
    expect(fresh).toEqual(once);
  });
  it('is read by the runner as by any other client', async () => {
    const s = await Arrivals.start(), c = s.campaign, r = new Runner(s);
    r.said();
    await r.ask(JSON.stringify({ act: Arrivals.way(s, 'p1') }));
    const screen = ScreenModel.build(c);
    expect(built(['screen', 'leaf'], () => {
      expect(Narrator.leaf(c, screen, r.last)).toBe(r.leaf!);
      expect(ScreenModel.build(c)).toBe(screen);
    })).toEqual({ screen: 0, leaf: 0 });
  });
  it('works out again only what turns on the question where the question alone changes', async () => {
    const s = await Arrivals.start(), c = s.campaign, before = read(c), frame = PlayerFrame.of(c);
    let after!: ReturnType<typeof read>;
    await Played.perform(s, 'focus:page:1');
    expect(built(['screen', 'leaf', 'menu', 'rows', 'observe'], () => { after = read(c); }))
      .toEqual({ screen: 0, leaf: 0, menu: 0, rows: 0, observe: 0 });
    expect(PlayerRevision.of(c).question.focus).toEqual({ kind: 'place', page: 1 });
    expect(PlayerFrame.of(c)).not.toBe(frame);
    expect(after.screen).toBe(before.screen);
    expect(after.leaf).toBe(before.leaf);
    expect(after.menu).toBe(before.menu);
  });
});
