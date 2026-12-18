import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Twins } from '../support/twins';
import { CampaignGrounding } from '../../src/campaign/campaign-grounding';
import { ReadsOracle } from '../../src/campaign/reads-oracle';
import type { Campaign } from '../../src/campaign/campaign';
import type { Operator } from 'kyr-lang';

// The legal actions are incremental (OR-10217): each schema's grounding kept with what it read and passed over while
// nothing it read is written (KeptGroundings, filed by the keys the world's writes stamp: the command's delta), the
// list worked out once a world (CampaignGrounding). After every command of a seeded walk, what the campaign offers is
// what the cold computation gives (CampaignGrounding.cold: a grounding and operators of their own, nothing read kept
// from one world to the next), in order; and every grounding passed over as kept is held to one made afresh
// (ReadsOracle), so that the incremental path is the one walked, and walked rightly.
const ids = (ops: readonly Operator[]) => ops.map(o => o.id);
const cold = (c: Campaign) => Twins.afresh(() => ids(CampaignGrounding.cold(c)));
// A seeded draw, the same each run: which offered act the walk takes next.
const draws = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

// Doors, a thing to take up and set down, a light, someone who comes and goes: what the schemas read is written by
// the acts the walk takes (a move, the door, the pail, the lamp), and what it is not (the rest of the world) is not.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place barn "the barn" is room at 1, 0 indoors.
  Place loft "the loft" is room at 1, 1 indoors.
  Passage door "a door" is path between yard and barn.
  Passage ladder "a ladder" is path between barn and loft.
  Company party "You" of 1 at yard.
  Item pail "a pail" is torch at barn.
  Item lamp "a lamp" is torch at loft.
  Person ostler "the ostler" at yard { Role "ostler, who keeps the yard". Ancestry human. Peaceable. Pronouns he. }
  Thing trough "a trough" at yard {
    State full "The trough is full of rain.".
  }
  Action drive(actor: group) "Drive the beasts on" { Requires at(actor, yard). Time 1.
    On success { Set quantity(actor, gold) to 1. } Result "The beasts go in at a run.". }
  Goal false.`;

describe('the legal actions, kept from world to world, against the cold computation', () => {
  it('agree after every command of a seeded walk of a small world', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants', 'belongings', 'probing'] });
    const c = t.campaign, next = draws(10217);
    let commands = 0;
    await ReadsOracle.during(async () => {
      expect(ids(c.offered())).toEqual(await cold(c));
      for (let step = 0; step < 24 && c.running; step++) {
        const offered = c.offered().filter(a => !a.id.startsWith('wait'));
        if (!offered.length) { break; }
        await t.perform(offered[Math.floor(next() * offered.length)]!.id);
        commands++;
        expect(ids(c.offered()), `after ${commands} commands`).toEqual(await cold(c));
      }
    });
    expect(commands).toBeGreaterThan(12);
    // The incremental path was walked: groundings were passed over as kept, each held to one made afresh.
    expect(ReadsOracle.checked.groundings).toBeGreaterThan(0);
  }, 30000);
});
