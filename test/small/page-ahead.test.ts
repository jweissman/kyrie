import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Twins } from '../support/twins';
import { Runner } from '../../src/cli/runner';
import { CommandCoordinator } from '../../src/session/command-coordinator';
import { Supposed } from '../../src/campaign/supposed';
import { DangerSense } from '../../src/presentation/danger-sense';
import { FightBudget } from '../../src/presentation/fight-budget';
import { KeptParts } from '../../src/presentation/kept-parts';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import { Operators } from '../../src/campaign/operators';
import type { Frame } from '../../src/creation/protocol';
import { EngineAside } from '../../web/engine/engine-aside';
import { EngineTakeUp } from '../../web/engine/engine-take-up';

// The page of a way on nobody has walked, read while the player reads as if the company stood there (OR-13110;
// Supposed), so that the step that comes to it finds most of it read. What the step then shows is what it shows with
// nothing read ahead and nothing kept; the page where the company stands is not changed by it; a thing of the place
// written since is read again; and no fight is played for it, nor any danger said.
const kyr = `
  Place yard "the yard" is room outdoors. Place barn "the barn" is room indoors. Place den "the den" is room underground.
  Passage door "a door" is path between yard and barn.
  Passage hole "a hole" is passage between barn and den.
  Item pail "a pail" is torch at barn. Item crook "a crook" is torch at yard.
  Person dil "Dil" at barn { Role "a drover". Species human. }
  Person rats "the rats" at den { Role "rats". Species rat. Numbers 3. Level 1. Temperament territorial. Lair den. }
  Company party "You" of 1 at yard.
  Goal false.`;
