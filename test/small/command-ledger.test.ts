import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type Operator } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Campaign } from '../../src/campaign/campaign';
import type { CommandRecord } from '../../src/campaign/command-record';
import { CommandLedger } from '../../src/campaign/command-ledger';
import { RandomStreams } from '../../src/rules/random-streams';

// A command's draws are numbered by the commands and parts done, counted beside the record, where they had been
// counted out of the record at every draw (OR-10373): the same numbers, at every step, after a fight that falls on the
// company in the command, after a command undone, on a copy and on a game restored. The barrow-king's chamber with his
// thane (test/small/second-assault), whose candle brings two fights after its act: three parts in one command.
const howe = `
  Place flutes "the fluted hall" is room at 0, 0 underground.
  Place throne "the high chamber" is room at 1, 0 underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Person thane "the barrow-thane" at throne {
    Role "the king's last thane". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The thane by the seat turns his skull toward you.".
  }
  Goal false.`;
const warned = async () => {
  const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
    party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
  await t.perform('light_item(t__party_1__torch)');
  await t.perform('go(t__high,t__throne)');
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
    value: ModuleWriter.number(0) }]));
  return t;
};
class Occurrence {
  // The formula the ledger replaced: every entry's act grounded again, and those of the same key counted.
  static read(c: Campaign, action: Operator): number {
    const key = RandomStreams.action(c.installations, action);
    return c.history.filter(e => {
      const was = c.operator(e.action);
      return was && RandomStreams.action(c.installations, was) === key;
    }).length;
  }
  // The seed the campaign draws an act with, and the one the formula gives, for every act done and every act offered.
  static held(c: Campaign): number {
    const drawn = c as unknown as { randomSeed(a: Operator, domain: string): string };
    const acts = new Set([...c.offered().map(o => o.id), ...c.history.map(e => e.action)]);
    for (const op of [...acts].flatMap(id => c.operator(id) ?? [])) {
      expect(drawn.randomSeed(op, 'field')).toBe(RandomStreams.key(c.readout.seed, 'field',
        RandomStreams.action(c.installations, op), this.read(c, op)));
    }
    return c.history.length;
  }
}
describe('the ledger of what was done', () => {
  it('numbers every draw as the record read whole did, at each step', async () => {
    const t = await warned(), c = t.campaign, mark = c.mark(), candle = 'light_item(t__party_1__candle)';
    expect(Occurrence.held(c)).toBe(2);
    await t.perform(candle);
    // The act and the two fights after it, each a part.
    expect(Occurrence.held(c)).toBe(5);
    const save = c.save();
    c.undo(mark);
    expect(Occurrence.held(c)).toBe(2);
    expect(Occurrence.held(Campaign.restore(save))).toBe(5);
    const copy = c.copy(), act = copy.offered().find(o => o.id.startsWith('light_item(party,t__party_1__candle'))!.id;
    copy.execute(act);
    expect(Occurrence.held(copy)).toBe(5);
    expect(Occurrence.held(c)).toBe(2);
    copy.undo();
    expect(Occurrence.held(copy)).toBe(2);
  });
  it('puts back what a command that throws had done', async () => {
    const t = await warned(), c = t.campaign;
    const act = c.offered().find(o => o.id.startsWith('light_item(party,t__party_1__candle'))!.id;
    let fights = 0;
    expect(() => c.execute(act, b => { if (fights++) { throw new Error('injected'); } Campaign.autofight(b); }))
      .toThrow('injected');
    expect(fights).toBe(2);
    expect(Occurrence.held(c)).toBe(2);
  });
  // Its receipt known by its command and its part, never by how long the record is: two fights in one command had put
  // every later command's number out by two.
  it('numbers each receipt by its command and its part', async () => {
    const t = await warned(), c = t.campaign, ids = () => c.history.map(e => e.resolution?.id);
    await t.perform('light_item(t__party_1__candle)');
    await t.perform('wait');
    const all = ['command:0:0', 'command:1:0', 'command:2:0', 'command:2:1', 'command:2:2', 'command:3:0'];
    expect(ids()).toEqual(all);
    const restored = Campaign.restore(c.save());
    restored.execute(restored.offered().find(o => o.schema === 'wait')!.id);
    expect(restored.history.map(e => e.resolution?.id)).toEqual([...all, 'command:4:0']);
  });
  it('counts each part as it is done, and the record keeps them together once all are', async () => {
    const t = await warned(), c = t.campaign, record = (c as unknown as { record: CommandRecord }).record;
    const kept: number[] = [], read: number[] = [];
    c.execute(c.offered().find(o => o.id.startsWith('light_item(party,t__party_1__candle'))!.id, battle => {
      kept.push(record.entries.length); read.push(c.history.length); Campaign.autofight(battle);
    });
    // Neither fight finds a part of its command kept; each reads those done before it after the record's own.
    expect(kept).toEqual([2, 2]);
    expect(read).toEqual([3, 4]);
    expect(record.entries).toHaveLength(5);
    expect(c.history).toEqual(record.entries);
  });
  it('counts parts by their act and commands by their acts, and takes them back out', () => {
    const ledger = new CommandLedger();
    ledger.enter('a', true); ledger.enter('b', false); ledger.enter('b', false);
    const copy = ledger.copy();
    ledger.enter('a', true); ledger.enter(undefined, true);
    expect([ledger.length, ledger.next(true), ledger.times('a'), ledger.times('b')]).toEqual([5, { command: 3, index: 0 }, 2, 2]);
    ledger.back(2);
    expect([ledger.length, ledger.next(true), ledger.times('a'), ledger.times('b')]).toEqual([2, { command: 1, index: 0 }, 1, 1]);
    expect([copy.length, copy.next(false), copy.times('a'), copy.times('b')]).toEqual([3, { command: 0, index: 3 }, 1, 2]);
  });
});
