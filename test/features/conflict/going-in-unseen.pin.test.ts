import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { PlayerView } from '../../../src/presentation/player-view';
import { ChoiceList, type Choice } from '../../../src/presentation/choice-list';
import { RowDepth } from '../../../src/frame/row-depth';
import { Checks } from '../../../src/rules/checks';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › Going in unseen (OR-2095). In the
// reference barrow a thief's stealth never came up: Slip past (passages.kyr) asks for a band that guards a way, the
// barrow's bands keep rooms, and the forecourt's dead of the mound, a savage band, fell on a company that moved quietly
// as on any other. Now a company with stealth may steal through a room where a savage band stands and out by its far
// way, with no fight: a Stealth check against the band's passive Perception (ten and its keenest member's Perception,
// the SRD's). Seen, it is in their room, and they fall on it. A company without stealth has no such act. The band
// stays, and is there on the way back.
const mound = `
  Place stair "the stair" is room underground.
  Place yard "the forecourt" is room underground.
  Place gallery "the long passage" is room underground.
  Passage way_in "the way in" is doorway between stair and yard.
  Passage far_way "the far way" is doorway between yard and gallery.
  Person risen "the dead of the mound" at yard { Role "the barrow's dead". Species zombie. Numbers 3. Level 1. Temperament savage. }
  Company party "You" of 1 at stair.
  Goal false.`;
const one = (classId: string) => [{ name: 'Aud', raceId: 'human', classId }];
const start = (classId: string) => Tiny.start(mound, { party: one(classId), horizon: ['inhabitants', 'canon'] });
const steal = 'steal_by(t__yard,t__gallery)';
// Every row the page draws here, as its menu reads them.
const rows = (t: Tiny): Choice[] => ChoiceList.explore(t.screen).flatMap(s => s.choices)
  .flatMap(function leaves(c: Choice): Choice[] { return c.children ? c.children.flatMap(leaves) : [c]; });
const offered = (t: Tiny) => PlayerView.choices(t.campaign).map(r => r.choice.id);
describe('Conflict › Going in unseen', () => {
  it('lets a thief steal through the forecourt past the dead of the mound, and not a warrior', async () => {
    const thief = await start('thief');
    expect(offered(thief)).toContain(steal);
    const row = rows(thief).find(c => c.command === steal);
    // Said by the places alone, never by what stands there, with its odds.
    expect(row?.label).toBe('Steal through the forecourt to the long passage · likely · one try');
    const warrior = await start('warrior');
    expect(offered(warrior).filter(id => id.startsWith('steal_by('))).toEqual([]);
  });
  // "Steal through the hall of six · likely · one try" had said nothing of the six (wanderer-v3-2, P34; OR-14109).
  it('says on its row that failing means a fight, and how hard a one', async () => {
    const row = rows(await start('thief')).find(c => c.command === steal)!;
    expect(row.fails).toMatch(/^fail, and you fight: (beyond you|could be lost)$/);
    expect(row.about).toMatch(/ Fail, and they fall on you first: (more than|you may)/);
    expect(RowDepth.of(row.label, [], undefined, { ...row, final: true }).stake).toContain(row.fails!);
  });
  it('unseen, comes out by the far way with no fight, the dead still where they stood', async () => {
    const t = await start('thief');
    t.journey.roll('pass');
    await t.perform(steal);
    // Against the forecourt's watch: ten and the keenest Perception there, the dead's (the SRD's passive Perception).
    const check = t.campaign.history.at(-1)!.combat.find(e => e.type === 'check');
    const dead = t.campaign.readout.creatures
      .filter(c => t.campaign.actors.find(a => a.id === 't__risen')?.members.includes(c.id));
    expect(dead.length).toBe(3);
    expect(check).toMatchObject({ skill: 'stealth', difficulty: Checks.watch(t.campaign.catalog, dead) });
    expect(t.where()).toBe('t__gallery');
    expect(t.campaign.history.at(-1)!.combat.filter(e => e.type === 'attack')).toEqual([]);
    expect(t.journey.holds('at', 't__risen', 't__yard')).toBe(true);
    expect(t.journey.holds('assails', 't__risen', 'party')).toBe(false);
  });
  it('seen, is in the forecourt, and the dead fall on it', async () => {
    const t = await start('thief');
    t.journey.roll('fail');
    await t.perform(steal);
    expect(t.where()).toBe('t__yard');
    const fought = t.campaign.history.at(-1)!.combat.some(e => e.type === 'attack')
      || t.journey.holds('assails', 't__risen', 'party');
    expect(fought).toBe(true);
  });
});
