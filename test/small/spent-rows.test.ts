import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { MenuTree } from '../../src/frame/menu-tree';
import { Spent } from '../../src/presentation/spent';
import { Runner } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { TerminalColour } from '../../src/cli/terminal-colour';
import type { Candidate } from '../../src/presentation/promotion';
import { readFileSync } from 'node:fs';

// Done, seen, exhausted: grey, and never in the four (the owner, 1 December, night: "in general we should always show
// things that you've done/seen/exhausted as grey text; and those options should never make it into the top four",
// and "certain things don't come back if you've tried them until 5 world days"; OR-6700 to OR-6703). An act tried in
// the loft, with nothing changed there since, is spent (Spent: the campaign's own history, no parallel list): the
// glance says so, the four never hold it, and the place's question draws it spent on whichever page it stands; the
// loft changed (its lamp lit) it is fresh; tried again, it rests five world days and comes back fresh.
const loft = `
  Place loft "the loft" is room indoors.
  Place yard "the yard" is room outdoors.
  Passage ladder "the ladder" is door between loft and yard taking 1 minutes.
  Thing straw "a heap of old straw" at loft {
    State lying "A heap of old straw lies under the eaves.".
  }
  Relation lit(place).
  Action rummage "Rummage through the old straw" at loft {
    Time 1.
    Result "Straw, and more straw.".
  }
  Action lamp "Light the loft's lamp" at loft {
    Requires not lit(loft). Time 1.
    On success { Assert lit(loft). }
    Result "The lamp catches.".
  }
  Company party "You" of 1 at loft.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const rummage = 't__rummage(party,t__loft)';
const read = (t: Awaited<ReturnType<typeof Tiny.start>>) => {
  const g = Glanced.of(t.journey.session), frame = g.frame(), first = MenuTree.question(frame, { kind: 'place' }).place!;
  const rows = Array.from({ length: first.page.of }, (_, page) => MenuTree.question(frame, { kind: 'place', page })
    .place!.rows).flat();
  return { spent: g.glance.spent ?? [], four: (g.glance.offer?.primary ?? []).map(o => o.command),
    row: rows.find(r => r.command === rummage) };
};
describe('Spent: done here with nothing new to give', () => {
  it('is grey and never in the four, fresh again once the place changes or five world days pass', async () => {
    const t = await Tiny.start(loft, { pages: true, party, horizon: ['probing'] });
    expect(read(t).spent).toEqual([]);
    await t.journey.step('Rummage through the old straw');
    let now = read(t);
    expect(now.spent).toContain(rummage);
    expect(now.four).not.toContain(rummage);
    // Off the place's pages until it is renewed (OR-8098, the lead's call of 10 December), where it had been grey.
    expect(now.row).toBeUndefined();
    // The loft changed: its lamp lit. What was tried there may give something new.
    await t.journey.step('Light the loft\'s lamp');
    now = read(t);
    expect(now.spent).not.toContain(rummage);
    expect(now.row).toBeDefined();
    expect(now.row?.spent).toBeUndefined();
    // Tried again, it rests five world days (Spent.days), then comes back.
    await t.journey.step('Rummage through the old straw');
    expect(read(t).spent).toContain(rummage);
    await t.journey.step('=day 4 08:00');
    expect(read(t).spent).toContain(rummage);
    await t.journey.step('=day 7 09:00');
    expect(read(t).spent).not.toContain(rummage);
  });
  it('rests the rules\' kinds of trying and every author\'s act, never a way, a wait, a talk or a trade', () => {
    for (const c of ['search(party,t__loft)', 'look_closely(party,t__straw)', 'watch_sky(party)', rummage]) {
      expect(Spent.rests(c)).toBe(true);
    }
    for (const c of ['go(t__ladder,t__yard)', 'wait(party)', 'talk_to(party,t__smith)', 'buy_item(t__rope,party)',
      'attack(party,t__rat)', 'travel:t__yard']) { expect(Spent.rests(c)).toBe(false); }
  });
  it('is never the followed aim\'s own step: its gold stays continuous to its destination', async () => {
    const t = await Tiny.start(loft, { pages: true, party, horizon: ['probing'] });
    await t.journey.step('Rummage through the old straw');
    const c = { choice: 'rummage', label: 'Rummage', command: rummage, kind: 'act', whys: ['toward'], order: 0,
      marks: [] } as Candidate, screen = { elapsed: t.journey.campaign.history.at(-1)!.elapsed };
    expect(Spent.mark(t.journey.campaign, screen, { aimed: true }, [c])[0]!.spent).toBeUndefined();
    expect(Spent.mark(t.journey.campaign, screen, { aimed: false }, [c])[0]!.spent).toBe(true);
  });
  // Pufopude's warrior, 104 to 140: the hut was read as a place with nothing more, and the gold led there (OR-12533).
  it('is never the row the aim is led by, nor is the place it goes, whatever is read of the place', () => {
    const way = (to: string) => ({ choice: `travel:${to}`, command: `travel:${to}`, label: to, kind: 'travel', whys: [],
      order: 0, marks: [], spent: true }) as unknown as Candidate, rows = [way('hut'), way('barn')], idle = new Set(['hut', 'barn']);
    expect(Spent.said(rows, idle)).toEqual({ idle: ['hut', 'barn'], spent: ['travel:hut', 'travel:barn'] });
    for (const kind of ['gilded', 'led'] as const) {
      expect(Spent.said(rows, idle, { kind, witness: 'travel:hut' } as never)).toEqual({ idle: ['barn'], spent: ['travel:barn'] });
    }
  });
  it('is drawn grey by every client: the runner says it, the terminal greys it or says so, the page and the Spectrum '
    + 'dim its words in a neutral ink', async () => {
    const t = await Tiny.start(loft, { pages: true, party, horizon: ['probing'] });
    await t.journey.step('Rummage through the old straw');
    const r = new Runner(t.journey.session), said = r.said('look');
    const rows = RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]);
    expect(rows.find(o => o.does === rummage || o.id === rummage)?.spent).toBe(true);
    expect(said.offer.primary.some(o => o.spent)).toBe(false);
    expect(TerminalColour.choice(5, 'Rummage', { spent: true }, 'none')).toBe('5. Rummage · done');
    expect(TerminalColour.choice(5, 'Rummage', { spent: true }, 'true')).toContain('\x1b[38;2;110;106;98m');
    const css = readFileSync('web/reader/row.css', 'utf8'), zx = readFileSync('web/reader/spectrum.css', 'utf8');
    expect(css).toMatch(/\[data-condition="spent"\] \.choice-row\.choice-row \{ color: var\(--faint\); \}/);
    expect(zx).toMatch(/\.zx-row\.spent:not\(\.lit\) \{ color: var\(--zx-dim\); \}/);
  });
});
