import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { RunnerFind } from './support/runner-find';

// A job whose fight is beyond a company alone, by its own reckoning (OR-64, the owner, 17 November: "way too easy
// for a starting mage to die … the initial quest-giver could hint 'you need to get some friends'"): the one who
// gives it says so, and who at the inn would go along. In a1 the quarry's spider is grave for a lone first-level
// mage and hard for a lone warrior; Eamon warns the mage, and not the warrior.
class Quarry {
  static session?: Awaited<ReturnType<typeof PlayTool.start>>['journey']['session'];
  static async asked(calling: string): Promise<string> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'a1', '--origin', 'wanderer',
      '--as', `human/${calling}/Wenna`]));
    const r = new Runner(journey.session);
    Quarry.session = journey.session;
    let s = r.said() as Said;
    // The notice on the well-post read on the way in: the quarry's job is asked after only by one who has heard of it
    // (OR-370).
    for (const label of [/^To the landing at/, /^Read the notice on the well-post$/, /^Into the Lucky Phoenix/,
      /^Ask Eamon about the old quarry$/]) {
      s = await RunnerFind.act(r, s, label);
    }
    return s.scene.lines.join(' ');
  }
  // Following the quarry's aim, what the place leads with for it: the reasons of its four.
  static async led(calling: string): Promise<string[]> {
    await Quarry.asked(calling);
    const s = Quarry.session!, aim = ScreenModel.build(s.campaign).aims?.find(a => /quarry/i.test(a.text));
    if (aim?.follow) { await s.perform(aim.follow); }
    return (Narrator.leaf(s.campaign, ScreenModel.build(s.campaign)).glance?.acts ?? []).map(a => `${a.why}:${a.choice}`);
  }
}
describe('a job beyond a company alone', () => {
  it('is said so by whoever gives it, to a lone mage and to a lone warrior whom it could fell', async () => {
    const mage = await Quarry.asked('mage'), warrior = await Quarry.asked('warrior');
    for (const told of [mage, warrior]) { expect(told).toContain('You take the key to the quarry gate.'); }
    // Whoever would go along at what she can pay (OR-7518: on a hero's five coin, the taproom's Cyril asks forty-five
    // and up, and the one named is another who is looking for work).
    expect(mage).toMatch(/‘Not on your own,’ says Eamon\. ‘[^’]+ is looking for work\.’/);
    // And to a lone warrior too, since the reckoning's fights fell her (OR-412: what could end the one who plays is
    // beyond one alone; it had been said only of what she would likely lose).
    expect(warrior).toContain('Not on your own');
  }, 180000);
  it('is led with by the help, while the aim followed leads into that fight, for one alone', async () => {
    const mage = await Quarry.led('mage'), warrior = await Quarry.led('warrior');
    expect(mage.some(x => x.startsWith('help:'))).toBe(true);
    expect(warrior.some(x => x.startsWith('help:'))).toBe(true);
  }, 180000);
});
