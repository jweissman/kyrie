import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim that ends on having a thing is led to whoever hands it over (The Bumping at Fendley's friction, 26 December:
// "Ask Mabyn for the wand" `until holding(party, ud_wand)` was led to nobody, with her row that gives it on the page,
// until its author wrote a fact of their own beside the gift).
const world = (ends: string, more = '') => `
  Place yard "the yard" is room outdoors. Place lane "the lane" is room outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Kind wand "a peeled wand" is gear.
  Person mabyn "Mabyn Undler" at yard { Role "a girl at the gate". Ancestry human. Peaceable. Pronouns she. }
  Topic bump with mabyn "Ask Mabyn about her bump" when true once { Says "'It hurt,' says Mabyn.". }
  Topic carry with mabyn "Ask Mabyn for the wand" when true once { Says "She gives it to you.".
    On discuss { Give wand to party. } }
  Objective child when ${ends} toward mabyn "Ask Mabyn for the wand.".
  ${more} Goal false.`;
describe('an aim that ends on having a thing', () => {
  it('is led to whoever hands it over, and to nobody once it is held', async () => {
    const t = await Tiny.start(world('true until holding(party, wand)'), { horizon: ['inhabitants', 'belongings', 'probing'] });
    const led = () => t.glance.acts.filter(a => a.aim === 't__child').map(a => a.label);
    expect(led()).toEqual(['Talk to Mabyn Undler']);
    await t.play('Talk to Mabyn Undler', 'Ask Mabyn for the wand');
    expect(t.campaign.world.test({ kind: 'call', name: 'holding', args: ['party', 'wand'] })).toBe(true);
    await t.play('Take your leave');
    expect(led()).toEqual([]);
  });
  // The salt-pans' aim held while no charcoal was: two sacks on the staithe had taken its gold from the man with the
  // boat, whom it names (the golden warrior's walk, 26 December).
  it('is led by whom it names, where not having the thing is only when it holds', async () => {
    const t = await Tiny.start(world('not holding(party, wand)', 'Item spare "a spare wand" is wand at yard.'),
      { horizon: ['inhabitants', 'belongings', 'probing'] });
    t.follow('child');
    expect(t.glance.continuance).toMatchObject({ kind: 'step', witness: 't__mabyn#talk' });
    expect(t.glance.acts.filter(a => a.subject === 't__spare' && a.continues)).toEqual([]);
  });
});
