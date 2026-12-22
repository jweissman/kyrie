import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Foregone } from '../../src/ui/foregone';
import { Terminal } from '../../src/cli/terminal';
import { PlayerView } from '../../src/presentation/player-view';
import type { Asking } from '../../src/cli/terminal-input';

// A foregone fight is one act (the first blind playtest, 14 November: six rounds of a fight the game had called
// easily won; BP-01). An attack the reckoning calls easily won is fought through by the company's own tactics, asking
// nothing, unless it turns; a fight of any danger is the player's, turn by turn. The terminal and the page's host read
// the one rule (Foregone). The SRD rat's accurate bite can leave a wound even against a tenth-level warrior, so its
// fair reckoning at ninth level remains turn by turn; an owlbear against a second-level warrior remains beyond them.
const cellar = (foe: string, level = foe === 'rat' ? 9 : 2) => Tiny.start(`
  Place cellar "the cellar" is room at 0, 0.
  Person foe "${foe === 'rat' ? 'a rat' : 'an owlbear'}" at cellar { Role "what is in the cellar". Species ${foe}. }
  Company party "You" of 1 at cellar.`, { horizon: ['inhabitants', 'canon'],
  party: [{ name: 'Wat', raceId: 'human', classId: 'warrior', level }] });
const attack = (t: Tiny) => PlayerView.choices(t.campaign).find(r => r.action.schema === 'attack')!.choice;
describe('a foregone fight', () => {
  it('keeps the accurate rat turn by turn, and does not forego an owlbear', async () => {
    const rat = await cellar('rat'), ogre = await cellar('owlbear');
    expect(rat.screen.people.find(p => p.id === 't__foe')?.reckoning?.danger).toBe('fair');
    expect(Foregone.is(rat.screen, attack(rat).id)).toBe(false);
    expect(Foregone.is(ogre.screen, attack(ogre).id)).toBe(false);
  });
  it('asks the player for a turn against the rat', async () => {
    const t = await cellar('rat'), asked: string[] = [], label = attack(t).name;
    const answers = [label], input = { close: () => undefined, ask: async (q: string) => {
      asked.push(q); return answers.shift() ?? 'q';
    } } as Asking;
    const log = console.log, table = console.table;
    console.log = () => undefined; console.table = () => undefined;
    try { await Terminal.play(t.session, { input }); } finally { console.log = log; console.table = table; }
    // The scene's question, then the turn-by-turn fight's action prompt.
    expect(asked).toHaveLength(2);
    expect(asked[1]).toContain('Action number or name');
    expect(t.session.campaign.readout.creatures.find(c => c.id.startsWith('t__foe'))?.state.hp).toBe(1);
  });
});
