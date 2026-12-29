import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Tiny } from '../support/tiny';

// What the plain things of a pack do for a company that goes below, and by the water (the owner, 29 December: the gear
// "should each have some use in the game"; OR-13536): water puts off the hungry work of a descent, a door locked or
// chained keeps out what wanders while the company sleeps, a whistle draws a creature out of a room come away from,
// and a net, or a hook with a line to it, has a day's food out of a ford. The deep's rules are its own template's.
const sections = KyrTemplates.parse(readFileSync('data/generation/deep/sites.kyrt', 'utf8')).sections;
const kyr = (group: string, values: Record<string, string>) =>
  KyrTemplates.fill(sections.find(s => s.group === group)!.lines, values).join('\n');
const start = (text: string, gear: string[], ...horizon: string[]) => Tiny.start(text, { horizon: ['needs', ...horizon],
  party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior', role: 'composer', gear }] });
const n = (t: Tiny, name: string, ...args: string[]) => t.world.number(ModuleWriter.call(name, ...args));
const offered = (t: Tiny, act: string) => t.campaign.offered().map(o => o.id).find(id => id.startsWith(`${act}(`));

const deep = ({ at = 'yard', more = '' } = {}) => `
  Place yard "the yard" is room outdoors.
  Place hall "the hall" is room underground.
  Place den "the den" is room underground.
  Place upper "the upper level" is site.
  Passage stair "the stair" is stair between yard and hall.
  Passage gate "the den's door" is door between hall and den.
  ${kyr('levels', {})}
  Initially Assert deepLevelOf(hall, upper). Initially Assert deepLevelOf(den, upper). Initially Assert restful(hall).
  ${kyr('hungry', { site: 'pit' })}
  ${more}
  Company party "You" of 1 at ${at}.
  Initially Set quantity(party, rations) to 4.
  Goal false.`;
const rats = 'Person rats "the footpads" at den { Role "footpad". Ancestry human. Calling warrior. Level 1. Numbers 2. Temperament savage. }';

describe('water carried below', () => {
  it('puts the meal of a descent three hours in, and not one', async () => {
    const eats = async (...gear: string[]) => {
      const t = await start(deep(), gear, 'care');
      await t.perform('go(t__stair,t__hall)');
      return n(t, 'nextMeal', 'party') - n(t, 'watch', 'clock');
    };
    expect([await eats(), await eats('waterskin'), await eats('flask', 'waterskin')]).toEqual([6, 18, 18]);
  });
});
describe('a door made fast', () => {
  it('keeps out what wanders, for as long as the company sleeps behind it', async () => {
    // The footpads' one chance in twenty made a certainty, so that a watch is enough to tell.
    const wanders = kyr('wanders', { id: 'rats', level: 'upper', says: '"Something comes."' }).replace('<= 5', '<= 100');
    const woken = async (...gear: string[]) => {
      const t = await start(deep({ at: 'hall', more: `${rats}\n${wanders}` }), gear, 'care', 'inhabitants', 'conflict');
      await t.perform(offered(t, 'rest')!);
      return t.campaign.state.elapsed < 36;
    };
    expect([await woken(), await woken('chain'), await woken('lock')]).toEqual([true, false, false]);
  });
});
describe('a whistle', () => {
  it('draws a savage creature out of a room the company has come away from, and tells of none it has not been in', async () => {
    const drawn = async (been: boolean, ...gear: string[]) => {
      const t = await start(deep({ at: 'hall', more: `${rats}${been ? ' Initially Assert been(party, den).' : ''}` }), gear,
        'inhabitants', 'conflict', 'care');
      return offered(t, 'rouse') !== undefined;
    };
    expect([await drawn(true), await drawn(true, 'signal_whistle'), await drawn(false, 'signal_whistle')])
      .toEqual([false, true, false]);
  });
});
describe('a net, or a hook and a line', () => {
  it('has a day\'s food out of a ford by day, once a day', async () => {
    const ford = `
      Place ford "the ford" is room outdoors. Initially Assert fishable(ford).
      Company party "You" of 1 at ford.
      Goal false.`;
    const at = (...gear: string[]) => start(ford, gear, 'roles');
    for (const gear of [[], ['fish_hook'], ['twine']]) { expect(offered(await at(...gear), 'cast_line')).toBeUndefined(); }
    expect(offered(await at('fishing_net'), 'cast_line')).toBeDefined();
    const t = await at('fish_hook', 'twine'), had = n(t, 'quantity', 'party', 'rations');
    await t.perform(offered(t, 'cast_line')!);
    expect(n(t, 'quantity', 'party', 'rations')).toBe(had + 1);
    expect(offered(t, 'cast_line')).toBeUndefined();
  });
});
