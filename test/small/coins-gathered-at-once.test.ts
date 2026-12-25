import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ModuleWriter } from 'kyr-lang';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import { LooseCoin } from '../support/loose-coin';

// Coin left lying in a room of a deep is gathered in one act where it lies, and the act tells how much (OR-8133; the
// owner, 9 December: "it shouldn't require five clicks just to pick up some coins? And again it doesn't really tell you
// how many you found"; 21 December: "Scattered Coins" still a separate focus step instead of one click). The coins as
// every deep's rooms write them (data/generation/deep/rooms.kyrt, DeepRooms.coins): a row of the place's question
// where they lie, not behind a look at them (a thing's Change and a closer look had made a page of two rows); pressed
// once, the coin is the company's, and how much is told at once.
const vault = [`
  Place vault "the vault" is room at 0, 0 indoors.
  Company party "You" of 1 at vault.
  Goal false.`, ...DeepRooms.coins('vault', 9)].join('\n');
const gold = (t: Tiny) => t.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
describe('scattered coins', () => {
  it('are gathered in one act at the place, how much told by it', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings', 'probing'] });
    // The place's question, as every client draws it: the coins' one act its row, in its own words (OR-2080).
    const rows = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame).question!.place!.rows;
    expect(rows.map(r => [r.label, r.command])).toContainEqual(['Gather up the coins', 'change_thing(t__vault_coins_gather)']);
    expect(rows.some(r => LooseCoin.named.test(r.label))).toBe(false);
    const before = gold(t), clock = t.screen.elapsed;
    await t.perform('change_thing(t__vault_coins_gather)');
    expect(t.screen.elapsed - clock).toBeLessThan(10);
    expect((gold(t)) - before).toBe(9);
    const told = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(told[0]).toBe('Nine coin, all told, most of it old and some of it good.');
    expect(t.campaign.offered().some(o => o.id.includes('vault_coins'))).toBe(false);
  });
});
