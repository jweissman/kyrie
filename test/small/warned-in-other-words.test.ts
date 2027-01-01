import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { Glance } from '../../src/presentation/glance';
import { Travel } from '../../src/session/travel';
import type { Leaf } from '../../src/presentation/narrator';

// One line is not told over and over in a short life (OR-11699: on s0 "They stand their ground and watch you" was told
// four times of the beetles in one room, and three times more as why a journey had stopped, over the same words).
describe('a band that warns the company', () => {
  const words = 'stand their ground and watch you';
  it('says it in other words each time it is come back to, and still says how long it will wait', async () => {
    const t = await Tiny.start(`
      Place lane "The lane" is room.
      Place hut "The hut" is room.
      Passage door "the hut's door" is door between lane and hut.
      Company party "You" of 1 at hut.
      Person toll "the beetles" at lane { Role "what holds the lane". Species beetle. Numbers 2. Level 1. Temperament territorial. }
      Goal false.`, { horizon: ['inhabitants'] });
    const r = new Runner(t.session), met: string[] = [];
    for (const to of ['lane', 'hut', 'lane', 'hut', 'lane']) {
      const said = await r.ask(JSON.stringify({ act: `go(t__door,t__${to})` }));
      if (to === 'lane') { met.push('scene' in said ? said.scene.lines.join(' ') : said.error); }
    }
    expect(met.map(m => m.includes(words))).toEqual([true, false, false]);
    // Known by now, they are named by the warning, and not said to be here before it.
    expect(met[1]).toContain('The beetles would still have you gone. Stay, and in');
    expect(met[2]).toContain('The beetles will not give way.');
    for (const m of met.slice(1)) { expect(m).not.toContain('The beetles are here'); }
    for (const m of met) { expect(m).toMatch(/Stay, and in (?:\d+|a few) minutes they will be on you\./); }
  }, 20000);
  // One that stands beside another who warns leaves it to them (OR-12300: the gnolls and their cur had each said it,
  // and the news of whose room it had been was held back behind the second); alone, it warns for itself.
  it('says it once for two that stand together, and the second says it where the first is gone', async () => {
    for (const [where, who] of [['lane', 'The gnolls stand their ground'], ['loft', 'The cur stands its ground']] as const) {
      const t = await Tiny.start(`
      Place lane "The lane" is room.
      Place hut "The hut" is room.
      Place loft "The loft" is room.
      Passage door "the hut's door" is door between lane and hut.
      Company party "You" of 1 at hut.
      Person toll "the gnolls" at ${where} { Role "gnolls". Ancestry gnoll. Calling commoner. Numbers 2. Temperament territorial. }
      Person cur "the cur" at lane { Role "their cur". Species dog. Numbers 1. Level 1. Temperament territorial. }
      Initially Assert beside(cur, toll).
      Goal false.`, { horizon: ['inhabitants'] });
      const said = await new Runner(t.session).ask(JSON.stringify({ act: 'go(t__door,t__lane)' }));
      const told = 'scene' in said ? said.scene.lines.join(' ') : said.error;
      expect(told).toContain(who);
      expect(told.match(/ground and watch(es)? you/g)).toHaveLength(1);
    }
  }, 20000);
  // Why a journey stopped is the warning itself, told under it with their name gone into "They".
  it('is not told twice on the page a journey stops at', () => {
    const by = 'rule:temper_warns';
    const came = (line: string, source?: string) => Glance.came({} as Parameters<typeof Glance.came>[0], { to: 'the north recess',
      arrived: false, stopped: `The beetles ${words}`, by, legs: [{ place: 'the cross-chamber', at: '9:00 a.m.' }] },
    { situation: [], changed: [], exchange: { lines: [{ text: line, kind: 'event', source, halts: source === by }] } } as unknown as Leaf).came;
    expect(came(`They ${words}. They will not wait long.`, by)).toBe('You stopped short of the north recess, warned off.');
    expect(came(`The beetles ${words}. They will not wait long.`)).toBe('You stopped short of the north recess.');
    expect(came('It is evening.', 'rule:evening')).toBe(`You stopped short of the north recess. The beetles ${words}.`);
  });
  it('is not told twice where a journey is really stopped by it', async () => {
    const t = await Tiny.start(`
      Place lane "The lane" is room.
      Place hut "The hut" is room.
      Place mill "The mill" is room.
      Passage door "the hut's door" is door between lane and hut.
      Passage track "the mill track" is path between lane and mill.
      Company party "You" of 1 at mill.
      Person toll "the goblins" at lane { Role "what holds the lane". Species goblin. Numbers 2. Level 1. Temperament territorial. }
      Goal false.`, { horizon: ['inhabitants'], unread: true });
    await t.through(...['t__track,t__lane', 't__door,t__hut'].map(way => `go(${way})`));
    const done = await Travel.go({ campaign: t.campaign, perform: async command => {
      await t.perform(command);
      return t.campaign.history.at(-1)!;
    } }, 't__mill');
    expect(Travel.why(done)).toEqual({ stopped: 'The goblins would still have you gone', by: 'rule:temper_warns' });
    expect(t.leaf.exchange?.lines[0]).toMatchObject({
      text: expect.stringMatching(/^The goblins would still have you gone\. You have \d+ minutes, no more\.$/),
      source: 'rule:temper_warns' });
    expect(Glance.came({} as Parameters<typeof Glance.came>[0], { to: 'the mill', arrived: done.arrived, ...Travel.why(done),
      legs: [{ place: 'the lane', at: '9:00 a.m.' }] }, t.leaf).came)
      .toBe('You stopped short of the mill, warned off.');
  }, 20000);
  // Nor is the place told whole again for a menu of it opened and shut (Trade, then Back: s0's shrine three times).
  it('is not made again by a menu of the place opened and shut, and is by a look asked for', async () => {
    const t = await Tiny.start(`
      Place lane "The lane" is room.
      Observe stones at lane as feature when at(party, lane) "Grey stones stand along the lane.".
      Company party "You" of 1 at lane.
      Person ada "Ada" at lane { Role "a carter". }
      Goal false.`, { horizon: ['inhabitants'] });
    const r = new Runner(t.session), told = async (line: object) => {
      const said = await r.ask(JSON.stringify(line));
      return 'scene' in said ? [said.scene.lines, said.scene.prose].map(l => l.join(' ').includes('Grey stones')) : said.error;
    };
    expect(await told({ look: true })).toEqual([true, true]);
    expect(await told({ act: 'focus:place' })).toEqual([false, false]);
    expect(await told({ look: true })).toEqual([true, true]);
  }, 20000);
});
