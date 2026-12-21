import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, SceneLowering } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The owner's scene of 1 December (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28),
// OR-5630), written as a script
// (test/fixtures/scene/street-debts.scene), lowered through Mercy's phrases (data/rules/scene.mercy) to World Kyr, and
// played by the labels a player sees: every interstitial is an act, and the stage direction moves Diego.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const script = readFileSync(join(root, 'test/fixtures/scene/street-debts.scene'), 'utf8');
const kyr = () => SceneLowering.texts([{ file: 'street-debts.scene', text: script }], phrases)[0]!.kyr;
const start = () => Tiny.start(kyr(), { pages: true, rules: ['world', 'bonds'] });
const offered = (t: Tiny, label: string) => t.journey.matches(label).length > 0;
describe('the owner\'s scene, written as a script and played', () => {
  it('moves Diego by its stage direction, and pays, warms, tells and recruits by its interstitials', async () => {
    const t = await start(), w = () => t.world, gold = () => t.journey.measure('quantity', 'party', 'gold');
    // The scene opens when its place holds the company, as the world goes on: Diego comes down the street.
    expect(w().one('at', 'wayworncult__diego')).toBe('wayworncult__alley');
    await t.play('Wait a while');
    expect(w().one('at', 'wayworncult__diego')).toBe('wayworncult__street');
    expect(t.journey.page)
      .toMatch(/Diego, the crime boss, lumbers down the street\. .But those aren.t yours,. says Sonya, low\./);
    expect(offered(t, 'Ask Sonya to join the company')).toBe(false);
    const before = gold();
    await t.play("It's time to hand them over, Diego.");
    expect(gold()).toBe(before + 5);
    expect(t.journey.measure('standingWith', 'sonya', 'party')).toBe(1);
    expect(t.journey.holds('knows', 'party', 'street_debts_clue')).toBe(true);
    expect(t.journey.holds('clueOn', 'street_debts_clue', 'wayworn_cult')).toBe(true);
    expect(offered(t, 'Ask Sonya to join the company')).toBe(false);
    await t.play('You did well, Sonya.');
    expect(offered(t, 'Ask Sonya to join the company')).toBe(true);
  });
  it('offers the flower\'s choices, each once, and the one that goes on opens its page', async () => {
    const t = await start();
    expect([offered(t, 'Give a flower'), offered(t, 'Eat the flower'), offered(t, 'Show her the ledger')])
      .toEqual([true, true, false]);
    await t.play('Eat the flower');
    expect(t.journey.page).toMatch(/You are hungry\. You chew\. It is bitter\./);
    expect(t.journey.holds('after_the_flower_open', 'party')).toBe(true);
    expect(t.journey.page).toMatch(/You are a strange one/);
    expect(offered(t, 'Give a flower')).toBe(false);
  });
  it('refuses an empty () and names the acts there are', () => {
    const empty = script.replace('(Sonya liked that)', '()');
    expect(() => SceneLowering.texts([{ file: 'empty.scene', text: empty }], phrases))
      .toThrow(/empty\.scene:\d+:\d+: an empty \(\) is no act\. Name one: .*\(\+\{n\} gold\).*\(\{person\} liked/);
  });
});
