import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/drumble/journey.json';

// A Move at Drumble, by the labels a player sees. The Deem roll (which stone stands wrong) is the campaign seed's.
const campaign = 'data/campaigns/drumble.campaign.json';
const start = () => Journey.start(campaign, "drumble");
const back = ["^To the foot", "^To the Table", "^To the Caller", "^To the Watch Rock", "^To Drumble green"];
const toTable = ["^To the Watch Rock", "^To the Caller", "^To the Table"];

describe("A Move at Drumble", () => {
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error' || f.level === 'warning')).toEqual([]);
  }, 60000);

  it('the evidence, then the crossing, reaches the Dame', async () => {
    const j = await start();
    await j.play(...steps.evidence, ...steps.across);
    expect(j.at('party')).toBe("drumble__chair");
    expect(j.holds('knows', 'party', 'placed_by_dame')).toBe(true);
  }, 120000);

  it('the Long Draw, by the Dame\'s leave: the second game is told, the stone goes home', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...steps.evidence, ...steps.across, "^Tell the Dame whose feet", "^Ask the Dame whether the stone",
      ...back, "^To the moot barn", "^Tell the Reeve what the Dame said", "^To Drumble green", "^To Marrick",
      "^Ask Marrick to yoke", "^To Drumble green", ...toTable.slice(0), "^Have Marrick draw");
    expect(j.holds('ledDraw', 'party')).toBe(true);
    expect(j.page).toContain('very rude');
  }, 180000);

  it('a boy taught the book makes it the Draw with a Caller', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...steps.evidence, "^Show Tobe the Long Draw", ...steps.across.slice(0), "^Tell the Dame whose feet", "^Ask the Dame whether the stone",
      ...back, "^To the moot barn", "^Tell the Reeve what the Dame said", "^To Drumble green", "^To Marrick",
      "^Ask Marrick to yoke", "^To Drumble green", ...toTable, "^Have Marrick draw");
    expect(j.holds('tobeTaught', 'party')).toBe(true);
    expect(j.page).toContain('He is thirteen');
  }, 180000);

  it('the Reeve will not touch the Caller\'s Last on a story alone: proof can persuade him', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...steps.evidence, "^To Drumble green", "^To the moot barn", "^Tell the Reeve that the Caller");
    expect(j.holds('reeveAllows', 'party')).toBe(true);
  }, 120000);

  it('the Miller\'s resignation ends in a Resignation', async () => {
    const j = await start();
    j.roll('pass');
    await j.play("^To Drumble green", "^To Scrimmet", "^Ask Dorrit what she thinks", "^To Drumble green", "^To the moot barn", "^Put Dorrit");
    expect(j.page).toContain('The Moot resigns');
  }, 120000);

  it('the Reeve\'s press is a loss', async () => {
    const j = await start();
    await j.play("^To Drumble green", "^To the moot barn", "^Ask the Reeve about the", "^To Drumble green", "^To Marrick",
      "^Ask Marrick to yoke", "^To Drumble green", ...toTable, "^Have Marrick make the Reeve");
    expect(j.page).toContain('water meadow is hers');
  }, 120000);

  it('nothing done by dusk on the third day lapses the game', async () => {
    const j = await start();
    await j.play("=day 3 19:30");
    expect(j.page).toContain('takes it at dawn');
  }, 120000);

  it('whichever stone stands wrong, the draw is offered for that stone and no other', async () => {
    const seen = new Set<number>();
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      const j = await Journey.start(campaign, seed);
      j.roll('pass');
      await j.play(...steps.evidence, ...steps.across, "^Tell the Dame whose feet", "^Ask the Dame whether the stone",
        ...back, "^To the moot barn", "^Tell the Reeve what the Dame said", "^To Drumble green", "^To Marrick",
        "^Ask Marrick to yoke", "^To Drumble green", ...toTable, "^Have Marrick draw");
      expect(j.holds('ledDraw', 'party')).toBe(true);
      seen.add(j.measure('wrongStone'));
    }
    expect(seen.size).toBeGreaterThan(1);
  }, 300000);

  it('a stone levered by night is back in its socket by morning, and the prints tell why', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...toTableFrom(), "=day 1 23:00", "^Lever one of Drumble", "=day 2 06:00");
    expect(j.holds('stoneBack', 'party')).toBe(true);
    expect(j.holds('knows', 'party', 'tracks_known')).toBe(true);
  }, 120000);
});
function toTableFrom() { return ["^To Drumble green", ...toTable]; }
