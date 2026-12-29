import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';

// A trial that stands in play (the owner, 28 December: "make sure at least a simple example is actually integrated
// into the playable experience"; OR-13325, DR-523). Honoria Bulstrode, the Ox of Abernant, arm-wrestles anyone at the
// cookhouse table of Wapshott's circus, which every first country keeps: where it was a pull of the arm once a day,
// it is a trial met once, by an arm, an eye or a joke, each a row that says how it looks and that it is one try.
// Played over the circus's own three towns (test/fixtures/circus).
const host = 'test/fixtures/circus/circus.campaign.json';
const c = (id: string) => `circus__${id}`;
const ways = ['Heave', 'Watch her shoulders first', 'Make her laugh'];
class Table {
  static async put(): Promise<Journey> {
    const j = await Journey.start(host, 'c1');
    await j.play('=day 1 14:30', '^To Wapshott', '^To the backyard', 'Arm-wrestle Honoria');
    return j;
  }
  static rows(j: Journey): string[] {
    return j.choices().map(x => x.label).filter(l => /Arm-wrestle|Heave|shoulders|laugh|Feint/.test(l));
  }
  static beaten(j: Journey): boolean { return j.holds(c('beatHonoria'), 'party'); }
}
describe("Honoria's trial at the cookhouse table", () => {
  it('is put when she is taken up on it, and is three ways, each with its odds and its one try', async () => {
    const j = await Table.put();
    expect(j.latest).toContain('put it down since the slate-cart');
    expect(Table.rows(j).map(l => l.split(' · ')[0])).toEqual(ways);
    expect(Table.rows(j).every(l => / · one try$/.test(l))).toBe(true);
    expect(j.holds('knows', 'party', c('hon_dare'))).toBe(true);
  }, 30000);
  it('is won by an eye as by an arm: her hand is put down, and she thinks the better of the company', async () => {
    const j = await Table.put(), was = j.measure(c('regard'), c('honoria'));
    j.roll('pass');
    await j.play('Watch her shoulders first');
    expect(j.latest).toContain('you say, and her left goes down flat on the boards');
    expect(Table.beaten(j)).toBe(true);
    expect(j.measure(c('regard'), c('honoria'))).toBe(was + 1);
    expect(Table.rows(j)).toEqual([]);
    expect(j.choices().map(x => x.label)).toContain('Ask Honoria whether she has forgiven you for the arm-wrestling');
  }, 30000);
  it('is met once: lost, no way is left, till one who has learned the Feint has it again', async () => {
    const j = await Table.put();
    j.roll('fail');
    await j.play('Make her laugh');
    j.roll();
    expect(j.latest).toContain('She sees it every night.');
    expect(Table.beaten(j)).toBe(false);
    expect(j.holds('knows', 'party', c('hon_arm'))).toBe(true);
    expect(Table.rows(j)).toEqual([]);
    j.assert(c('feintLearned'), 'party');
    expect(Table.rows(j)).toEqual(['Have it again, with the Feint']);
    await j.play('Have it again, with the Feint');
    expect(j.latest).toContain('as Mumchance taught you');
    expect(Table.beaten(j)).toBe(true);
  }, 30000);
});
