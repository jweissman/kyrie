import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Twins } from '../support/twins';
import { Runner } from '../../src/cli/runner';
import { Supposed } from '../../src/campaign/supposed';
import { DangerSense } from '../../src/presentation/danger-sense';
import { FightBudget } from '../../src/presentation/fight-budget';
import { KeptParts } from '../../src/presentation/kept-parts';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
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
const begun = () => Tiny.start(kyr, { horizon: ['inhabitants', 'belongings', 'canon'],
  party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
const way = (r: Runner, to: string) => { const { offer } = r.said();
  return JSON.stringify({ act: [...offer.primary, ...offer.rest].find(o => o.id.includes(to))!.id }); };
describe('the page of a way on, read ahead of the step that comes to it', () => {
  it('is, when the company comes, the page it would be with nothing read ahead', async () => {
    const kept = (await begun()).session, fresh = (await begun()).session;
    const k = new Runner(kept), f = await Twins.afresh(() => new Runner(fresh));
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
  it('is found read by the step: what the page keeps of the place is not worked out again', async () => {
    const worked = async (read: boolean) => {
      const { session } = await begun(), r = new Runner(session), act = way(r, 'barn');
      if (read) { EngineTakeUp.read(session); }
      let parts = 0;
      KeptParts.told = () => { parts++; };
      try { await r.ask(act); } finally { KeptParts.told = undefined; }
      return parts;
    };
    const plain = await worked(false);
    expect(await worked(true)).toBeLessThan(plain);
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
