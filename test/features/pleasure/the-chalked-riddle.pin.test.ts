import { describe, expect, it } from 'bun:test';
import { Waterside } from '../../support/waterside';
import { RegionWaterside } from '../../../src/world/region-waterside';
import { ScreenModel } from '../../../src/ui/screen-model';

// Fun Friday (the owner, 14 December; doc/design/fun-fridays.md (archived: docs-prune-2026-12-28)): solving a puzzle
// (#43), writing notes (#223),
// thinking about an interesting question (#247). At every waterside (data/generation/town/pleasures.kyrt's ws_ groups)
// a riddle is chalked on a boat-shed door, one of Orsino's drawn by the settlement's seed. Read, it is an engagement,
// as the old woman's riddle on the green is: its three answers together and a way to leave it, nothing else of the
// place. Every answer is chalked alike and nobody says which was right; a day later the reply is chalked under it, by a
// girl at the nets with chalk on her fingers. The riddle the fragment asks is a1's Lowmouth's.
const riddle = (t: Awaited<ReturnType<typeof Waterside.start>>) =>
  Waterside.rows(t).filter(l => /^(Chalk “|Leave the riddle)/.test(l));
describe('Pleasure › The chalked riddle', () => {
  it('is read as an engagement, answered in chalk, and answered back a day later', async () => {
    const t = await Waterside.start();
    await t.play('Read the riddle on the shed door');
    expect(Waterside.said(t)).toContain('I speak without a mouth');
    expect(ScreenModel.build(t.campaign).engaged?.id).toMatch(/_ws_chalk$/);
    // The three answers and the way to leave it, and no other act of the place.
    expect(riddle(t).sort()).toEqual(['Chalk “echo” under it', 'Chalk “hurricane” under it',
      'Chalk “reflection” under it', 'Leave the riddle for another day']);
    expect(Waterside.rows(t)).not.toContain('Draw the waterside from the end of the jetty');
    await t.play('Chalk “echo” under it');
    expect(Waterside.said(t)).toContain("You chalk 'echo' under the riddle");
    expect(ScreenModel.build(t.campaign).engaged).toBeUndefined();
    expect(Waterside.rows(t)).not.toContain('Read the riddle on the shed door');
    await t.play('=+150', 'Wait a while');
    expect(Waterside.said(t, 3)).toContain('a chalked tick, and a small fish with a smile');
  });
  it('crosses out a wrong answer the next day, with the right one under it', async () => {
    const t = await Waterside.start();
    await t.play('Read the riddle on the shed door', 'Chalk “reflection” under it');
    expect(Waterside.said(t)).toContain("You chalk 'reflection' under the riddle");
    await t.play('=+150', 'Wait a while');
    expect(Waterside.said(t, 3)).toContain("Under it is chalked 'echo', with a face poking its tongue out");
  });
  it('waits for another day when left, or walked away from', async () => {
    const t = await Waterside.start();
    await t.play('Read the riddle on the shed door', 'Leave the riddle for another day');
    expect(ScreenModel.build(t.campaign).engaged).toBeUndefined();
    await t.play('Read the riddle on the shed door', '>wd_green');
    expect(ScreenModel.build(t.campaign).engaged).toBeUndefined();
    await t.play('>wd_waterside');
    expect(Waterside.rows(t)).toContain('Read the riddle on the shed door');
  });
  it('is drawn for each waterside by its seed, two wrong words of its kind beside the answer', () => {
    const asked = (name: string) => RegionWaterside.chalked({ name } as never, { id: 's1' } as never);
    for (const name of ['Marshfen', 'Iscoed', 'Brynach']) {
      const c = asked(name);
      expect(c.words).toHaveLength(3);
      expect(new Set(c.words).size).toBe(3);
      expect(c.words).toContain(c.answer);
      expect(asked(name)).toEqual(c);
    }
  });
});
