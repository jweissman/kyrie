import { describe, expect, it } from 'bun:test';
import type { HeldLife, HeldTo } from '../../scripts/census/held';
import { HeldNight } from '../../scripts/census/held-night';

// What becomes of what lives undertake, read every night (OR-11282): the reading of lives already walked; the walk is
// the nightly's own job.
class Undertook {
  static one(over: Partial<HeldTo>): HeldTo {
    return { id: 'the_aim', kind: 'aim', of: 'somebody', promised: 'Find the bell.', at: 1, presses: 10, kept: { step: 10 },
      ended: 'over', ...over };
  }
  static readonly lives: HeldLife[] = [{ life: 's0 warrior', moves: 140, undertaken: [this.one({}),
    this.one({ kind: 'favour', presses: 20, kept: { nothing: 20 } }),
    this.one({ id: 'the_tower', presses: 60, kept: { step: 20, nothing: 30, bar: 10 }, ended: 'left', lost: '8 cistern: said without a reason' }),
    this.one({ presses: 4, kept: { step: 4 }, ended: 'left' })] },
  { life: 's0 mage', moves: 90, stopped: 'nothing led', undertaken: [
    this.one({ kind: 'job', presses: 16, kept: { step: 6, wait: 10 }, ended: 'stopped', why: 'the page led nowhere', untrue: '2 mill: Your aim waits | Open the sluice' })] }];
}
describe('what is undertaken, read every night', () => {
  it('counts aims and jobs, and no favour, of those held to for as long as they were to be', () => {
    expect(HeldNight.read(Undertook.lives)).toEqual({ taken: 4, over: 33, lost: 25, empty: 33, untrue: 1, stopped: 1,
      waits: 0, silent: 0 });
  });
  it('counts every page with an aim followed and neither its gold nor a word why, and names each', () => {
    const [warrior, mage] = Undertook.lives as [HeldLife, HeldLife];
    const lives = [{ ...warrior, gold: { gold: 90, said: 8, silent: 1 }, silent: ['the_landing: Up the stair / Look'] }, mage];
    const now = HeldNight.read(lives);
    expect(now.silent).toBe(1);
    expect(HeldNight.short(now, { ...now, silent: 0 })).toEqual(['silent: 1, kept 0']);
    expect(HeldNight.table(lives, now, now)).toContain('- s0 warrior, the_landing: Up the stair / Look');
  });
  it('counts one let go of, all that was left of it a wait, apart: neither come to its end nor short of it', () => {
    const [warrior, mage] = Undertook.lives as [HeldLife, HeldLife];
    const waits = { ...warrior, undertaken: [...warrior.undertaken, Undertook.one({ presses: 3, kept: { step: 3 }, ended: 'waits' })] };
    expect(HeldNight.read([waits, mage])).toMatchObject({ taken: 5, over: 33, waits: 1 });
  });
  it('fails a night on which more is lost or less comes to its end, by more than a tenth, and names each thread lost', () => {
    const now = HeldNight.read(Undertook.lives);
    expect(HeldNight.short(now, now)).toEqual([]);
    expect(HeldNight.short(now, { ...now, over: 50, empty: 20 })).toEqual(['over: 33, kept 50', 'empty: 33, kept 20']);
    // Three in a hundred more may be lost before the night is red; an untrue word, never one.
    expect(HeldNight.short({ ...now, lost: 5, untrue: 1 }, { ...now, lost: 2, untrue: 0 })).toEqual(['untrue: 1, kept 0']);
    expect(HeldNight.short({ ...now, lost: 6 }, { ...now, lost: 2 })).toEqual(['lost: 6, kept 2']);
    const said = HeldNight.table(Undertook.lives, now, now);
    expect(said).toContain('- s0 warrior, "Find the bell." (the_tower): 8 cistern: said without a reason');
    expect(said).toContain('stopped after 16 (step 6, wait 10): the page led nowhere');
  });
});
