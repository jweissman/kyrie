import { beforeAll, describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { FirstHourBands, type Banded } from '../../../scripts/first-hour-bands';
import { ImpatientWalk } from '../../support/impatient-walk';
import { ReckonedContract } from '../../support/reckoned-contract';
import { ToldContract } from '../../support/told-contract';
import { ScreenModel } from '../../../src/ui/screen-model';
import { DangerSense } from '../../../src/presentation/danger-sense';
import { Undertakings } from '../../../src/presentation/undertakings';
import type { Campaign } from '../../../src/campaign/campaign';
import type { CreatureStore } from '../../../src/creature-store';
import { ToldWalk } from '../../support/told-walk';
import { Advancement } from '../../../src/rules/advancement';
import { PlaySession } from '../../../src/session/play-session';
import type { Battle } from '../../../src/battle';
import { CombatModel } from '../../../src/ui/combat-model';
import { FightChange } from '../../../src/fight-change';
import { Hurt } from '../../../src/presentation/hurt';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › Fights foretold (the economy review,
// 27 November, OR-1391: difficulty is bimodal, many trivial fights and a sudden lethal one; each dangerous class wants
// a truthful witness before it): the reference seed's first dungeon (s0's barrow, its halls and the grave below), every
// band in it fought by a first-level company alone, a warrior, a mage and a thief (the fragile), ten seeded trials a
// band. What the company's reckoning said before it began is never kinder than the fight: one it loses seven times in
// ten or more is said grave or deadly, and asks before it is joined; one said fair or slight is lost at most once in
// ten. Measured 27 November: of 42 bands, every one held.
const callings = ['human/warrior/Wenna', 'elf/mage/Ilse', 'human/thief/Tam'];
describe('Conflict › Fights foretold', () => {
  const fought = new Map<string, Banded[]>();
  beforeAll(async () => {
    for (const as of callings) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 's0', '--as', as, '--opening', 'none']));
      fought.set(as, FirstHourBands.within(journey.session.campaign, 'region__s1_ud_', 10));
    }
  }, 600000);
  // Each calling's case named in words, so that the feature file's names are read without running the spec.
  const foretold = (as: string) => {
    const bands = fought.get(as)!;
    expect(bands.length).toBeGreaterThan(8);
    const lost = bands.filter(b => b.won * 10 <= b.trials * 3);
    expect(lost.filter(b => !['grave', 'deadly'].includes(b.said) || !b.asks).map(b => `${b.name}: ${b.said}`)).toEqual([]);
    const easy = bands.filter(b => ['fair', 'slight'].includes(b.said));
    expect(easy.filter(b => b.fell * 10 > b.trials).map(b => `${b.name}: fell ${b.fell}`)).toEqual([]);
  };
  it('says a fight a first-level warrior cannot win is grave before it starts, and never says less',
    () => foretold(callings[0]!));
  it('says a fight a first-level mage cannot win is grave before it starts, and never says less',
    () => foretold(callings[1]!));
  it('says a fight a first-level thief cannot win is grave before it starts, and never says less',
    () => foretold(callings[2]!));
});

