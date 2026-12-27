import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';

// At a speaking door the gold went past its words to "Push and pull at the speaking door", then to "Listen", then to
// the door again: eight presses of a life that follows the gold, the words unpressed (six second outings, 27 December:
// OR-12517). The gold ends at a door that asks a riddle, and its answer is the player's: nothing under it is gold. A
// door with no question is still led to what may be tried at it, and one that has an author's own safe way through to
// that.
const world = (tries: string, more = '') => `
  Place lane "the lane" is room outdoors.
  Place hall "the hall" is site.
  Place cellar "the cellar" is room within hall.
  Passage gap "the way in" is path between lane and cellar.
  Company party "You" of 1 at lane.
  Thing stone "the speaking door" on gap {
    State sealed blocking "A door of grey stone fills the way in. Cut across it: ‘What has keys but opens no lock?’".
    State open "The stone door stands open.". ${tries} }
  Initially Assert state(stone, sealed).
  Objective seek when at(party, lane) toward cellar "Look for the lamp in {cellar}.". ${more}
  Goal false.`;
const asked = `Relation marked(group).${['Piano', 'Lute'].map((w, n) => `
  Action word${n}(actor: group, door: thing) "Press the word “${w}”" {
    Grave "Pressing a word answers the riddle.".
    Requires able(actor) and at(actor, lane) and state(door, sealed). Time 1.
    On success { ${n ? 'Assert marked(actor).' : 'Retract state(door, sealed). Assert state(door, open).'} }
    Result "The word sinks into the stone.". }`).join('')}`;
const under = async (kyr: string) => {
  const t = await Tiny.start(kyr, { horizon: ['inhabitants', 'probing'] });
  t.follow('seek');
  const r = new Runner(t.session), said = r.said(), look = said.offer.primary.find(o => /speaking door/.test(o.label))!;
  const gold = look.aspects.includes('undertaking'), page = await r.ask(JSON.stringify({ act: RunnerOffer.act(look) }));
  if ('error' in page) { throw new Error(page.error); }
  const all = RunnerOffer.flat([...page.offer.primary, ...page.offer.rest ?? []]);
  return { gold, rows: all.map(o => o.label.split(' (')[0]!),
    led: all.filter(o => o.aspects.includes('undertaking') && !/look at/.test(o.label)).map(o => o.label.split(' (')[0]!) };
};

it('ends the gold at a door that asks a riddle, and marks none of what may be tried at it', async () => {
  const door = await under(world('', asked));
  expect(door.gold).toBe(true);
  expect(door.rows).toContain('Press the word “Piano”');
  expect(door.rows.join()).toContain('Push and pull');
  expect(door.led).toEqual([]);
});
it('still leads to what may be tried at a door with no question, and to an author\'s own way past one that asks', async () => {
  expect((await under(world(''))).led).toEqual(['Listen at the way in']);
  const levered = await under(world('Change lever "Lever the door aside" from sealed to open.', asked));
  expect(levered.led).toEqual(['Lever the door aside']);
});
