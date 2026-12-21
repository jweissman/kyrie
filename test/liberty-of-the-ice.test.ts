import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { KyrLint } from '../src/cli/kyr-lint';
import { Pellam, build, home } from './support/pellam';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: 1 the world set by fiat, or a loop (OR-5762), a walk that ends only by the
// support's own router (OR-5872: 1 test), a support's own waits, arguments and claims (OR-5873: 1 test).

// The Liberty of the Ice (doc/adventures/liberty-of-the-ice (archived: docs-compact-2026-12-28)): Pellam's Frost Fair,
// three days on the ice under its own law, played by the labels a player sees from the steps in test/fixtures/pellam.
// Each journey ends on the morning after the ice goes out (watch 420), on the ending its three days prepared.
describe('The Liberty of the Ice', () => {
  it('lints clean, played alone and as a chapter of a world', async () => {
    for (const c of [home, build('continuing')]) {
      const findings = await KyrLint.campaign(c, new NodeBundleSource());
      expect(findings.filter(f => f.level === 'error')).toEqual([]);
    }
  }, 120000);

  it('left alone: Callow dies in the stocks, Gant is taken, the bear goes through the ice, and the hired are landed', async () => {
    const g = await Pellam.start();
    await g.fixture('alone');
    expect(g.holds('callowDead', 'callow')).toBe(true);
    expect(g.holds('gantTaken', 'gant')).toBe(true);
    expect(g.holds('bearDead', 'absolute')).toBe(true);
    expect(g.holds('hiredLanded', 'lisk')).toBe(true);
    expect(g.holds('goslingHarker', 'gosling')).toBe(true);
    expect(g.ending()).toEqual(['pellam__landed']);
    expect(g.running).toBe(false);
  }, 300000);
});

describe('The Liberty of the Ice: the two ways into the bondhouse', () => {

  it('the Ring, for a plain warrior with no charm: hired, locked in, the bar off with the others, and out down the Reach on the first night', async () => {
    const g = await Pellam.start(home, 'lisk', Pellam.one('warrior', 'laborer'));
    await g.fixture('ring', 'hired');
    expect(g.holds('hiredHand', 'party')).toBe(true);
    expect(g.at('party')).toBe('pellam__bond_floor');
    await g.fixture('ring', 'inside');
    expect(g.knows('hired_sold')).toBe(true);
    expect(g.knows('beam_read')).toBe(true);
    expect(g.holds('tansyTold', 'tansy')).toBe(true);
    await g.fixture('ring', 'out');
    expect(g.holds('hiredFled', 'lisk')).toBe(true);
    await g.fixture('ring', 'end');
    expect(g.holds('melted', 'hire_bargain')).toBe(true);
    expect(g.ending()).toEqual(['pellam__flight']);
  }, 400000);
});

