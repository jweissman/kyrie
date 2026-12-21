import { describe, expect, it } from 'bun:test';
import { Sennet, steps } from './support/sennet';
import { PlaySession } from '../src/session/play-session';
import { Journey } from '../src/session/journey';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 1 test).

// The Grand Tour (doc/adventures/the-grand-tour (archived: docs-compact-2026-12-28)): the principal approaches to the
// Door of Doors, played by the labels a player sees from the steps in test/fixtures/sennet.
describe('The Grand Tour', () => {

  it('shows a dark green ship on the Moon through the opened Door', async () => {
    const journey = await Sennet.start();
    journey.j.assert('doorOpen', 'sennet_bay');
    journey.j.put('party', 'sennet__nexus');
    expect(journey.j.seen()).toContain('long-legged figure works at an open panel');
    journey.j.put('party', 'sennet__museum');
    expect(journey.j.seen()).toContain('Cabinet Fifteen');
    journey.j.assert('knows', 'party', 'moonship_note');
    await journey.j.play('?Talk to Dr. Cole', 'Ask Dr. Cole about the copper contact from the Numbered House');
    expect(journey.j.holds('knows', 'party', 'cole_moonship')).toBe(true);
  }, 30000);

  it('is kept, mid-Tour, and taken up again in a fresh page to the same Sennet and the same end', async () => {
    const g = await Sennet.start();
    await g.fixture('tour', 'fire', 'fabian_earth', 'whelm');
    const kept = JSON.parse(JSON.stringify(g.j.session.checkpoint())) as ReturnType<PlaySession['checkpoint']>;
    const again = new Sennet(Journey.of(PlaySession.resume(kept)));
    expect(again.carries('water_petal')).toBe(true);
    expect(again.holds('travelsWith', 'fabian', 'party')).toBe(true);
    expect(again.watch).toBe(g.watch);
    const rest = steps('tour', 'cloudgate', 'air', 'made', 'door');
    await g.play(...rest);
    await again.play(...rest);
    expect(again.ending()).toEqual(['sennet__end_made_petal']);
    expect(again.j.session.canonical()).toBe(g.j.session.canonical());
  }, 600000);
});
