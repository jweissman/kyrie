import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { Typography } from '../../src/presentation/typography';

// An act's own lines and what came of it (OR-8131's consequence) are drawn by every client, the page as the terminal
// and the runner, the arriving turn of an act that moves the company among them (OR-8135, the one projection): a line
// of the act's telling missing from one client is a difference. Three cases, as the continuity census met them on its
// gold walk: a drove driven to the pens for its coin, a hand hired for coin, a reward for a word that moves no one.
const world = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place pens "the pens" is room at 1, 0 outdoors.
  Company party "You" of 1 at yard.
  Initially Set quantity(party, gold) to 10.
  Action drive(actor: group) "Drive the beasts to the pens" { Requires at(actor, yard). Time 1.
    On success { Retract at(actor, yard). Assert at(actor, pens). Increase quantity(actor, gold) by 4. }
    Result "The beasts go in at a run.". }
  Action hire(actor: group) "Pay a drover to see to them" { Requires at(actor, yard) and quantity(actor, gold) > 5. Time 1.
    On success { Decrease quantity(actor, gold) by 6. } Result "A drover takes the coin.". }
  Action accuse(actor: group) "Name the thief to the yard" { Requires at(actor, yard). Time 1.
    On success { Increase quantity(actor, gold) by 8. } Result "The yard pays you for the name.". }
  Goal false.`;
// The act's telling as the engine makes it for every client (the page's leaf), and as the runner and the terminal
// draw it: each line of the act's that is said (not a description the budget leaves for a look) in each.
async function told(act: string) {
  const page = await Tiny.start(world, { horizon: [] }), op = page.campaign.offered().find(o => o.id.includes(act))!;
  await page.perform(op.id);
  const all = (page.leaf.exchange?.lines ?? []).filter(l => l.kind === 'event' || l.kind === 'telling');
  const owed = all.filter(l => !l.update).map(l => Typography.plain(l.text));
  const updates = all.filter(l => l.update).map(l => Typography.plain(l.text));
  const t = await Tiny.start(world, { horizon: [] }), r = new Runner(t.session), first = r.said();
  const label = op.name;
  // The runner's row of the act (its words, a price said after them).
  const row = [...first.offer.primary, ...first.offer.rest].find(o => o.label.startsWith(label)) as unknown as
    { id: string };
  const said = await r.ask(JSON.stringify({ act: row.id }));
  const drawn = 'error' in said ? said.error : [...said.scene.prose, ...said.scene.lines].map(l => Typography.plain(l)).join('\n');
  // And kept as it was told, in the record of what the player was told of the act (SaidRecord: narration is durable).
  const kept = (t.session.said(t.campaign.history.length - 1) ?? []).map(l => Typography.plain(l.text));
  return { owed, updates, missing: owed.filter(l => !drawn.includes(l)), kept, drawn };
}
// The purse's count is an engine update (the owner, 29 November; OR-8822): told with the act and marked as one where
// it is made, so that no client says it in the flow, nor keeps it among what the player was told; the log has it.
describe('an act told alike by every client (OR-8135)', () => {
  it.each([['drive', 'The beasts go in at a run.', 'You gain 4 coin.'],
    ['hire', 'A drover takes the coin.', 'You give up 6 coin (4 left).'],
    ['accuse', 'The yard pays you for the name.', 'You gain 8 coin.']])(
    'draws %s and what came of it in the runner and the terminal as the page does', async (act, line, consequence) => {
      const { owed, updates, missing, kept, drawn } = await told(act);
      expect(owed).toContain(line);
      expect(kept).toContain(line);
      expect(missing).toEqual([]);
      expect(updates).toEqual([consequence]);
      expect(kept).not.toContain(consequence);
      expect(drawn).not.toContain(consequence);
    });
});
