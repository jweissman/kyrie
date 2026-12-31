import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// What an aim is for, found and lying at the company's feet, comes before whatever holds the next room (OR-14092). On
// s4 a cleric sent to the adit for a lost man's tally-stick searched, and found it; and from then the page said for
// seventeen presses that her aim waited on the rats of the crossing beyond, "Collect Gilbert Thorne's tally-stick" plain
// among its rows, or on none of them.
const adit = `
  Place works "the old workings" is site.
  Place adit "the adit" is room within works underground.
  Place crossing "the crossing" is room within works underground.
  Place gallery "the gallery" is room within works underground.
  Passage gap "the gap" is passage between adit and crossing.
  Passage far "the far way" is passage between crossing and gallery.
  Person rats "the rats" at crossing { Role "rats". Species wolf. Numbers 4. Level 5. Temperament territorial.
    Lair crossing. Warns "The rats watch you.". Comes "The rats come at you.". }
  Kind stick_kind "Gilbert Thorne's tally-stick" is gear worth 0 weighing 1 described "A notched hazel stick.".
  Item stick "Gilbert Thorne's tally-stick" is stick_kind at adit.
  Company party "You" of 1 at adit.
  Initially Assert been(party, crossing). Initially Assert been(party, adit).
  Relation found(group).
  Rule held when carries(party, stick) and not found(party) { Assert found(party). }
  Objective search when not found(party) toward adit "Search the adit for Gilbert Thorne's tally-stick.".
  Goal false.`;
const start = (kyr: string) => Tiny.start(kyr, { party: [{ name: 'Ralf', raceId: 'human', classId: 'cleric' }],
  horizon: ['probing', 'belongings', 'inhabitants', 'canon'], seed: 'adit' });
describe('what an aim is for, at hand', () => {
  it('leads, and nothing is said to be waited for', async () => {
    const t = (await start(adit)).follow('search');
    expect({ gold: t.gold.map(a => a.label), said: t.glance.continuance?.said })
      .toEqual({ gold: ["Look at Gilbert Thorne's tally-stick"], said: undefined });
  }, 30000);
  // Without it the same page waits on the rats, so that they are what is passed over above.
  it('is all that comes before them', async () => {
    const t = (await start(adit.replace('stick_kind at adit', 'stick_kind at gallery'))).follow('search');
    expect(t.glance.continuance?.said).toContain('the rats are there');
  }, 30000);
});
