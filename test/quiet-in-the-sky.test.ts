import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 2 tests).

// The Quiet in the Sky (doc/adventures/the-quiet-in-the-sky (archived: docs-compact-2026-12-28)), played by the labels
// a player sees from the steps in test/fixtures/quiet-in-the-sky. The company comes up the valley road into Larum at
// eight on the first morning (watch 0). The story is counted from the first time the company stands in Ysgard; at the
// first Hour after that (six in the evening) Torold names the Testing for the fourth morning: day 5 when the company
// goes up on day 1.
const home = 'data/campaigns/the-quiet-in-the-sky.campaign.json';
const k = (id: string) => `larum__${id}`;
class Larum {
  private constructor(readonly j: Journey) {}
  static async start(campaign = home, seed = 'q1') { return new Larum(await Journey.start(campaign, seed)); }
  async fixture(name: string, ...only: string[]) {
    const file = await Bun.file(`test/fixtures/quiet-in-the-sky/${name}.json`).json() as Record<string, string[]>;
    for (const [phase, steps] of Object.entries(file)) {
      if (only.length && !only.includes(phase)) { continue; }
      await this.j.play(...steps);
    }
  }
  async play(...steps: string[]) { return this.j.play(...steps); }
  holds(name: string, ...args: string[]) {
    return this.j.campaign.world.test({ kind: 'call', name: k(name), args: args.map(a => a === 'party' ? a : k(a)) });
  }
  knows(fact: string) { return this.j.campaign.world.test({ kind: 'call', name: 'knows', args: ['party', k(fact)] }); }
  at(who: string) { return this.j.campaign.world.one('at', who === 'party' ? who : k(who)); }
  measure(name: string, ...args: string[]) { return this.j.measure(k(name), ...args.map(a => a === 'party' ? a : k(a))); }
  ending() { return this.j.campaign.world.related('reached').map(r => r.args[0]!); }
  get page() { return this.j.page; }
}

describe('The Quiet in the Sky', () => {

  it('the Long Quiet another way: a bard gives Wystan a peace to sing, and the Runners will not clear the Field', async () => {
    const g = await Larum.start('data/adventures/quiet-in-the-sky/specs/bard.campaign.json');
    await g.fixture('strike');
    expect(g.holds('songMade', 'wystan')).toBe(true);
    expect(g.holds('runnersStrike', 'cuddy')).toBe(true);
    expect(g.holds('testingBlocked', 'field_country')).toBe(true);
    expect(g.ending()).toEqual([k('ending_quiet')]);
    expect(g.page).toMatch(/it said: grass|horn the Truce/);
  }, 900000);

  it('Edith given up: Torold goes down into the Scrapes, she comes in out of the snow and is sent west; the Runners get their bench', async () => {
    const g = await Larum.start();
    await g.fixture('betrayal');
    expect(g.holds('edithGivenUp', 'edith')).toBe(true);
    expect(g.holds('edithDead', 'edith')).toBe(true);
    expect(g.page).toMatch(/'Afternoon,' says Edith Marl|‘Afternoon,’ says Edith Marl/);
    expect(g.holds('runnersSeated', 'cuddy')).toBe(true);
    expect(g.holds('testingOff', 'field_country')).toBe(true);
    expect(g.ending()).toEqual([k('ending_quiet')]);
    expect(g.page).toMatch(/Torold Hame brings her a cup of mead/);
  }, 900000);

});
