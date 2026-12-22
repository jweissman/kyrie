import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { CommandResult } from '../../src/campaign/command-result';
import { CommandRecord } from '../../src/campaign/command-record';
import { Digest } from '../../src/session/digest';
import type { CampaignEvent } from '../../src/campaign/campaign-types';

// A command's result is final before it is kept, and kept once (OR-10373): every entry is frozen whole as it is
// appended to the campaign's record, so that a phase that writes it afterwards throws (what a placement heard, what
// the company was told and the places it named had each been written onto the kept entry, and the fights' parts each
// kept as the next was drawn). A barrow-king's hall: lighting a torch, going up to him and his thane, whom the company
// is warned of, and lighting a candle as his time is up, which brings both on it: three parts in one command.
const howe = `Place flutes "the fluted hall" is room at 0, 0 underground.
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
const candle = 'light_item(t__party_1__candle)';
const warned = async () => {
  const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
    party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
  await t.perform('light_item(t__party_1__torch)');
  await t.perform('go(t__high,t__throne)');
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
    value: ModuleWriter.number(0) }]));
  return t;
};
// Every part of a value that could still be written, by its path.
const loose = (x: unknown, path: string): string[] => !x || typeof x !== 'object' ? []
  : [...Object.isFrozen(x) ? [] : [path], ...Object.entries(x).flatMap(([k, v]) => loose(v, `${path}.${k}`))];
describe('the record, frozen as it is appended', () => {
  it('keeps an entry for every part of a command, each never written after', async () => {
    const t = await warned();
    await t.perform(candle);
    const kept = t.campaign.history, last = kept.at(-1)!;
    expect(kept).toHaveLength(5);
    expect(kept.flatMap((e, i) => loose(e, String(i)))).toEqual([]);
    expect(last.voiced?.length).toBeGreaterThan(0);
    expect(() => { last.voiced = []; }).toThrow();
    expect(() => { last.perceptions!.push(...last.perceptions!); }).toThrow();
  });
  // The step's digest is the closed result's, never read of the campaign after it: the telling and the aims settled
  // since change nothing a digest is of, so that a transcript replayed comes to the same.
  it('gives its command\'s step the digest its result closed with, which nothing after it moves', async () => {
    const t = await warned(), s = t.journey.session, close = CommandResult.prototype.close, closed: string[] = [];
    CommandResult.prototype.close = function (this: CommandResult, ...told) {
      const event = close.apply(this, told);
      closed.push(this.digest);
      return event;
    };
    try { for (const act of [candle, 'wait']) { await t.perform(act); } } finally { CommandResult.prototype.close = close; }
    const steps = s.transcript.steps.slice(-2).map(x => x.digest);
    expect(closed).toEqual(steps as string[]);
    expect(closed.at(-1)).toBe(Digest.of(t.campaign));
    expect(new Set(closed).size).toBe(2);
  });
  it('takes nothing more once its command is closed', () => {
    const act = { action: 'wait', elapsed: 1, result: 'success', changes: [], combat: [] } as unknown as CampaignEvent;
    const record = new CommandRecord({ actKey: id => id }), result = new CommandResult(record, act);
    const closed = result.close({ places: ['yard'] });
    expect(record.entries).toEqual([{ ...act, places: ['yard'] }]);
    expect(record.entries[0]).toBe(closed);
    expect(() => { result.keep(act); }).toThrow('is closed');
    expect(() => { result.close(); }).toThrow('is closed');
    expect(record.entries).toHaveLength(1);
  });
});
