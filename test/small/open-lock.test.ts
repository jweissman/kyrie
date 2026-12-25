import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { BrickWorld } from '../../src/cli/brick-world';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { StagedSituations } from '../../src/campaign/staged-situations';

// The lock on the pound (DR-420; data/situations/open-lock): the second situation of the missing bell's kind, written
// wholly in the scene language and played on the kernel, in the world a brick is played in by itself. A lock is gone
// from a gate. Whoever keeps it says a boy had it, and has the boy's boots; the boy says it was never on; the lock,
// found, has the keeper's own key in it. Given back without a word, sold, or shown for what it is, each is met again a
// night later.
const script = StagedSituations.script('open-lock');
class Pound {
  static async start(edit?: (scene: string) => string): Promise<Tiny> {
    const source = NodeBundleSource.shared, at = source.resolve(script);
    const base = edit && new OverlayBundleSource(source, { [script]: edit(await source.read(at)) });
    return Tiny.start(BrickWorld.of('Stage pound "it" of open-lock at hut { keeper bound to nell. near bound to abel. }'),
      { horizon: [], seed: 'brick', ...base ? { base } : {} });
  }
  static readonly found = ['Ask the boy about the lock', 'Feel along the bottom of the trough', "the pound's lock"];
  static readonly night = ['To the road', 'Wait until dark', 'Wait until first light', 'To the hut'];
  // What the inns of the next towns will hear of it, a day after.
  static abroad(t: Tiny): string[] { return t.world.related('noised').map(r => r.args[0]!); }
  static blamed(t: Tiny): boolean { return t.world.test(ModuleWriter.call('believes', 't__nell', 'tpound__picked')); }
  static async said(t: Tiny, ...steps: string[]): Promise<string> {
    const from = t.journey.taken.length;
    await t.play(...steps);
    return t.journey.taken.slice(from).map(x => x.told ?? '').join(' ');
  }
}
const barefoot = /sits on the wall in his bare feet/;
describe('the lock on the pound', () => {
  it('is told of two ways, and looked for only where the second says', async () => {
    const t = await Pound.start();
    expect(t.journey.seen()).toMatch(barefoot);
    expect(t.journey.offers('Feel along the bottom')).toBe(false);
    expect(await Pound.said(t, 'Ask Nell Rook whose boots')).toMatch(/'He had the lock off my gate\./);
    expect(await Pound.said(t, 'Ask the boy about the lock')).toMatch(/'It was never on,' says the boy\./);
    // The one put to the other: she has heard it, and holds to her own.
    expect(await Pound.said(t, 'Ask Nell Rook where the lock was')).toMatch(/I have locked that gate for thirty years/);
    expect(Pound.blamed(t)).toBe(true);
    expect(await Pound.said(t, 'Feel along the bottom')).toMatch(/with Nell Rook's key in it on a red string/);
    const told = t.screen.knowledge.find(k => k.text.includes('says a boy had the lock'));
    expect(told?.kind).toBe('mistaken');
  });
  it('shown for what it is, gives the boy his boots, and the gate to mind the day after', async () => {
    const t = await Pound.start();
    await t.play(...Pound.found);
    expect(await Pound.said(t, 'Tell Nell Rook whose key')).toMatch(/unties the boots and stands them on the wall/);
    expect(Pound.blamed(t)).toBe(false);
    expect(Pound.abroad(t)).toEqual(['tpound__boots_kept']);
    expect(await Pound.said(t, 'Hand Nell Rook the lock', ...Pound.night)).toMatch(/'I have the gate now, for a coin a week,'/);
  });
  it('given back without a word, or sold, costs the boy his boots', async () => {
    const back = await Pound.start();
    await back.play(...Pound.found, 'Give Nell Rook the lock');
    expect(await Pound.said(back, ...Pound.night)).toMatch(/'His boots fetched four coins,' says Nell Rook/);
    expect([back.journey.offers('Talk to the boy'), barefoot.test(back.journey.seen())]).toEqual([false, false]);
    expect(Pound.abroad(back)).toEqual(['tpound__boots_lost']);
    const sold = await Pound.start();
    await sold.play(...Pound.found, 'To the road', 'Sell Abel Moss the lock');
    expect(await Pound.said(sold, 'Wait until dark', 'Wait until first light', 'To the hut'))
      .toMatch(/'Abel Moss sold me my own lock this morning,' says Nell Rook\. 'The boots paid for it\.'/);
    // Owned to before the night is out, the boy has them back.
    const owned = await Pound.start();
    await owned.play(...Pound.found, 'To the road', 'Sell Abel Moss the lock', 'To the hut');
    const told = await Pound.said(owned, 'Tell Nell Rook it was you');
    expect(['Then it was never him', 'unties the boots'].filter(w => !told.includes(w))).toEqual([]);
  });
  it('without what the lock shows, stays as it was told', async () => {
    const t = await Pound.start(s => s.replace('on its red string.; refutes picked', 'on its red string.'));
    await t.play('Ask Nell Rook whose boots', ...Pound.found);
    expect(t.screen.knowledge.find(k => k.text.includes('says a boy had the lock'))?.kind).toBe('reported');
  });
});
