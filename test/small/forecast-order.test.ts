import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AutoPlayer } from '../../src/autoplay/player';
import { QuantityCaution } from '../../scripts/quantity/caution';
import { DangerSense } from '../../src/presentation/danger-sense';
import { ForecastScopes } from '../../src/presentation/forecast-scope';
import type { Memo } from '../../src/presentation/forecast-cause';
import { PlayerView } from '../../src/presentation/player-view';
import type { Trial } from '../../src/presentation/rehearsed';
import { ChoiceFight } from '../../src/ui/choice-fight';
import { Wounded } from '../support/wounded';

// A forecast moves nothing in the game it forecasts (OR-9403): what is reckoned of a band, and what a player away from
// the page does by it, are the same whichever of its questions was asked first. A reckoning asked before each of a
// careful company's attacks had sent its second trip to other bands. The fights a reckoning plays are given here by
// their number, near a line where the questions could part.
type Fought = Record<'fought', (ours: unknown, foes: unknown, at: { seed: string }) => Trial>;
const sense = DangerSense as unknown as Fought, fought = sense.fought;
const trial = (won: boolean, lead = false): Trial =>
  ({ won, lead, fell: lead ? ['party'] : [], hurt: 0, harmed: false, blows: 1, blunted: 0, hurtBy: [] }) as never;
const given = (by: (n: number, joined: boolean) => Trial) => {
  sense.fought = (_ours, _foes, { seed }) => by(Number(seed.split(':').at(-1)), seed.includes('joined'));
};
const met = async () => {
  const t = await Tiny.start(`
    Place hall "the hall" is room underground.
    Person rats "the rats" at hall { Role "rats". Species rat. Numbers 3. Level 1. Temperament savage. Lair hall. }
    Company party "You" of 1 at hall.
    Goal false.`, { horizon: ['inhabitants', 'canon'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
  const band = 't__rats', c = t.campaign;
  const attack = t.journey.choices().map(x => x.command).find(id => id.startsWith('attack('))!;
  return { c, band, joined: () => c.encounterBattle(PlayerView.resolve(c, attack), true) };
};
// Each question's answer asked alone, then with another asked before it.
const either = <T>(ask: () => T, before: () => unknown): [T, T] => {
  DangerSense.forget();
  const alone = ask();
  DangerSense.forget();
  before();
  return [alone, ask()];
};
describe('a forecast asked for beside the game', () => {
  beforeEach(() => { DangerSense.forget(); });
  afterEach(() => { sense.fought = fought; DangerSense.forget(); });
  it('leaves whether a band is beyond the company as it was', async () => {
    const { c, band } = await met();
    // Six lost, and every one after won: past the line by the first few, not by the whole.
    given(n => trial(n >= 6));
    const [alone, after] = either(() => DangerSense.beyond(c, band), () => DangerSense.reckon(c, band));
    expect(DangerSense.grave.has(DangerSense.reckon(c, band)!.danger)).toBe(false);
    expect([alone, after]).toEqual([true, true]);
  });
  it('holds a band that falls on the company to one bar, made ahead or joined', async () => {
    const { c, band, joined } = await met(), battle = joined();
    expect(battle.opening).toBe('seen');
    // The one who plays falls in one fight in fourteen: past an assault's bar, under a fight's.
    given(n => trial(true, n % 14 === 13));
    const said = () => DangerSense.of(battle).mortal, ahead = () => DangerSense.assault(c, band)?.mortal;
    expect(either(said, ahead)).toEqual([true, true]);
    expect(either(ahead, said)).toEqual([true, true]);
    battle.close();
  });
  // The pipe-gallery's dead were "easily won … no match for you" on the way in, and the page it opened said "though not
  // unhurt" and that it would be long (impatient-presser-v3-12, P103; OR-13502): the page read what the company would
  // come to by striking first, and the row left out that it was long.
  it('says of a band that falls on the company what the way in to it said, though striking first was reckoned too', async () => {
    const { c, band, joined } = await met();
    given((_, inIt) => ({ ...trial(true), hurt: inIt ? 0 : 0.5, blunted: 1 }));
    const row = ChoiceFight.of({ id: 'go' } as never, { arrival: band }, DangerSense.reckon.bind(DangerSense, c));
    expect([DangerSense.reckon(c, band)?.danger, row?.danger]).toEqual(['fair', 'slight']);
    expect(row?.text).toBe('By the sound of it, what is in there is no match for you. '
      + 'It would be long: your weapons would barely bite.');
    const battle = joined(), page = DangerSense.of(battle);
    expect([page.danger, page.text]).toEqual(['slight', 'They are no match for you. It will be long: your weapons barely bite them.']);
    expect(DangerSense.known(battle)).toEqual({ reckoning: page, fresh: true });
    battle.close();
  });
  it('leaves what a player away from the page does in the fight as it was', async () => {
    const { c, band, joined } = await met(), battle = joined();
    given((_, inIt) => trial(inIt));
    const player = new AutoPlayer('fight', { chance: () => false, pick: (of: unknown[]) => of[0] } as never);
    const steady = () => QuantityCaution.steady(battle);
    expect(either(steady, () => DangerSense.reckon(c, band))).toEqual([true, true]);
    DangerSense.forget();
    DangerSense.reckon(c, band);
    expect((await player.controller(battle)).ability).not.toBe('flee');
    // The page itself says what it foresaw, until something in the fight has changed.
    expect(DangerSense.of(battle).danger).toBe('deadly');
    battle.close();
  });
  // The same life begun twice in one tab (OR-11681): the second's page had said "Now that you are mended" of a fight no
  // one in it had been hurt before, and said nothing where a forecast did change, for the first had been told it.
  it('says nothing changed in a game just begun, whatever was said in the one before it', async () => {
    given(() => trial(false));
    const before = await met();
    expect(DangerSense.reckon(before.c, before.band)!.danger).toBe('deadly');
    Wounded.company(before.c, () => 1);
    given(() => trial(true));
    expect(DangerSense.reckon(before.c, before.band)!.danger).toBe('slight');
    given(() => trial(false));
    const { c, band } = await met(), now = DangerSense.reckon(c, band)!;
    expect([now.danger, now.cause]).toEqual(['deadly', undefined]);
    // Within the one game, a forecast that changes says why.
    Wounded.company(c, () => 1);
    given(() => trial(true));
    expect(DangerSense.reckon(c, band)).toMatchObject({ danger: 'slight', cause: 'things stand otherwise' });
  });
  // Another game reckoning ahead in the same process, between two pages of this one.
  it('keeps what was last said of each band while another game is reckoned beside it', () => {
    const scopes = new ForecastScopes(), memo = { danger: 'grave' } as Memo;
    scopes.within('ours', 1); scopes.now.causes.set('wolves', memo);
    scopes.within('theirs', 1);
    expect(scopes.now.causes.size).toBe(0);
    // And whatever rules it is taken up by again, a story installed in it.
    for (const rules of [1, 2]) { scopes.within('ours', rules); expect(scopes.now.causes.get('wolves')).toBe(memo); }
    scopes.begun(0); scopes.within('theirs', 1); scopes.within('ours', 2);
    expect(scopes.now.causes.size).toBe(0);
  });
});