const begun = (world = kyr) => Tiny.start(world, { horizon: ['inhabitants', 'belongings', 'canon'],
  party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
const calm = kyr.replace(/Person [^\n]*/g, '');
// One start of it for the claims that take no step in it.
let started: ReturnType<typeof begun> | undefined;
const quiet = () => started ??= begun(calm);
const way = (r: Runner, to: string) => { const { offer } = r.said();
  return JSON.stringify({ act: [...offer.primary, ...offer.rest].find(o => o.id.includes(to))!.id }); };
describe('the page of a way on, read ahead of the step that comes to it', () => {
  it('is, when the company comes, the page it would be with nothing read ahead', async () => {
    const kept = (await begun()).session, fresh = (await begun()).session;
    const k = new Runner(kept), f = await Twins.afresh(() => new Runner(fresh));
    // Nor by the first step tried, and taken back (CommandCoordinator.tried).
    CommandCoordinator.tried(kept.campaign, 'go(party,t__door,t__yard,t__barn)');
    for (const to of ['barn', 'yard', 'barn', 'den']) {
      const before = Twins.seen(kept);
      EngineTakeUp.read(kept);
      expect(Twins.seen(kept)).toEqual(before);
      expect(await Twins.afresh(() => way(f, to))).toBe(way(k, to));
      await Twins.step({ kept, fresh, k, f }, way(k, to));
    }
  });
  // What the barn held is written between the reading ahead and the step.
  it('is read again where what it read has been written since', async () => {
    const [ahead, plain] = [(await begun()).session, (await begun()).session], pages = [];
    EngineTakeUp.read(ahead);
    for (const s of [ahead, plain]) {
      const c = s.campaign, pail = c.world.related('at', 't__pail')[0]!;
      c.commitWorld(c.world.apply([{ kind: 'retract', call: pail },
        { kind: 'assert', call: ModuleWriter.call('at', 't__pail', 't__den') }]));
      const r = new Runner(s);
      await r.ask(way(r, 'barn'));
      pages.push(Twins.seen(s));
    }
    expect(pages[0]).toEqual(pages[1]!);
    expect(JSON.stringify(pages[0]!.screen)).not.toContain('t__pail');
  });
  // With nobody about: a page that waits on a fight, the rats' heard from the barn, is read only as far as that.
  it('is found read by the step: what the page keeps of the place is not worked out again', async () => {
    const worked = async (read: boolean) => {
      const { session } = await begun(calm), r = new Runner(session), act = way(r, 'barn');
      if (read) { EngineTakeUp.read(session); }
      let parts = 0;
      KeptParts.told = () => { parts++; };
      try { await r.ask(act); } finally { KeptParts.told = undefined; }
      return parts;
    };
    const plain = await worked(false);
    expect(await worked(true)).toBeLessThan(plain);
  });
  // What is kept by where the company has been (the country's chart, the ways it knows, each search of them): it had
  // been nowhere new as the place was read ahead, and all of it was worked out again behind the step (OR-13486). With
  // nobody about, for a page that waits on a fight is read only as far as that.
  it('has the ways known there already, and searched: the step searches none again', async () => {
    const worked = async (read: boolean) => {
      const { session } = await begun(calm), r = new Runner(session), act = way(r, 'barn'), by: string[] = [];
      if (read) { EngineTakeUp.read(session); }
      PresenterNode.told = name => { by.push(name); };
      try { await r.ask(act); } finally { PresenterNode.told = undefined; }
      return by.filter(name => ['chart part', 'known ways', 'ways searched'].includes(name));
    };
    expect((await worked(false)).length).toBeGreaterThan(3);
    expect(await worked(true)).toEqual([]);
  });
  // The rats' room as if the company stood in it: what it says of them waits on fights not played.
  it('plays no fight and says no danger, and leaves the rest to the step', async () => {
    DangerSense.forget();
    const { session } = await begun(), r = new Runner(session);
    await r.ask(way(r, 'barn'));
    // The barn's own page, which says how the way down would go; then only the den's is left to read.
    EngineTakeUp.read(session);
    const { played } = DangerSense, there = new Supposed(session.campaign, 't__den');
    expect(FightBudget.unreckoned(() => ScreenModel.build(there))).toBeUndefined();
    EngineTakeUp.read(session);
    expect(DangerSense.played).toBe(played);
  });
  it('is asked what is on offer there a few schemas at a time, and none of them again for the whole', async () => {
    const { session: { campaign } } = await quiet(), there = new Supposed(campaign, 't__barn');
    const ground = spyOn(Operators.prototype as unknown as { schemaOps(): unknown[] }, 'schemaOps');
    const few = Supposed as unknown as { piece: number }, was = few.piece, turns: number[] = [];
    few.piece = 3;
    try {
      const steps = there.opening();
      while (!steps.next().done) { turns.push(ground.mock.calls.length); ground.mockClear(); }
      expect(turns.reduce((n, x) => n + x, 0)).toBeGreaterThan(3);
      expect(Math.max(...turns)).toBeLessThanOrEqual(3);
      const offered = there.offered();
      expect(ground.mock.calls.length).toBe(0);
      expect(offered.map(a => a.id)).toEqual(new Supposed(campaign, 't__barn').offered().map(a => a.id));
    } finally { ground.mockRestore(); few.piece = was; }
  });
  // Once the frame has gone, not after the while the rest waits: whoever presses on at once finds it read (OR-13486).
  it('is read at once where the page leads with the way', async () => {
    const t = await quiet(), { session, screen, leaf } = t, observe = spyOn(PlayerView, 'observe');
    const aside = new EngineAside(() => ({ session, screen, acting: false }), () => undefined,
      new EngineTakeUp(() => ({ toward: [], screen }), () => undefined));
    const read = () => observe.mock.calls.some(([at]) => at instanceof Supposed && at.supposed === 't__barn');
    try {
      aside.asked(session, { screen, leaf } as unknown as Frame);
      expect(read()).toBe(false);
      for (let i = 0; i < 400 && !read(); i++) { await Bun.sleep(1); }
      expect(read()).toBe(true);
    } finally { aside.stop(); observe.mockRestore(); }
  });
  // A green has more ways on than its page has rows, and a page read is kept.
  it('is read whole only where the page has a row for the way, and what is on offer asked of the rest', async () => {
    const lanes = ['n', 'e', 's', 'w', 'x', 'y', 'z'].map(at => `Place ${at} "lane ${at}" is room outdoors.
      Passage to${at} "the way to lane ${at}" is path between cross and ${at}.`).join(' ');
    const { session } = await Tiny.start(`Place cross "the cross" is room outdoors. ${lanes}
      Company party "You" of 1 at cross. Goal false.`, { horizon: ['inhabitants', 'belongings', 'canon'] });
    new Runner(session).said();
    const rows = session.told!.question.place!.rows.map(x => x.id).filter(id => id.startsWith('exit:'));
    const whole = new Set<string>(), asked = new Set<string>(), there = (at: unknown) => at instanceof Supposed
      ? [`exit:${at.world.one('at', 'party')}`] : [];
    const observe = spyOn(PlayerView, 'observe'), offered = spyOn(Supposed.prototype, 'offered');
    try {
      EngineTakeUp.read(session);
      for (const [at] of observe.mock.calls) { there(at).forEach(id => whole.add(id)); }
      for (const at of offered.mock.contexts) { there(at).forEach(id => asked.add(id)); }
    } finally { observe.mockRestore(); offered.mockRestore(); }
    expect(rows.length).toBeGreaterThan(0);
    expect([...whole].sort()).toEqual([...rows].sort());
    expect(asked.size).toBe(7);
  });
});
