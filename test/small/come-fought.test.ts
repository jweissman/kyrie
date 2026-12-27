import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';

// Set upon as it came in, the company fought in a gallery it had been told nothing of; the fight over, the page told it
// by its first sentence, as a place come back to, and led with "Push the river-warden over", of a warden it had not
// named (a blind second outing, 27 December: OR-12528). The fight's blows are commands after the coming: what is told
// once it is over is a place seen for the first time.
const world = `
  Place yard "the yard" is room.
  Place gallery "the pipe gallery" is room.
  Passage door "the door" is path between yard and gallery.
  Company party "You" of 1 at yard.
  Observe pipes at gallery as fixture when true "Lead pipes run along both walls. A line of bronze runs down the floor.".
  Thing warden "the river-warden" at gallery {
    State standing "A warden of green bronze stands on a plinth.". State fallen "The warden lies face down.".
    Change tip "Push the river-warden over" from standing to fallen. }
  Initially Assert state(warden, standing).
  Person rat "the grey rat" at gallery { Role "a rat". Species rat. Level 1. Peaceable. }
  Rule springs when at(party, gallery) once { Retract peaceable(rat). Assert assails(rat, party). }
  Goal false.`;

it('tells a place come to and fought in at once as one seen for the first time', async () => {
  const t = await Tiny.start(world, { horizon: ['inhabitants', 'probing'],
    party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 12 }] });
  const r = new Runner(t.session);
  let page: Awaited<ReturnType<Runner['ask']>> = r.said();
  const seen: string[] = [];
  for (let i = 0; i < 12 && !('error' in page); i++) {
    seen.push(page.scene.lines.join(' '));
    const row = page.offer.primary.find(o => /pipe gallery|Melee Attack/.test(o.label));
    if (!row) { break; }
    page = await r.ask(JSON.stringify({ act: RunnerOffer.act(row) }));
  }
  expect(seen.length).toBeGreaterThan(1);
  expect(seen.at(-1)).toStartWith('the pipe gallery Lead pipes run along both walls. A line of bronze runs down the floor.');
  expect(seen.at(-1)).toContain('You see the river-warden.');
});
