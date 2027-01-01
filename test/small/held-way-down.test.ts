import { describe, expect, it } from 'bun:test';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { Tiny } from '../support/tiny';

// The way down opened, somebody still standing across it (OR-12515). Thorn's mage freed the gate-wheel and saw the way
// down stand open, and the gold went back up to the reading-room; and played again, the page said only that the site
// was still to be explored, "Down to the foot of the stair, slip past the gatehouse bear" plain among its rows.
const site = (level: number, more = '') => `
  Place lake "Whitelake" is site.
  Place read "the reading-room" is room within lake underground.
  Place head "the head of the stair" is room within lake underground.
  Place foot "the foot of the stair" is room within lake underground.
  Passage arch "the arch" is passage between read and head.
  Passage stair "the stair" is stair between head and foot.
  Thing gate "the bronze gate" on stair { State down blocking "A gate of bronze stands down across the stair.".
    State up "The gate stands raised in its slots.". Change work "Work the seized gate-wheel free" from down to up. }
  Person bear "the gatehouse bear" at head { Role "a bear". Species wolf. Numbers 1. Level ${level}. Temperament territorial.
    Lair head. Guards stair. State bear_holding blocking "The gatehouse bear stands across the way.".
    Warns "It watches you, and will not wait long.". Comes "It comes at you.". }
  Initially Assert barsFrom(bear, head).
  Company party "You" of 1 at head.
  Relation told(group).
  Objective oath when not told(party) toward lake "Find the Wardens' oath somewhere in {lake}.".
  ${more}
  Goal false.`;
// A room of the site not yet seen: back through the reading-room, or beside the head of the stair.
const store = (by: string) => `Place store "the store" is room within lake underground.
  Passage hatch "the hatch" is passage between ${by} and store.`;
// Come to the head of the stair, and the gate-wheel worked free there: the page then.
const freed = async (kyr: string, ...callings: string[]) => {
  const party = callings.map((classId, i) => ({ name: ['Ilse', 'Wat', 'Osric'][i]!, raceId: 'human', classId }));
  const t = await Tiny.start(kyr.replace('of 1 at head', `of ${callings.length} at read`), { party,
    horizon: ['probing', 'belongings', 'inhabitants', 'canon'], follow: 'oath', unread: true });
  await t.perform('go(t__arch,t__head)');
  expect(t.gold.map(a => a.label)).toContain(kyr.includes('head and store') ? 'To the store' : 'Work the seized gate-wheel free');
  await t.perform(t.journey.choices().find(c => /gate-wheel free/.test(c.label))!.command!);
  return { gold: t.gold.map(a => a.label), rows: t.glance.acts.map(a => a.label), said: t.glance.continuance?.said };
};
const slip = 'To the foot of the stair — slip past the gatehouse bear';

describe('a way on opened, and held still', () => {
  it('is the aim\'s way, in gold, for one who can go by unseen', async () => {
    for (const level of [1, 5]) { expect((await freed(site(level), 'thief')).gold).toEqual([slip]); }
  }, 60000);
  it('goes before a room that the gold would turn back for, where whoever holds it could not end the company', async () => {
    expect((await freed(site(1, store('read')), 'thief', 'warrior', 'warrior')).gold).toEqual([slip]);
  }, 60000);
  it('is said to be held, and by whom, where the rest of the site is gone to first', async () => {
    const said = 'The gatehouse bear stands across the way to the foot of the stair. Not yet seen: the store.';
    for (const [by, to] of [['read', 'To the reading-room'], ['head', 'To the store']] as const) {
      for (const calling of ['thief', 'warrior']) {
        expect(await freed(site(5, store(by)), calling)).toMatchObject({ gold: [to], said });
      }
    }
  }, 60000);
  // The fight is never gold; and never "does not bar the way out", which is not where the aim goes.
  it('is said to be held where nothing but a fight goes by, the fight first where it should be won', async () => {
    const said = 'The gatehouse bear stands in your aim\'s way, and will not let you by.';
    expect(await freed(site(1), 'warrior')).toEqual({ gold: [], said,
      rows: ['Attack the gatehouse bear', 'To the reading-room'] });
    // And beyond the one who goes, the way back is gold, and that is said (OR-13414).
    expect(await freed(site(6), 'warrior')).toEqual({ gold: ['To the reading-room'], rows: ['To the reading-room'],
      said: 'The gatehouse bear warns you off, and is beyond you as you are: go back while you can.' });
  }, 60000);
  // "Feed the great snake a day's food" was answered as done, and the pages after told again that "the great snake will
  // not have you go down", where only a rope was wanting (the blind impatient of 1 January; OR-14230).
  it('is no more refused by one that has been fed', async () => {
    const snake = DeepRooms.section('holder', { id: 'snake', label: '"the great snake"', room: 'head', role: '"a snake"',
      who: 'Species wolf.', count: '1', level: '1', temperament: 'territorial', varied: '', guards: ' Guards stair.',
      they: 'The great snake', s: 's', es: 'es' });
    const t = await Tiny.start(`Place read "the reading-room" is room underground. Place head "the head" is room underground.
      Place foot "the foot" is room underground. Passage arch "the arch" is passage between read and head.
      Passage stair "the stair" is stair between head and foot. Company party "You" of 1 at read.
      Initially Set quantity(party, rations) to 3.
      Initially Assert bandSort(snake, sort_beast). ${snake.join('\n')} Goal false.`, { horizon: ['inhabitants', 'belongings'] });
    await t.perform('go(t__arch,t__head)');
    const said = () => [...t.leaf.situation, ...t.leaf.presence].join(' ');
    expect(said()).toContain('The great snake will not have you go down.');
    await t.play('Feed the great snake');
    await t.perform('go(t__arch,t__read)');
    await t.perform('go(t__arch,t__head)');
    expect(said()).not.toContain('will not have you');
  });
});
