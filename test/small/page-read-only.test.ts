import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Narrator } from '../../src/presentation/narrator';
import { EntityCard } from '../../src/ui/entity-card';
import { LedAgain } from '../../src/presentation/led-again';
import { LedUnchosen } from '../../src/presentation/led-unchosen';

// A reading of the page changes nothing (OR-2052's first case in the glance; DR-387): what is led again and what is
// passed over go by the pages the player was shown. A card opened over the page, or the page read ahead while the
// player still reads, tells it as an opening, and had put rows no page had drawn into that memory in place of those the
// player saw; which it was turned on whether the reading ahead came through before the next press.
const row = `
  Place hall "the hall" is room at 0, 0 indoors.
  Place yard "the yard" is room at 1, 0 outdoors.
  Place tower "the tower" is room at 2, 0 indoors.
  Passage gate "the gate" is door between hall and yard.
  Passage stair "the stair" is door between hall and tower.
  Company party "You" of 1 at hall.
  Goal false.`;
const four = (t: Tiny) => t.glance.offer!.primary.map(o => o.label);
// A reader other than the player's page: read before every command, and what comes of the walk with it and without.
const readers: Record<string, (t: Tiny) => void> = {
  'the page read again as it is': t => { Narrator.leaf(t.campaign, t.screen); },
  'the page read ahead, as an opening': t => { Narrator.leaf(t.campaign, { ...t.screen }); },
  'a card opened': t => { EntityCard.of(t.campaign, 't__yard', 'player'); },
};
const walk = async (read?: (t: Tiny) => void) => {
  const t = await Tiny.start(row, { horizon: ['inhabitants'] }), seen = [four(t)];
  for (let n = 0; n < 2 * LedUnchosen.after + 2; n++) {
    read?.(t);
    await t.perform('wait(party)'); seen.push(four(t));
  }
  return seen;
};
describe('a reading of the page', () => {
  it('never changes the next page, whoever reads it', async () => {
    const alone = await walk();
    expect(new Set(alone.map(String)).size).toBeGreaterThan(1);
    for (const [name, read] of Object.entries(readers)) { expect([name, await walk(read)]).toEqual([name, alone]); }
  });
  // Held harder than by the next page, which only sometimes turns on it: a page read as leading with nothing the player
  // was shown leaves what they were shown remembered, and shown, takes its place.
  it('is remembered only where the page is shown', async () => {
    const t = await Tiny.start(row, { horizon: ['inhabitants'] });
    const led = () => [...LedUnchosen.remembered(t.campaign)?.shown ?? []];
    const was = led();
    expect(was).toContain('to:t__yard');
    const other = await Tiny.start(row.replace('Passage gate "the gate" is door between hall and yard.', ''),
      { horizon: ['inhabitants'] });
    Narrator.leaf(t.campaign, other.screen);
    expect(led()).toEqual(was);
    Narrator.shown(t.campaign, other.screen);
    expect(led()).not.toEqual(was);
    expect(LedAgain.of(t.campaign).mark).toBe(0);
  });
});
