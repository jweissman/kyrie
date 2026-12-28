import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ModuleWriter } from 'kyr-lang';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';
import { ArrivalAttention } from '../../src/presentation/arrival-attention';
import { LooseCoin } from '../support/loose-coin';

// Coin left lying in a room of a deep is gathered in one act where it lies, and the act tells how much (OR-8133; the
// owner, 9 December: "it shouldn't require five clicks just to pick up some coins? And again it doesn't really tell you
// how many you found"; 21 December: "Scattered Coins" still a separate focus step instead of one click). The coins as
// every deep's rooms write them (data/generation/deep/rooms.kyrt, DeepRooms.coins): a row of the place's question
// where they lie, not behind a look at them (a thing's Change and a closer look had made a page of two rows); pressed
// once, the coin is the company's, and how much is told at once.
const vault = [`
  Place vault "the vault" is room indoors.
  Company party "You" of 1 at vault.
  Goal false.`, ...DeepRooms.coins('vault', 9)].join('\n');
const gold = (t: Tiny) => t.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
const gathering = 'change_thing(t__vault_coins_gather)';
describe('scattered coins', () => {
  // Coin on a dungeon's floor is what the delve was for, and bore no mark at all: it is paid by the rule that counts
  // it, after the gathering, so that nothing on its row said it paid (a coffer burst open stood unmarked below a
  // question to be asked in the town). Marked where it lies until it is gathered, and stopped for on the way.
  it('are marked as a payoff where they lie, and arrived at as one', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings', 'probing'] });
    const place = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame).question!.place!;
    const row = PlaceQuestion.paged(place).find(r => r.command === gathering)!;
    expect(row.aspects).toContain('payoff');
    expect(place.marks[row.id]!.flatMap(l => l.witnesses.flatMap(w => (w.grounds ?? []).map(g => g.said))))
      .toContain('coin, yours for the taking');
    expect(ArrivalAttention.asks(t.campaign)).toContain('payoff');
    await t.perform(gathering);
    expect(ArrivalAttention.asks(t.campaign)).not.toContain('payoff');
  });
  it('are gathered in one act at the place, how much told by it', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings', 'probing'] });
    // The place's question, as every client draws it: the coins' one act its row, in its own words (OR-2080).
    const rows = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame).question!.place!.rows;
    expect(rows.map(r => [r.label, r.command])).toContainEqual(['Gather up the coins', gathering]);
    expect(rows.some(r => LooseCoin.named.test(r.label))).toBe(false);
    const before = gold(t), clock = t.screen.elapsed;
    await t.perform(gathering);
    expect(t.screen.elapsed - clock).toBeLessThan(10);
    expect((gold(t)) - before).toBe(9);
    const told = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(told[0]).toBe('Nine coin, all told.');
    expect(t.campaign.offered().some(o => o.id.includes('vault_coins'))).toBe(false);
  });
  // "Gather up what lies here" left "A box: gather up the coins" to a second press (impatient-presser-v3-9, P57 and
  // P58; OR-13055).
  it('are gathered with what else lies there, by the one row that takes it all', async () => {
    const t = await Tiny.start([vault, 'Item coil "a coil of rope" is rope at vault.',
      'Item brand "a torch" is torch at vault.'].join('\n'), { horizon: ['belongings', 'probing'] });
    const before = gold(t), pile = t.journey.choices().find(c => c.command?.startsWith('take_pile('))!;
    await t.perform(pile.command!);
    expect(gold(t) - before).toBe(9);
    expect((t.leaf.exchange?.lines ?? []).map(l => l.text)).toContain('Nine coin, all told.');
    expect(t.journey.choices().filter(c => c.command === gathering)).toEqual([]);
  });
});
