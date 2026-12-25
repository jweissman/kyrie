import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { Obituary } from '../../src/narrative/obituary';
import type { CampaignEvent } from '../../src/record';

// The ending counts those the company fought, not those who came to their turn (OR-8070: "one against one" over a
// death to two wolves, the second never having acted). A told number is the world's. A mage alone falls to two
// barrow-kings; the fight is then read again with every act of the king who did not strike the last blow taken out of
// its record, which is the row's own case whatever the dice gave: a foe that stood in the fight and took no turn.
const den = `
  Place den "the den" is room at 0, 0 outdoors.
  Company party "You" of 1 at den.
  Person kings "the barrow-kings" at den { Role "the last kings of the barrow". Species revenant. Level 5. Numbers 2.
    Temperament territorial. Lair den. }
  Goal false.`;
class Fought {
  // The fight's record without the acts of one who stood in it.
  static without(history: readonly CampaignEvent[], idle: string): CampaignEvent[] {
    return history.map(e => ({ ...e, combat: e.combat.filter(c => c.type !== 'action' || c.command.actor !== idle) }));
  }
  static against(campaign: Parameters<typeof Obituary.of>[0]): string | undefined {
    return Obituary.of(campaign).lines.find(l => / against /.test(l));
  }
}
describe('the ending of a fight lost', () => {
  it('counts every foe that stood in it, one that never came to its turn among them', async () => {
    const t = await Tiny.start(den,
      { seed: 'a', party: [{ name: 'Ama', raceId: 'human', classId: 'mage' }], horizon: ['inhabitants'] });
    const r = new Runner(t.session); r.said();
    await r.ask(JSON.stringify({ act: 'attack(t__kings)' }));
    for (let i = 0; i < 40 && t.campaign.running; i++) { await r.ask(JSON.stringify({ act: 'fight:through' })); }
    expect(t.campaign.running).toBe(false);
    expect(Fought.against(t.campaign)).toMatch(/; two against one\.$/);
    const party = new Set(t.campaign.readout.partyIds), fight = t.campaign.history.flatMap(e => e.combat);
    const stood = fight.find(c => c.type === 'initiative')!.order.map(o => o.id).filter(id => !party.has(id));
    const blow = [...fight].reverse().find(c => c.type === 'damage' && party.has(c.target));
    const idle = stood.find(id => blow?.type !== 'damage' || id !== blow.actor)!;
    expect(stood.length).toBe(2);
    const history = Fought.without(t.campaign.history, idle);
    expect(history.flatMap(e => e.combat).some(c => c.type === 'action' && c.command.actor === idle)).toBe(false);
    const read = Object.create(t.campaign, { history: { value: history } }) as typeof t.campaign;
    expect(Fought.against(read)).toMatch(/; two against one\.$/);
  });
});
