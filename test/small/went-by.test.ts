import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The night by a sick child's bed told twenty lines of what went by on the green: a pedlar's cart twice, the dead
// twice, barefoot walkers four times, and in the midst of them that the child was well (OR-12522). An act of many hours
// tells how it ended first, and then what went by in it, each happening once, in the order they came: a line of the
// place that only says over that somebody has come is there for whoever looks, and is told with it only where it will
// show no more; what else a happening changed is told beside it.
const green = `
  Place green "the green" is room outdoors.
  Company party "You" of 1 at green.
  Relation well(group). Relation burned(group). Relation posted(place).
  Entity levy: fact "The lord has called his levy.".
  Entity walk: fact "The walkers keep the old road.".
  Observe walkers_stand at green as sign when at(walkers, green) "Barefoot folk sit about the well." teaches walk.
  Observe walkers_heard at green as sound when at(walkers, green) "Somebody by the well is singing.".
  Observe paper at green as sign when at(crier, green) and not knows(party, levy) "The crier's paper names the keep." teaches levy.
  Observe rick_seen at green as sign when burned(party) "A black ring lies in the field.".
  Observe mended at green when well(party) "The shutters stand open.".
  Person walkers "the walkers" nowhere { Role "a band of walkers". Numbers 4. Peaceable. Arrives at green when watch(clock) >= 30. Arrives "A string of barefoot people comes up the road.". }
  Person crier "the crier" nowhere { Role "a crier". Peaceable. Arrives at green when watch(clock) >= 20. Arrives "A man in green comes up the street and unrolls a paper.". }
  Rule rick heard at green when watch(clock) >= 10 once says "A rick burns in the night." { Assert burned(party). }
  Observe dead_stand at green as sign when at(dead, green) "Dead folk stand about, swaying.".
  Person dead "the dead" nowhere { Role "the dead". Numbers 3. Peaceable. }
  Rule walk_dead heard at green when watch(clock) >= 40 once says "Down the lane come dead folk." { Assert at(dead, green). }
  Action sit_up(actor: group) "Sit up with the child" { Requires at(actor, green) and not well(actor). Time 480 minutes.
    On success { Assert well(actor). } Result "You sit by the bed until the fever breaks.". }
  Action ring(actor: group) "Ring the bell" { Requires at(actor, green) and not posted(green). Time 10 minutes.
    On success { Assert posted(green). } Result "You ring the bell.". }
  Observe rung at green when posted(green) "The bell is still swinging.".
  Goal false.`;
const start = () => Tiny.start(green, { horizon: ['inhabitants'] });
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text);

it('a night of many hours tells how it ended, then each thing that went by in it once, in the order it came', async () => {
  const t = await start();
  await t.perform('t__sit_up(party)');
  expect(told(t)).toEqual(['You sit by the bed until the fever breaks.', 'The shutters stand open.',
    'A rick burns in the night.', 'A black ring lies in the field.',
    'A man in green comes up the street and unrolls a paper.',
    'The crier’s paper names the keep.', 'A string of barefoot people comes up the road.',
    'Down the lane come dead folk.']);
  // What the walkers' coming taught is noted all the same, and they are there for whoever looks.
  expect(t.leaf.exchange?.notes).toContain('Noted: The walkers keep the old road');
  expect(t.screen.observed.map(o => o.text)).toContain('Barefoot folk sit about the well.');
});
it('a short act tells what it did as it did, by its words and by how the thing is now', async () => {
  const t = await start();
  await t.perform('t__ring(party)');
  expect(told(t)).toEqual(['You ring the bell.', 'The bell is still swinging.']);
});
