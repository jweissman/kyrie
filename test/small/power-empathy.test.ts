import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';

// A mystic's Empathy (the 3.5 SRD's telepath power, OR-2440): while someone talks, the feeling they keep back is read
// (data/rules/minds.kyr's read_feeling, on the people's talk and the care's casting alone), for a power point; it is
// then known, and what they would tell of it opens (a Topic on knows). It is the telepath's, not the seer's; it wants
// a point to pay with; and it is no move in a fight (Ability.world: test/small/power-mind-thrust).
const taproom = [
  'Place p "the taproom" is room at 0, 0.',
  'Person tilda "Tilda" at p { Role "a dealer in skins". Peaceable. }',
  'Entity uneasy: fact "Tilda is uneasy about the ring under the bench.".',
  'Initially Assert feels(tilda, uneasy).',
  'Topic tilda_ring with tilda "Ask Tilda about the ring under the bench" when knows(actor, uneasy) once {',
  '  Says "\'Take it,\' says Tilda.".',
  '}',
  'Company party "You" of 1 at p.', 'Goal false.',
].join('\n');
const as = (way: string) => [{ name: 'Aud', raceId: 'human', classId: 'mystic', traits: [way] }];
const read = 'Have Aud reach for what Tilda feels', ask = 'Ask Tilda about the ring under the bench';
const labels = (t: Tiny) => t.journey.choices().map(c => c.label);
const aud = (t: Tiny) => t.campaign.readout.creatures.find(c => c.id === t.campaign.readout.partyIds[0])!;
describe('Empathy, a telepath\'s power', () => {
  it('reads what someone keeps back while they talk, for a power point, and opens what they would tell', async () => {
    const t = await Tiny.start(taproom, { party: as('telepath'), horizon: ['minds'] });
    expect(labels(t)).not.toContain(read);
    await t.play('Talk to Tilda');
    expect(labels(t)).not.toContain(ask);
    const points = aud(t).state.mana;
    await t.play(read);
    expect(aud(t).state.mana).toBe(points - 1);
    expect(t.world.test({ kind: 'call', name: 'knows', args: ['party', 't__uneasy'] })).toBe(true);
    expect(t.campaign.history.at(-1)!.response).toBe('Aud listens past the words. Tilda is uneasy about the ring under the bench.');
    // Read once: it is known now, and asked after.
    expect(labels(t)).not.toContain(read);
    expect(labels(t)).toContain(ask);
  });
  it('is not a seer\'s, nor had with no point left to pay with', async () => {
    const seer = await Tiny.start(taproom, { party: as('seer'), horizon: ['minds'] });
    await seer.play('Talk to Tilda');
    expect(labels(seer)).not.toContain(read);
    const spent = await Tiny.start(taproom, { party: as('telepath'), horizon: ['minds'] });
    const store = (spent.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([spent.campaign.readout.partyIds[0]!]);
    lease.commit(lease.creatures.map(c => ({ ...c, state: { ...c.state, mana: 0 } }))); lease.release();
    await spent.play('Talk to Tilda');
    expect(labels(spent)).not.toContain(read);
  });
});