// Conflict › One fact, one reckoning (OR-10211; the
// owner's family 2 of 26 December, asks/2026-12-18-structure.md; the impatient presser's second run,
// impatient-presser-v3-2). Tam's life replayed headless into the old workings (ImpatientWalk), the wolves at the adit
// mouth fought, and the company then set as the run had it there:
// - P33/P45: "nothing more of the old workings … is open … more hands" stood beside "To the adit", which went on in;
// - P46/P78/P121: the goblins "a hard fight", then "beyond you" (Tam at four, Wenna down), then "should be won", the
//   words changing with no word why; and every surface that names them reads one reckoning;
// - P76/P77: a forecast flipped one press after a light was lit, with no word that the light changed it.
class Company {
  static set(c: Campaign, hp: (name: string) => number): void {
    const store = (c as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...c.readout.partyIds]);
    try {
      // No more than the body holds (a warrior's and a ranger's are the SRD's: OR-10655).
      for (const m of lease.creatures) { m.state.hp = Math.min(hp(m.name), m.base.maxHp); }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    c.refreshProjection();
  }
}
describe('Conflict › One fact, one reckoning', async () => {
  const j = await ImpatientWalk.tam(), c = j.campaign;
  await ImpatientWalk.out(j);
  // To the pin at the air shaft, and round to the adit's mouth: the gold goes in by the shaft since her pin's own aim
  // is followed (OR-10865), and what is held to the reckoning here is met from the mouth.
  for (let n = 0; n < 12 && Undertakings.followed(c)?.id === 'origin__gone'; n++) { await ImpatientWalk.gold(j, 1); }
  j.put('party', 'region__s1_ud_adit_mouth');
  for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.fight('Attack'); }
  it('never says nothing more is open where a way on into the workings is offered', () => {
    Company.set(c, n => /Wenna/.test(n) ? 13 : 8);
    const screen = ScreenModel.build(c);
    expect(screen.exits.some(e => /adit$/.test(e.destination.id) && !e.visited)).toBe(true);
    expect(ReckonedContract.open(c, screen)).toEqual([]);
    expect(ImpatientWalk.glance(j).continuance?.said ?? '').not.toMatch(/What is left of .* lies past/);
    Company.set(c, n => /Wenna/.test(n) ? 13 : 16);
  });
  it('says why a band\'s forecast changed, on every surface that names them, from one reckoning', async () => {
    // The first band of the workings' first level it could talk to: who that is, and where, is the world's own draw.
    const contract = new ReckonedContract(), adits = c.module.entities.filter(e => e.type === 'group'
      && /^region__s1_ud_adit_\w+_dwellers$/.test(e.id));
    const talks = () => [...ToldContract.acts(ScreenModel.build(c)).values()].some(a => a.reckoned?.failed);
    const band = adits.find(g => { j.put('party', c.world.one('at', g.id)!); return talks(); })!.id;
    const read = () => {
      const screen = ScreenModel.build(c), row = screen.people.find(p => p.id === band)!.reckoning!;
      const parley = [...ToldContract.acts(screen).values()].filter(a => a.reckoned?.failed).map(a => a.reckoned!);
      return { row, parley, there: DangerSense.there(c, band)!.danger, breaches: contract.changed(c, screen) };
    };
    const whole = read();
    Company.set(c, n => /Wenna/.test(n) ? 0 : 4);
    const hurt = read();
    expect(hurt.row.danger).not.toBe(whole.row.danger);
    expect(hurt.row.cause).toBe('Wenna Hale is down and you are hurt');
    expect(hurt.row.text).toMatch(/^Now that Wenna Hale is down and you are hurt, /);
    // The parley's failure, the row and the banner's reading: the same words of why. The failure is the other fight,
    // begun by them (ChoiceFight), so its word may be the worse, never the kinder (28 December: beyond Tam at four
    // where they fall on him, could be lost where he strikes first).
    expect(hurt.parley.length).toBeGreaterThan(0);
    const worst: readonly string[] = ['slight', 'fair', 'hard', 'grave', 'deadly'];
    expect(hurt.parley.every(p => worst.indexOf(p.danger) >= worst.indexOf(hurt.row.danger)
      && p.cause === hurt.row.cause)).toBe(true);
    expect(hurt.there).toBe(hurt.row.danger);
    expect(read().row.cause).toBe(hurt.row.cause);
    Company.set(c, n => /Wenna/.test(n) ? 13 : 16);
    const mended = read();
    expect(mended.row.danger).toBe(whole.row.danger);
    expect(mended.row.cause).toBe('Wenna Hale is up again and you are mended');
    expect([...whole.breaches, ...hurt.breaches, ...mended.breaches]).toEqual([]);
  });
  it('says why, where a light lit changes what is heard beyond the crossing', async () => {
    await j.play('To the crossing');
    const contract = new ReckonedContract(), drawn = () => [...ToldContract.acts(ScreenModel.build(c)).values()]
      .find(a => /^Draw out/.test(a.label))?.reckoned;
    const before = drawn();
    contract.changed(c, ScreenModel.build(c));
    await j.play('your candle: Light');
    const after = drawn();
    // Re-pinned 26 December (ed170ffa8, OR-10310: the reckoning plays plain blows by turns with the tactics): beyond
    // the crossing reads "a hard fight … you could fall" by torchlight and by candlelight alike, so the candle changes
    // nothing to tell; where it changes the forecast, it says so (the clause itself: test/small/forecast-cause).
    // And from the dark, the light had is part of why (28 December: set down at the mouth, she carries no torch lit).
    // Nothing more to tell, that is: why it had changed already, the two mended since they last heard of it, is said by
    // either light (29 December, the walk here led by who is asked after the sister: OR-13470).
    expect(before?.danger).toBeDefined();
    expect(after?.cause).toEqual(after?.danger === before?.danger ? before?.cause
      : expect.stringMatching(/^(you have a light and )?you go by candlelight$/));
    expect(contract.changed(c, ScreenModel.build(c))).toEqual([]);
  });
});

