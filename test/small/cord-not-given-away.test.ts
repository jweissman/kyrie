import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';

// The riddle of the trial is the player's to answer (OR-11687: "Show Isot her own cord on the sack" told whose cord it
// was before the player could work it out). What the company has seen is said, and who to ask; whose it is, her answer.
describe('the cord on the evidence', () => {
  const town = `Module t "A carters' town" {
    Place carts "Hobley" is settlement.
    Place square "the green" is room within carts outdoors.
    Company party "You" of 1 at square.
    Person agnes "Agnes" at square { Role "the keeper of the shrine". Peaceable. Pronouns she. }
    Stage the_charge "the charge sworn at Hobley" of trial at square {
      town bound to carts. green bound to square. keeper bound to agnes. house bound to agnes.
    }
  }`;
  const rows = (t: Tiny) => PlayerView.choices(t.campaign).map(r => r.choice);
  const take = async (t: Tiny, says: RegExp) => {
    const row = rows(t).find(r => says.test(r.name));
    if (!row) { throw new Error(`no ${says} among ${rows(t).map(r => r.name).join('; ')}`); }
    await t.perform(row.id);
  };
  // Every string of what a page holds.
  const words = (x: unknown): string[] => typeof x === 'string' ? [x]
    : x && typeof x === 'object' ? Object.values(x).flatMap(words) : [];
  it('is not said to be hers by any row, aim or fact before she is asked', async () => {
    const t = await Tiny.start(town, { horizon: ['probing'], seed: 'tiny' });
    const way = [/^Wait a while/, /lock-up/, /^Look closely/, /^Ask Odo what/, /green to the green/];
    for (const row of way) { await take(t, row); }
    const known = t.campaign.world.related('knows', 'party').map(r => r.args[1]!);
    expect(known).toContain('tthecharge__cord_known');
    const said = new Set(words([t.look().leaf, t.screen, t.campaign.world.module.entities
      .filter(e => known.includes(e.id)).map(e => e.name)]));
    const both = [...said].filter(l => /cord\b/.test(l) && l.includes('Alma'));
    expect(both.length).toBeGreaterThan(1);
    const asks = /Ask Alma(?:, [^,]+,)? (?:whose cord is on the sack|about the washing-line)/;
    for (const l of both) { expect(l).toMatch(asks); }
  }, 20000);
});
