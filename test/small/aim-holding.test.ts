import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim that ends on having a thing is led to whoever hands it over (The Bumping at Fendley's friction, 26 December:
// "Ask Mabyn for the wand" `until holding(party, ud_wand)` was led to nobody, with her row that gives it on the page,
// until its author wrote a fact of their own beside the gift).
const world = (until: string) => `
  Place yard "the yard" is room outdoors. Place lane "the lane" is room outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Kind wand "a peeled wand" is gear.
  Person mabyn "Mabyn Undler" at yard { Role "a girl at the gate". Ancestry human. Peaceable. Pronouns she. }
  Topic bump with mabyn "Ask Mabyn about her bump" when true once { Says "'It hurt,' says Mabyn.". }
  Topic carry with mabyn "Ask Mabyn for the wand" when true once { Says "She gives it to you.".
    On discuss { Give wand to party. } }
  Objective child when true until ${until} toward mabyn "Ask Mabyn for the wand.".
  Goal false.`;
describe('an aim that ends on having a thing', () => {
  it('is led to whoever hands it over, and to nobody once it is held', async () => {
    const t = await Tiny.start(world('holding(party, wand)'), { horizon: ['inhabitants', 'belongings', 'probing'] });
    const led = () => t.glance.acts.filter(a => a.aim === 't__child').map(a => a.label);
    expect(led()).toEqual(['Talk to Mabyn Undler']);
    await t.play('Talk to Mabyn Undler', 'Ask Mabyn for the wand');
    expect(t.campaign.world.test({ kind: 'call', name: 'holding', args: ['party', 'wand'] })).toBe(true);
    await t.play('Take your leave');
    expect(led()).toEqual([]);
  });
});