// The told walk reads what every client draws (OR-10304), and what the impatient presser never saw is drawn
// (impatient-presser-v3-3, at 390 by touch, the fast key pressed through each fight):
// - P107 (OR-10300): Tam's second level, earned at the slump's fall in the ore bin, was told in that fight's part; the
//   blasting charge set there fell on the company after it, and the command was told by its last part, so no page
//   said the level waited. Now each part's consequences go on with the command to be told with its last;
// - P100-P106 (OR-10301): what that command's fights cost is what both cost: Wenna's second wind against the slump is
//   counted, never "unhurt" at the charge's end;
const nearLevel = async () => {
  const j = await ImpatientWalk.tam(), c = j.campaign;
  await ImpatientWalk.out(j);
  const store = (c as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...c.readout.partyIds]);
  // Out of the pit with Wenna, both near a second level.
  try {
    for (const m of lease.creatures) { m.state.experience = Advancement.threshold(2) - 20; }
    lease.commit(lease.creatures);
  }
  finally { lease.release(); }
  c.refreshProjection();
  return j;
};
it('tells a level earned in a command\'s first fight where the command is told, and counts both fights\' cost', async () => {
  const j = await nearLevel(), c = j.campaign;
  const foot = 'region__s1_ud_haulage_chute_foot';
  j.put('party', foot);
  // The first band of the level above come down on it after: the charge that had is a thing now, and no foe (OR-10873).
  const after = c.module.entities.find(e => /^region__s1_ud_adit_\w+_dwellers$/.test(e.id))!.id;
  j.put(after, foot);
  j.assert('assails', after, c.playerActor!);
  const walk = new ToldWalk(j), slump = j.choices().find(o => o.command === `attack(${foot}_dwellers)`)!;
  let last: Battle | undefined;
  const how = (b: Battle) => { last = b; return PlaySession.auto(b); };
  await walk.turn(() => j.perform(slump.command, slump.label, undefined, how), slump.label);
  // Two fights in one command: the slump's, then theirs.
  expect(c.history.at(-1)!.prelude?.action).toMatch(/dwellers/);
  expect(walk.breaches.filter(b => /drawn by no client/.test(b))).toEqual([]);
  expect(walk.breaches.filter(b => /level 2/.test(b))).toEqual([]);
  // The fight's end counts what each fight of the command did: its whole record, Wenna's second wind among it.
  const told = c.history.at(-1)!.combat, ours = last!.state.combatants.filter(f => f.team === 'fighters');
  const whole = FightChange.of(told, ours);
  expect(told.filter(e => e.type === 'initiative').length).toBeGreaterThanOrEqual(2);
  expect(CombatModel.ended(last!, told).cost).toEqual(ours.map(f => Hurt.cost(whole.get(f.id)!,
    f.id === last!.state.you ? { ...f, name: 'You' } : f)));
}, 60000);
