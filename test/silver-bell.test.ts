import { describe, expect, it } from 'bun:test';
import { KyrTemplates } from '../src/world/kyr-template';
import { StandingTown as S } from './support/standing-town';
import { TinyCrypt } from './support/tiny-crypt';
import type { Tiny } from './support/tiny';

// The founder's silver bell, cracked, and the empty frame in the church it lay under (OR-13545): a blind player read in
// the Book that the church had no bell, carried this one up unsold to give, and found no row to give it by
// (careful-reader-v3-17, P126). The village's own bells (village.kyrt) beside the shrine's (bond.kyrt), in the fragment
// of the first town.
class Silver {
  static readonly give = /^Give Samwise the silver bell for the empty frame/;
  static start(edit: (kyr: string) => string = x => x): Promise<Tiny> {
    const [bells] = TinyCrypt.sections('silver').filter(x => x.option === 'bells');
    const kyr = KyrTemplates.fill(bells!.lines, { t: 'oak' }).join('\n');
    return S.start(S.nature('teacher'), lines => `${lines}
      Place oak_crypt_vault "the vault" is room within oak underground.
      ${edit(kyr)}
      Rule carried_up when at(party, oak_shrine) once { Give oak_crypt_a to party. }`);
  }
  static offered(t: Tiny): boolean { return S.labels(t).some(l => this.give.test(l)); }
  static async said(t: Tiny, ...steps: string[]): Promise<string> {
    const from = t.journey.taken.length;
    await t.play(...steps);
    return t.journey.taken.slice(from).map(x => x.told ?? '').join(' ');
  }
  static seen(t: Tiny): string { return t.screen.observed.map(x => x.text).join(' '); }
  static readonly given = ['To the green', 'To the shrine of Lugh', this.give.source];
  static readonly night = ['?^Take your leave', 'To the green', 'Wait until dark', 'Wait until first light'];
  static readonly found = ['>t__oak_ud', 'Search here', 'Take', '>t__oak_green', 'To the shrine of Lugh', '?^Talk to Samwise'];
}
const morning = /The church goes 'tock'\. 'My mother's bell rang,' says Finnan from her door/;

describe('the silver bell and the empty frame', () => {
  it('is given to whoever keeps the church in one row, for no coin, and hangs there cracked', async () => {
    const t = await Silver.start(), coin = S.coin(t, 'party');
    await t.play(...Silver.given.slice(0, 2));
    expect(Silver.offered(t)).toBe(true);
    expect(await Silver.said(t, Silver.give.source)).toMatch(/'Tock,' says the bell\. 'That will do,' says Samwise/);
    expect([S.coin(t, 'party'), S.holds(t, 'carries', 'party', 't__oak_crypt_a'), S.standing(t)]).toEqual([coin, false, 2]);
    expect(Silver.offered(t)).toBe(false);
    expect(Silver.seen(t)).toMatch(/silver bell hangs in the frame by the door, crack and all/);
    expect(Silver.seen(t)).not.toMatch(/with no bell/);
  });
  it('is heard from the green the morning after, once, and on no day before', async () => {
    const t = await Silver.start();
    expect(await Silver.said(t, ...Silver.given, 'To the green')).not.toMatch(morning);
    expect(await Silver.said(t, ...Silver.night.slice(2))).toMatch(morning);
    expect(await Silver.said(t, 'Wait until dark', 'Wait until first light')).not.toMatch(morning);
  });
  it('makes way for the church\'s own when that comes home, and holds the door', async () => {
    const t = await Silver.start();
    await t.play(...Silver.given, 'To the green', ...Silver.found, '^Give Samwise the bell from under');
    await t.play('?^Take your leave');
    expect(Silver.seen(t)).toMatch(/The old bell hangs in its frame/);
    expect(Silver.seen(t)).toMatch(/silver bell holds the church door open/);
    expect(Silver.seen(t)).not.toMatch(/crack and all/);
    expect(await Silver.said(t, ...Silver.night.slice(1))).not.toMatch(morning);
  });
  it('is not asked for where the frame is full', async () => {
    const t = await Silver.start();
    await t.play('To the green', ...Silver.found, '^Give Samwise the bell from under');
    expect([Silver.offered(t), S.holds(t, 'carries', 'party', 't__oak_crypt_a')]).toEqual([false, true]);
  });
});
