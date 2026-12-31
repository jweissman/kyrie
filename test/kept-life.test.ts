import { describe, expect, it } from 'bun:test';
import { Digest } from '../src/session/digest';
import { Runner } from '../src/cli/runner';
import type { Journey } from '../src/session/journey';
import { AsMeant } from './support/as-meant';
import { GoldenWalk } from './support/golden-walk';
import { Kept } from './support/kept';

// A life drawn once and begun again for each case (Kept.begun, Kept.asked: OR-13824). The specs whose cases each begin
// the same life stand on this: what is resumed is the life as it was drawn. Each kind they begin is drawn, played on,
// and only then resumed and played alike: the first page the same byte for byte, and after every act what is said and
// the game's digest. So what the first did after it was kept has not reached the second either.
class Life {
  // The first page of a life and what is said after each act of it, with the game's digest.
  static async played(j: Journey, act: (r: Runner, n: number) => Promise<unknown>, acts: number): Promise<string[]> {
    const r = new Runner(j.session), page = () => `${Digest.of(j.campaign)} ${JSON.stringify(r.said('look'))}`;
    const said = [page()];
    for (let n = 0; n < acts; n++) { said.push(`${JSON.stringify(await act(r, n))} ${page()}`); }
    // And what a drawn world held back, taken up where the company has come to.
    await j.session.takeUp();
    said.push(`${page()} ${j.campaign.installed.join(' ')}`);
    return said;
  }
  // By what the page offers first, a row further on at each act so that no page answers the one before it for ever.
  static led(j: Journey): Promise<string[]> {
    return this.played(j, (r, n) => {
      const rows = r.said().offer.primary;
      return r.ask(JSON.stringify({ act: rows[n % rows.length]!.id }));
    }, 16);
  }
  static golden(j: Journey): Promise<string[]> {
    return this.played(j, (r, n) => AsMeant.ask(r, GoldenWalk.lines()[n]!), 25);
  }
}
const company = (name: string, classId: string) => [{ name, raceId: 'human', classId }];
const lives: [string, () => Promise<Journey>, (j: Journey) => Promise<string[]>][] = [
  ['a debtor of a drawn country', () => Kept.begun('kahitude', { origin: 'debt', party: company('Mira', 'warrior') }),
    j => Life.led(j)],
  ['a drover of Iscoed', () => Kept.begun('iscoed', { origin: 'drove', party: company('Wenna', 'warrior') }),
    j => Life.led(j)],
  ['a prisoner of the oubliette', () => Kept.asked(['--world', 's0', '--as', 'human/warrior/Aud', '--opening',
    'oubliette']), j => Life.led(j)],
  ['the golden walk', () => Kept.asked(GoldenWalk.args()), j => Life.golden(j)],
];
describe('a life drawn once and begun again', () => {
  it.each(lives)('is the life drawn afresh, at its first page and after every act: %s', async (_, begin, play) => {
    const hits = Kept.hits, drawn = await begin();
    expect(Kept.hits).toBe(hits);
    const afresh = await play(drawn), again = await begin();
    expect(Kept.hits).toBe(hits + 1);
    const resumed = await play(again);
    for (const [turn, said] of resumed.entries()) { expect({ turn, said }).toEqual({ turn, said: afresh[turn]! }); }
    expect(resumed.length).toBe(afresh.length);
    expect(new Set(afresh.map(x => x.split(' ')[0])).size).toBeGreaterThan(5);
  }, 120_000);
});
