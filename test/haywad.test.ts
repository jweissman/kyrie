import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/haywad/journey.json';

// A Whale on Haywad Moor, played by the labels a player sees. The company arrives on the first morning (watch 0);
// the heart races from watch 216 and the Dowager rises at watch 276.
const campaign = 'data/campaigns/haywad.campaign.json';
const S: typeof steps & Record<string, string[]> = steps;
describe("A Whale on Haywad Moor", () => {
  const start = async (...parts: string[]) => {
    const j = await Journey.start(campaign, "haywad");
    await j.play(...S.arrive);
    for (const p of parts) { await j.play(...S[p]!); }
    return j;
  };
  const ended = (j: Journey) => j.campaign.world.related('reached').map(r => r.args[0]);
  const whole = ['hand', 'sieve', 'ledbetter', 'moult', 'crowbar', 'marit', 'inside', 'shut', 'draw', 'wait'];

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error' || f.level === 'warning')).toEqual([]);
  }, 60000);

  it('keeps the way down shut until Hesper has said where it is', async () => {
    const j = await start();
    await j.play('Into the Blowhole');
    await expect(j.play('^To the Sieve')).rejects.toThrow();
  }, 60000);

  it('rakes the sieve, and a letter given to Hesper is remembered', async () => {
    const j = await start('hand', 'sieve');
    await j.play(...S.letter);
    expect(j.holds('letterGiven', 'party')).toBe(true);
  }, 60000);

  it('has Moult make breaking splices once he knows she is alive', async () => {
    const j = await start('hand', 'moult');
    await j.play('=160');
    expect(j.holds('moultWeak', 'party')).toBe(true);
  }, 60000);

  it('lifts the Dowager clean when the iron is out, the taps shut and the rope made weak', async () => {
    const j = await start(...whole);
    expect(ended(j).some(e => String(e).endsWith('first_light'))).toBe(true);
  }, 120000);

  const has = (j: Journey, id: string) => ended(j).some(e => String(e).endsWith(id));

  it('moors her when nobody interferes', async () => {
    const j = await start('wait');
    expect(has(j, 'moored')).toBe(true);
  }, 60000);

  it('leaves her ten feet up when the hawsers are weak but the taps stay open', async () => {
    const j = await start('hand', 'moult', 'wait');
    expect(has(j, 'low_sky')).toBe(true);
  }, 60000);

  it('ends her, for good, with an axe in the Airs', async () => {
    const j = await start('hand', 'axe', 'inside');
    await j.play('Open the great bladder');
    expect(has(j, 'kept_down')).toBe(true);
  }, 60000);

  it('lets her rise crooked when the iron stays in', async () => {
    const j = await start('hand', 'moult', 'inside');
    j.assert('maritAgrees', 'party');
    await j.play('Shut the eleven brass taps', '=276');
    expect(has(j, 'crooked_rise')).toBe(true);
  }, 60000);

  it('lets Marit reopen taps that were shut against her', async () => {
    const j = await start('hand', 'moult', 'inside');
    await j.play('Shut the eleven brass taps', '=220');
    expect(j.holds('state', 'taps', 'open')).toBe(true);
  }, 60000);

  it('carries a company aboard, to a fall or a view', async () => {
    const lame = await start('hand', 'moult', 'ride', 'inside');
    lame.assert('maritAgrees', 'party');
    await lame.play('Shut the eleven brass taps', '>haywad__back', '=276');
    expect(has(lame, 'long_fall')).toBe(true);
    const rose = await start(...whole.slice(0, -1), 'ride');
    await rose.play('=276');
    expect(has(rose, 'aboard')).toBe(true);
  }, 120000);
});
