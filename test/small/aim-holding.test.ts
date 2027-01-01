import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';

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
  // The shrine's bell carried up from under the stones: its aim held while it was carried, and led to talk to the
  // priest, never to give it her, so that nobody who followed the page ever hung it (OR-12500).
  it('is led to give the thing up, where carrying it is what holds the aim', async () => {
    const t = await Tiny.start(world('carries(party, spare)', `Item spare "a spare wand" is wand at yard.
      Topic back with mabyn "Give Mabyn the spare wand" when holding(actor, wand) once { Says "'That is my wand,' says Mabyn.".
        On discuss { Spend spare from actor. } }`), { horizon: ['inhabitants', 'belongings', 'probing'], unread: true });
    await t.play('^Take$');
    t.follow('child');
    // And back to her, from anywhere else.
    await t.play('To the lane');
    expect(t.gold.map(a => a.label)).toEqual(['To the yard']);
    await t.play('To the yard', 'Talk to Mabyn Undler');
    const { offer } = new Runner(t.session).said() as { offer: { primary: { label: string; aspects?: string[] }[] } };
    expect(offer.primary.filter(o => o.aspects?.includes('undertaking')).map(o => o.label)).toEqual(['Give Mabyn the spare wand']);
    await t.play('Give Mabyn the spare wand');
    expect(t.screen.aims?.some(a => a.id === 't__child') ?? false).toBe(false);
  });
});
