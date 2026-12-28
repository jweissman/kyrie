import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import type { Aimed } from '../../src/presentation/aim-answer';
import { AimRelit } from '../../src/presentation/aim-relit';
import type { Promoted } from '../../src/presentation/glance-types';
import type { Candidate } from '../../src/presentation/promotion';

// What takes its time is not done beside a band the company could not beat, but on the way back from it (AimBack).
const stair = (band: string, dark = false) => `
  Place stone "the back-stone" is room underground. Place foot "the stair's foot" is room underground.
  Place bones "the hall of the bones" is room underground.
  Passage flight "the flight" is stair between stone and foot. Passage arch "the arch" is path between foot and bones.
  ${dark ? 'Initially Assert unlit(stone). Initially Assert unlit(foot). Initially Assert unlit(bones).' : ''}
  ${band}
  Company party "You" of 2 at stone.
  Objective bottom when not been(party, bones) toward bones "Find {bones}.".
  Goal false.`;
const rook = (level: number, more: string) => `Person band "Captain Rook" at foot { Role "a sell-sword". Ancestry human.
  Calling warrior. Level ${level}. ${more} }`;
const start = async (kyr: string) => (await Tiny.start(kyr, { horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants'],
  party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })) })).follow('bottom');
const fallen = (t: Tiny): Tiny => {
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  try { lease.creatures[1]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection();
  return t.look();
};
const golds = (t: Tiny) => t.gold.map(a => a.label);
const down = async (kyr: string) => fallen(await (await start(kyr)).perform('go(t__flight,t__foot)'));
const minded = 'Temperament territorial. Lair foot.', tend = 'Tend Thea: bind the wounds';

describe('one of the company down beside a band it could not beat', () => {
  it('is led back the way they came, and the wounds bound there', async () => {
    for (const temper of ['', minded]) {
      const t = await down(stair(rook(8, temper)));
      expect(golds(t)).toEqual(['To the back-stone']);
      expect(t.glance.continuance?.said).toBe('Thea is down, with Captain Rook at hand: go back, and bind the wounds there.');
      await t.perform(t.gold[0]!.command!);
      expect([t.where(), ...golds(t)]).toEqual(['t__stone', tend]);
    }
  });
  it('is tended where they lie with nobody there, or one they would beat, or another such band behind them', async () => {
    expect(golds(await down(stair('')))).toEqual([tend]);
    const behind = rook(8, '').replace('band "Captain Rook', 'other "Captain Hale').replace('at foot', 'at stone');
    expect(golds(await down(stair(rook(8, '') + behind)))).toEqual([tend]);
  });
});
describe('a light in its last minutes beside such a band', () => {
  it('is followed by the next on the way back, never by one whose lighting begins the fight', async () => {
    const t = await start(stair(rook(8, minded), true));
    await t.perform(`light_item(${t.screen.items.find(i => i.kind === 'torch')!.id})`);
    for (let i = 0; i < 12 && t.screen.expedition.flame!.left! > 10; i++) { await t.play('Wait a while'); }
    await t.perform('go(t__flight,t__foot)');
    // Captain Rook's patience has minutes left: the light is lit there, and the gold goes on after it.
    expect(golds(t)).toEqual(['Thea: light a torch']);
    // Its last minute, and the lighting is marked as the fight it begins (Marks.rouses).
    const [light, on, back] = t.glance.acts, acts = [{ ...on!, continues: true as const }];
    const cand = (a: Promoted, more: Partial<Candidate>): Candidate =>
      ({ choice: a.choice, label: a.label, kind: 'way', whys: [a.why], order: 0, marks: [], ...more });
    const lit = cand(light!, { kind: 'light', marks: [{ kind: 'fight', said: 'It means a fight.', danger: 'deadly', ask: true }] });
    const led = (...cands: Candidate[]) => AimRelit.led<Aimed>(t.campaign, t.screen, { acts }, cands);
    const at = led(lit, cand(back!, { exit: t.screen.exits.find(e => e.destination.id === 't__stone')!.id }));
    expect(at.acts.filter(a => a.continues).map(a => a.label)).toEqual(['To the back-stone']);
    expect(at.continuance?.said).toBe('The torch is in its last minutes, with Captain Rook at hand: go back, and light the next there.');
    expect(led(lit).acts).toBe(acts);
  });
});
