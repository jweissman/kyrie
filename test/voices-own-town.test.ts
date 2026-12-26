import { describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';

// Each of Iscoed's three lives is taken by the one it begins beside as the life its opening told (OR-8043): a hand of
// the salt-pans, told by the salter "I can't leave the pans. You can", had been met at the next word with "Holgar takes
// in your road dust", and on the landing of his own town with "A stranger!".
class Begun {
  static async at(origin: string): Promise<Journey> {
    return Journey.of(await DrawnWorld.start('iscoed', { origin,
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }, NodeBundleSource.shared));
  }
  // What somebody says as the company turns to them, by its line's id and its words; and they are left again.
  static async met(j: Journey, who: string): Promise<{ id: string; text: string }> {
    await j.play(`Talk to ${who}`);
    const said = j.session.campaign.history.at(-1)!.voiced?.find(v => v.kind === 'address');
    await j.play('Take your leave');
    return { id: said?.id ?? '', text: said?.text ?? '' };
  }
}
const strange = /stranger|new face|road dust|know you,|not from here|cannot place|You.re back/i;
describe('the one each of Iscoed\'s lives begins beside', () => {
  it('takes a hand of the salt-pans as one of the town\'s own, and so does the town', async () => {
    const j = await Begun.at('pans'), salter = await Begun.met(j, 'Holgar');
    expect(salter.id).toMatch(/^(own|address\.neighbour\.again)/);
    expect(salter.text).not.toMatch(strange);
    await j.play('To the landing at Porthalen');
    for (const who of ['Gwil', 'Ffion Wyn']) { expect((await Begun.met(j, who)).text).not.toMatch(strange); }
  }, 60000);
  // Nest, who has just told the heir who she is, says no more on being turned to until the gate is shut.
  it('takes a drover as a cousin, and the heir to the weir as no stranger', async () => {
    const drove = await Begun.at('drove'), weir = await Begun.at('weir');
    const owain = await Begun.met(drove, 'Owain'), nest = await Begun.met(weir, 'Nest');
    expect(owain.id).toMatch(/^(own|address\.kin)/);
    expect(nest.id).toBe('');
    expect(owain.text).not.toMatch(strange);
  }, 60000);
});
