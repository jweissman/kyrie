import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { Campaign } from '../../src/campaign/campaign';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Terminal } from '../../src/cli/terminal';
import type { TerminalInput } from '../../src/cli/terminal-input';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import { Tiny } from '../support/tiny';

// What cold play 1 (cold-1, a human mage in the terminal, 6/10; CL-01) had found and no replay had held, each at its
// cheapest (re-checked 28 November; cold-1's own hundred steps no longer replay, the country's words having moved):
//   - the fight a coin-flip in one word, "Attack", with no spells and no hit points shown (the vault keeper's death):
//     a mage's turn in the terminal lists her moves by name, a spell among them, and who fights with their HP;
//   - "Take" and "Take" at the vault for two things, and "Ask him to come with you" naming no one (Osmund Pyle
//     recruited unmeant): at a vault with two things and two willing people, every page of the place's question names
//     what each row is done to and whom it asks;
//   - no status command (HP and coin learned only from an inn's rest): `character` says them.
// The rest of cold play 1 is held in rows of its own (CL-07, CL-16, CL-33, CL-37).
const said = async (battle: Battle): Promise<string[]> => {
  const lines: string[] = [], log = console.log, table = console.table;
  console.log = (...a: unknown[]) => { lines.push(a.join(' ')); };
  console.table = (rows: unknown) => { lines.push(JSON.stringify(rows)); };
  try {
    await Terminal.command(battle.state, battle.legalCommands(), { ask: async () => 'q' } as unknown as TerminalInput);
  } finally { console.log = log; console.table = table; }
  return lines;
};
const vault = `
  Place vault "the vault" is room.
  Place hall "the hall" is room.
  Passage arch "the arch" is path between vault and hall.
  Company party "You" of 1 at vault.
  Item rings "a cord of rings" is grave_rings at vault.
  Item stone "a moonstone" is jeweled_box at vault.
  Person faz "Faz" at vault { Role "a pedlar". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Person osmund "Osmund Pyle" at vault { Role "an old widower". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert willing(faz, party). Initially Set hire(faz) to 0.
  Initially Assert willing(osmund, party). Initially Set hire(osmund) to 0.`;

describe('cold play 1, heard', () => {
  it('gives a mage her turn in a fight, her spells among her moves, and says how hurt each fighter is', async () => {
    const content = new Content('cold-one'), keeper = 'region__vault_keeper';
    const store = new CreatureStore(ItemCatalog.canon, [
      content.createCreature(ItemCatalog.canon, 'ysolde', { raceId: 'human', classId: 'mage' }),
      content.createCreature(ItemCatalog.canon, keeper, { raceId: 'wolf' })]);
    const battle = Battle.encounter(store, [{ creatureId: 'ysolde', team: 'fighters' },
      { creatureId: keeper, team: 'goblins' }], { seed: 'cold-one' });
    while (battle.state.actor !== 'ysolde') { battle.step(battle.chosen()); }
    const lines = await said(battle), moves = lines.filter(l => /^\d+\. /.test(l));
    expect(lines.some(l => /'s turn$/.test(l))).toBe(true);
    expect(moves[0]).toMatch(/^1\. Melee Attack/);
    expect(moves.some(m => !/^\d+\. (Melee Attack|Defend|Flee)\b/.test(m))).toBe(true);
    expect(lines.join('\n')).toMatch(/"name":"[^"]+","health":"/);
    expect(lines.join('\n')).not.toContain(keeper);
  });
  it('names what each row is done to and whom it asks, on every page of the place', async () => {
    const t = await Tiny.start(vault, { pages: true, horizon: ['inhabitants', 'belongings', 'canon'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const first = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    const labels = Array.from({ length: first.page.of }, (_, n) =>
      MenuTree.question(framed, { kind: 'place', page: n })!.place!.rows.map(r => r.label)).flat();
    expect(labels.filter(l => /^(Take|Ask (him|her|them) )/.test(l))).toEqual([]);
    // Each find holds one act, its taking, so its row is that act, named by the thing (OR-8049); it had been "Look at a
    // cord of rings", a page whose one row was "Take".
    expect(labels).toEqual(expect.arrayContaining(['Collect a cord of rings', 'Collect a moonstone', 'Talk to Faz',
      'Talk to Osmund Pyle']));
    // Inside each talk, the ask to join says whom.
    const joins = t.journey.choices().filter(c => /join|come with you/.test(c.full)).map(c => c.full);
    expect(joins).toEqual(expect.arrayContaining([expect.stringContaining('Ask Faz to join'),
      expect.stringContaining('Ask Osmund Pyle to join')]));
    expect(joins.filter(j => /Ask (him|her|them) /.test(j))).toEqual([]);
  });
  it('says the company\'s health and coin on `character`', async () => {
    const lines: string[] = [], log = console.log, asked = ['character', null];
    const input = { ask: async () => asked.shift() ?? null, close: () => undefined } as unknown as TerminalInput;
    console.log = (...a: unknown[]) => { lines.push(a.join(' ')); };
    try {
      await Terminal.playCampaign(await Campaign.load('test/fixtures/household/household.campaign.json', 'campaign',
        NodeBundleSource.shared), input);
    } finally { console.log = log; }
    expect(asked).toEqual([]);
    expect(lines.join('\n')).toMatch(/^HP \d+ · mana/m);
    expect(lines.join('\n')).toMatch(/^Coin \d+/m);
  });
});
