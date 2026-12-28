import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { GoldRounds } from '../support/gold-rounds';
import type { Glance } from '../../src/presentation/glance-types';
import type { CreatureGenerationContext } from '../../src/content';

// The gold's contract at every turn (OR-8752), as the sixteen lives and owner10 hold it (test/gold-rounds): with an aim
// followed, a witnessed gold step, a grave but led step, or a stated frontier, exactly one. Here its reader is shown to
// see each way of breaking it, on a glance taken whole and then broken by hand.
const country = `
  Place town "Hythe" is settlement. Place green "the green" is room within town outdoors.
  Place track "the track" is room outdoors.
  Place far "the far tower" is site. Place far_door "the tower foot" is room within far outdoors.
  Passage p1 "the lane" is path between green and track. Passage p2 "the old road" is path between track and far_door.
  Company party "You" of 1 at green.
  Entity hoard_found: fact "The tower's hoard is under its floor.". Initially Assert established(hoard_found).
  Objective tower when not knows(party, hoard_found) toward far "Find what is hidden in the far tower.".`;
describe('the gold\'s contract', () => {
  it('holds on a glance with an aim followed, and is broken by each way out of it', async () => {
    const t = (await Tiny.start(country, { horizon: ['inhabitants'] })).follow('tower'), g = t.glance;
    const breach = (x: Glance) => GoldRounds.breach(t.campaign, x, t.screen);
    expect(g.continuance?.kind).toBeDefined();
    expect(breach(g)).toBeUndefined();
    const witness = g.acts[0]!.choice, plain = g.acts.map(a => ({ ...a, continues: undefined }));
    expect(breach({ ...g, continuance: undefined })).toMatch(/followed, and no step/);
    expect(breach({ ...g, continuance: { kind: 'gilded', witness: 'nowhere' } })).toMatch(/not drawn/);
    expect(breach({ ...g, acts: plain, continuance: { kind: 'gilded', witness } })).toMatch(/gold none/);
    expect(breach({ ...g, acts: plain.map(a => ({ ...a, continues: true })), continuance: { kind: 'led', witness } }))
      .toMatch(/led by .* gold/);
    expect(breach({ ...g, acts: plain, continuance: { kind: 'led', witness } })).toBeUndefined();
    expect(breach({ ...g, continuance: { kind: 'frontier', said: ' ' } })).toMatch(/says nothing/);
  });
  // OR-10562: the page said "Attack Avarrax: your aim's way, at a risk", and offered no such row. So of a fight the
  // company would likely win, and the one who plays may well fall in; one beyond it is not led to at a risk (OR-13047:
  // test/small/led-fight), but said to be what keeps the aim.
  const foe = async (of: string, party: { name: string; classId: string; level: number }[]) => (await Tiny.start(`
      Place town "Hythe" is settlement. Place nave "the nave" is room within town.
      Place tower "the tower" is room within town. Passage stair "the stair" is stair between nave and tower.
      Company party "You" of ${party.length} at tower.
      Person drake "Avarrax" at tower { Role "a foe". Species ${of}. }
      Objective slay when not dead(drake) "Avarrax stands between you and the hoard.". Goal false.`,
  { horizon: ['inhabitants'], party: party.map(p => ({ raceId: 'human', ...p })) as CreatureGenerationContext[] })).follow('slay');
  it('draws the row of a step it leads to at a risk, in no gold', async () => {
    const t = await foe('goblin. Level 1', [{ name: 'Sib', classId: 'mage', level: 1 }, { name: 'Car', classId: 'warrior', level: 1 }]);
    const g = t.glance;
    expect(g.continuance).toMatchObject({ kind: 'led', witness: 't__drake/0:Attack' });
    expect(g.acts.map(a => [a.label, !!a.continues])).toEqual([['To the nave', false], ['Attack Avarrax', false]]);
    expect(GoldRounds.breach(t.campaign, g, t.screen)).toBeUndefined();
  });
  it('leads to no fight beyond the company, and says what keeps the aim', async () => {
    const t = await foe('troll. Level 5', [{ name: 'Tam', classId: 'warrior', level: 3 }]), g = t.glance;
    expect(g.continuance).toEqual({ kind: 'frontier', need: true,
      said: 'Avarrax here is beyond you as you are; more hands, or more seasoning, first.' });
    expect(g.acts.map(a => [a.label, !!a.continues])).toEqual([['To the nave', false]]);
    expect(GoldRounds.breach(t.campaign, g, t.screen)).toBeUndefined();
  });
  // And the trust it carries (the impatient presser's third cold run, P73-P153; OR-8094): never gold on a row whose
  // own words say it risks the one who goes, never a journey on past one who warns the company off, and never a stop
  // the page does not draw.
  it('is broken by gold on a risk, a journey past a warning, or a frontier undrawn', async () => {
    const t = (await Tiny.start(country, { horizon: ['inhabitants'] })).follow('tower'), seen = t.glance;
    const breach = (x: Glance, screen = t.screen) => GoldRounds.breach(t.campaign, x, screen);
    // Its first row gilded by hand, a witnessed gold step: whole.
    const g: Glance = { ...seen, acts: seen.acts.map((a, i) => ({ ...a, continues: i ? undefined : true as const })),
      continuance: { kind: 'gilded', witness: seen.acts[0]!.choice } };
    expect(breach(g)).toBeUndefined();
    const risked = g.acts.map(a => !a.continues ? a : { ...a, marks: [{ kind: 'trap' as const,
      said: 'If it goes off: about 11 harm to whoever goes first. Tam has 4 left: it could kill.', ask: true }] });
    expect(breach({ ...g, acts: risked })).toMatch(/^gold on .*it could kill/);
    const asked = g.acts.map(a => !a.continues ? a : { ...a, marks: [{ kind: 'fight' as const, said: 'Could be lost', ask: true }] });
    expect(breach({ ...g, acts: asked })).toMatch(/^gold on /);
    const journey = g.acts.map(a => !a.continues ? a : { ...a, command: 'travel:far' });
    expect(breach({ ...g, acts: journey }, { ...t.screen, warned: { by: 'a boar', left: 5, id: 'boar' } }))
      .toMatch(/a journey past a boar/);
    const said = 'Nothing here is known to hold what your aim waits on.';
    expect(breach({ ...g, acts: g.acts.map(a => ({ ...a, continues: undefined })),
      continuance: { kind: 'frontier', said } })).toMatch(/a frontier the page does not draw/);
    expect(breach({ ...g, acts: g.acts.map(a => ({ ...a, continues: undefined })), need: [said],
      continuance: { kind: 'frontier', said } })).toBeUndefined();
  });
  // Round a longer cycle (impatient-presser-v3-3, P112: the haulage way, the shaft bottom, the ore bin, and back).
  it('is broken by the same move taken a third time round, the story unmoved', () => {
    const round = ['haulage', 'bottom', 'bin', 'bottom', 'haulage'];
    const places = [...round, ...round.slice(1), ...round.slice(1)];
    expect(GoldRounds.rounds(places, places.map(() => 1))).toContain('haulage > bottom, a third time round');
    expect(GoldRounds.rounds(places, places.map((_, i) => i))).toEqual([]);
  });
  // And over turns (OR-8840): a frontier standing a long run while nothing done changes the story is a stall.
  it('is broken by a frontier that stands a long run of turns, the story unmoved', () => {
    const n = GoldRounds.stall, said = 'The road-grant: it wants lore, and the company has none of it.';
    expect(GoldRounds.stalls(Array<string>(n).fill(said), Array<number>(n).fill(3))).toEqual([
      `move ${n - 1}: a frontier stood ${n} turns, the story unmoved: ${said}`]);
    // One short of it; the story moved within it; another frontier, or a step, between.
    expect(GoldRounds.stalls(Array<string>(n - 1).fill(said), Array<number>(n - 1).fill(3))).toEqual([]);
    expect(GoldRounds.stalls(Array<string>(n).fill(said), Array.from({ length: n }, (_, i) => i < n / 2 ? 3 : 4)))
      .toEqual([]);
    const broken = [...Array<string>(n / 2).fill(said), undefined, ...Array<string>(n / 2).fill(said)];
    expect(GoldRounds.stalls(broken, Array<number>(n + 1).fill(3))).toEqual([]);
  });
});
