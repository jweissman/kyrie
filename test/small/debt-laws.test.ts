import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, ModuleWriter, SceneLowering } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A debt as one concept (OR-8159; the corpus thread, gap 6 of
// doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28)):
// dominion's owes, with a day it is due by (dueBy); past it and still owed, called in, and the creditor deals no more
// with the debtor until it is paid. Owed and paid in a script's words (`Garrick owes you twelve coin`, `Garrick pays
// what he owes`), never a private latch. On the kernel and dominion alone.
const shop = `Place shop "the shop" is room at 0, 0. Company party "You" of 1 at shop.
Person merchant "the merchant" at shop { Role "a merchant". Peaceable. Pronouns she. }
Initially Assert inDebtTo(party, merchant). Initially Set owes(party, merchant) to 10. Initially Set dueBy(party, merchant) to 120.
Initially Set quantity(party, gold) to 12.
Action loiter(actor: group) "Loiter an hour" { Requires at(actor, shop). Time 60. }
Action settle(actor: group) "Pay the merchant" {
  Requires at(actor, shop) and quantity(actor, gold) >= owes(actor, merchant) and owes(actor, merchant) > 0.
  On success { Decrease quantity(actor, gold) by owes(actor, merchant). Set owes(actor, merchant) to 0. }
}`;
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const script = `---
id: pact
title: The pact
cast: garrick (Garrick Thorne)
---
SCENE THE TAPROOM at taproom
* Strike the bargain [once]
    GARRICK. Twelve coin, and not a word to the children. (Garrick owes you twelve coin) -> back
* Bring him the pelts [once]
    GARRICK. Twelve, as I swore. (Garrick pays what he owes) -> back
`;
const taproom = `
  Place taproom "the taproom" is room at 0, 0. Company party "You" of 1 at taproom.
  Person garrick "Garrick Thorne" at taproom { Role "an old hero". Peaceable. Pronouns he. }
  Goal false.`;
const refused = (t: Tiny) => t.world.test(ModuleWriter.call('refusesService', 't__merchant', 'party'));
describe('a debt, owed by a day, called in, and paid', () => {
  it('calls a debt in once its day is past and still owed, and lifts it once paid', async () => {
    const t = await Tiny.start(shop, { horizon: ['dominion'] });
    await t.perform('t__loiter(party)');
    expect(refused(t)).toBe(false);
    await t.perform('t__loiter(party)');
    expect(refused(t)).toBe(true);
    expect(t.world.test(ModuleWriter.call('calledIn', 'party', 't__merchant'))).toBe(true);
    await t.perform('t__settle(party)');
    expect(refused(t)).toBe(false);
    expect(t.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(2);
  }, 30000);
  it('owes and pays in a script\'s words, the coin counted in words', async () => {
    const kyr = SceneLowering.lower([{ file: 'pact.scene', text: script }], phrases).modules[0]!.kyr;
    expect(kyr).toContain('Assert inDebtTo(garrick, actor). Increase owes(garrick, actor) by 12.');
    expect(kyr).toContain('Increase quantity(actor, gold) by owes(garrick, actor). Set owes(garrick, actor) to 0. Retract');
    const t = await Tiny.start(`${kyr.trimEnd().slice(0, -1)}${taproom}\n}\n`, { horizon: ['dominion'] });
    const gold = () => t.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    const before = gold();
    await t.play('Strike the bargain');
    expect(t.world.number(ModuleWriter.call('owes', 'pact__garrick', 'party'))).toBe(12);
    await t.play('Bring him the pelts');
    expect(gold() - before).toBe(12);
    expect(t.world.number(ModuleWriter.call('owes', 'pact__garrick', 'party'))).toBe(0);
  }, 30000);
});
