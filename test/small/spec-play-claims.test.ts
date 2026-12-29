import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import type { Journey } from '../../src/session/journey';
import { SpecPlay } from '../../src/session/spec-play';

// The spec dialect's later claims played both ways (OR-5760, OR-5761): each holds where the journey shows it and fails
// where it does not, and an opening begins the life its spec names. The journey is a stand-in that keeps what it is
// told to show, so that no world is drawn: what each claim reads, not the adventure, is under test.
class Shown {
  taken: { label: string; page: string; told: string; grave?: string; event?: unknown }[] = [];
  offered = ['Hold the line', 'Hold the door', 'Sail on'];
  clock = 0;
  played: string[] = [];
  async play(...steps: string[]) {
    for (const s of steps) {
      this.played.push(s);
      this.clock += 60;
      this.taken.push({ label: s, page: `the page of ${s}`, told: s === 'Wait' ? 'the lamps hum like a hive' : '',
        ...s === 'Bluff' ? { event: { combat: [{ type: 'check', skill: 'deception', success: false }] } } : {},
        ...s === 'Lend the loaf' ? { grave: 'It is lent and not given.' } : {} });
    }
    return '';
  }
  matches(label: string) { return this.offered.filter(o => o.includes(label)).map(o => ({ label: o })); }
  choices() { return this.offered.map(label => ({ label })); }
  minutes() { return this.clock; }
  measured: Record<string, number> = {};
  set(name: string, value: number) { this.measured[name] = value; }
  measure(name: string): number { return this.measured[name] ?? (() => { throw new Error('no measure here'); })(); }
  check(): boolean { return false; }
  roll() { /* the die is the stand-in's to ignore */ }
  // Its pages are kept, whatever it is told (Journey.pagesAre).
  pagesAre() { return this; }
}
const ground = { campaign: 'none', walks: { out: ['Out'] }, file: 'specs/x.kyr' };
const play = async (body: string, from = '') => {
  const m = ModuleParser.parse(`Module x_specs "x" {
    Opening honest with bard { Play "Declare", out. Roll pass. }
    Spec s "the claim" seed b ${from} { ${body} }
  }`);
  const shown = new Shown();
  await SpecPlay.on({ ...m.specs![0]!, line: 3 }, { ...ground, openings: { honest: m.openings![0]! } },
    shown as unknown as Journey);
  return shown;
};
const fails = async (body: string) => { await expect(play(body)).rejects.toThrow(/specs\/x\.kyr:3: s: /); };

describe('the spec dialect\'s later claims, played both ways', () => {
  it('a life begun from an opening plays its plays, then the spec\'s', async () => {
    expect((await play('Play "Wait". Expect choice "Sail on".', 'from honest')).played).toEqual(['Declare', 'Out', 'Wait']);
  });
  it('counts the choices that match', async () => {
    await play('Expect 2 choices "Hold". Expect 1 choices "Sail". Expect 0 choices "Fly".');
    await fails('Expect 3 choices "Hold".');
  });
  it('sets a figure, a die the world draws, and reads it (OR-12778)', async () => {
    await play('Given measure weather() = 3. Expect measure weather() = 3. Expect measure weather() == 3.');
    await fails('Given measure weather() = 3. Expect measure weather() = 1.');
  });
  it('reads the warning the last grave act asked', async () => {
    await play('Play "Lend the loaf". Expect asked "lent and not given".');
    await fails('Play "Lend the loaf", "Wait". Expect asked "lent and not given".');
    await fails('Play "Lend the loaf". Expect asked "sold".');
  });
  it('reads the words told since the page was marked, and not before', async () => {
    await play('Play "Wait". Mark page. Play "Sit". Expect not told since "hum like a hive". Expect told "hum like a hive".');
    await play('Mark page. Play "Wait". Expect told since "hum like a hive".');
    await fails('Play "Wait". Mark page. Play "Sit". Expect told since "hum like a hive".');
  });
  it('bounds the minutes passed since a mark', async () => {
    await play('Mark minutes. Play "Wait", "Wait", "Wait". Expect measure minutes >= 180 more. Expect measure minutes < 200 more.');
    await fails('Mark minutes. Play "Wait". Expect measure minutes >= 180 more.');
  });
  // Two authors hunted for a seed where a line of the language settles it: the failure is where they are told of it.
  it('says of a claim that fails after a check which step the die decided, and how a spec says it (OR-13550)', async () => {
    const why = (body: string) => play(body).then(() => '', (e: Error) => e.message);
    expect(await why('Play "Bluff". Expect choice "Fly".')).toContain('the die decided "Bluff" (deception: it failed)');
    expect(await why('Play "Bluff". Expect choice "Fly".')).toContain('"Roll pass."');
    expect(await why('Roll fail. Play "Bluff". Expect choice "Fly".')).not.toContain('the die');
    expect(await why('Play "Wait". Expect choice "Fly".')).not.toContain('the die');
  });
});
