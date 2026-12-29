import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Exposure } from '../../src/campaign/exposure';
import type { CreatureStore } from '../../src/creature-store';
import type { CombatEvent } from '../../src/model';
import type { Operator } from 'kyr-lang';

// Sound is heard beyond its place (OR-8348's own acceptance: "a sonic spell cast in the cellar heard in the yard";
// OR-9692: "Sound propagates and may alert other creatures"; data/rules/elements.kyr's sound_carries). Whoever of the
// next rooms comes to a noise (inhabitants.kyr's drawable) comes to a sonic spell, by a way they can go, whatever let
// the sound loose: a spell cast at a thing, or one used in a fight. It goes two rooms off (OR-13580), and each who
// hears it comes one room nearer. Fire is not heard, and the sound is gone once heard.
const world = `
  Place cellar "the cellar" is room underground.
  Place yard "the yard" is room.
  Place loft "the loft" is room.
  Passage stair "the cellar stair" is stair between cellar and yard.
  Passage ladder "the loft ladder" is ladder between yard and loft.
  Person dogs "the yard dogs" at yard { Role "the dogs that keep the yard". Species dog. Numbers 2. Level 1. Temperament territorial. }
  Person owls "the loft's owls" at loft { Role "the owls that roost there". Species owl. Numbers 2. Level 1. Temperament territorial. }
  Person pups "their pups" at yard { Role "the dogs' pups". Species dog. Numbers 1. Level 1. Temperament territorial. }
  Initially Assert beside(pups, dogs).
  Initially Assert drawable(dogs). Initially Assert drawable(owls).
  Thing glass "a glass carboy" at cellar {
    State whole "A glass carboy stands in the corner, stoppered.".
    State broken "The carboy lies in pieces.".
    Tries shattering, burning.
  }
  Event glass_breaks at cellar when tried(glass, shattering) and state(glass, whole) "The carboy bursts." then { Assert state(glass, broken). }
  Company party "You" of 1 at cellar.
  Goal false.`;
const start = async (spell: string, evoker = false) => {
  const t = await Tiny.start(world, { horizon: ['elements', 'inhabitants', 'canon'],
    party: [{ name: 'Aud', raceId: 'human', classId: 'mage', ...evoker ? { traits: ['evoker'] } : { level: 5 } }] as never });
  if (evoker) { return t.perform('wait'); }
  const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(['t__party_1']);
  try {
    const own = lease.creatures[0]!;
    if (!own.base.abilities.includes(spell)) { own.state.learnedAbilities.push(spell); }
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  await t.perform('wait');
  return t;
};
const cast = (t: Tiny, spell: string) => t.perform(`loose_at(t__member_party_1,${spell},t__glass)`);
const loud = (t: Tiny) => t.world.test({ kind: 'call', name: 'exposedTo', args: ['t__cellar', 'sonic'] });
describe('sound is heard beyond its place', () => {
  it('brings the yard\'s dogs down to a sonic spell cast in the cellar, and the loft\'s owls one room nearer', async () => {
    const t = await start('thunderclap');
    expect([t.where('dogs'), t.where('owls')]).toEqual(['t__yard', 't__loft']);
    await cast(t, 'thunderclap');
    expect([t.where('dogs'), t.where('owls')]).toEqual(['t__cellar', 't__yard']);
    // And whoever stands beside them comes with them (OR-12305).
    expect(t.where('pups')).toBe('t__cellar');
    expect(JSON.stringify(t.leaf)).toContain('The sound carries.');
    // Rung and gone: the next sound is heard afresh.
    expect(loud(t)).toBe(false);
  });
  it('lets an evoker shatter the glass with a cantrip at the cost of drawing the dogs', async () => {
    const t = await start('glass_chime', true);
    await cast(t, 'glass_chime');
    expect([t.where('dogs'), t.where('owls'), t.world.one('state', 't__glass')])
      .toEqual(['t__cellar', 't__yard', 't__broken']);
  });
  it('brings them to Shatter, which harms no one: its try is thunder\'s, let loose where it is cast', async () => {
    const t = await start('shatter');
    await cast(t, 'shatter');
    expect([t.where('dogs'), t.world.one('state', 't__glass')]).toEqual(['t__cellar', 't__broken']);
  });
  it('leaves them where they were at a spell that makes no great sound', async () => {
    const t = await start('firebolt');
    await cast(t, 'firebolt');
    expect([t.where('dogs'), t.world.one('state', 't__glass')]).toEqual(['t__yard', 't__whole']);
    expect(JSON.stringify(t.leaf)).not.toContain('The sound carries.');
  });
  it('is heard alike from a sonic spell used in a fight there, which breaks what is brittle beside it', async () => {
    const t = await start('thunderclap'), c = t.campaign;
    // What the engine writes after a fight in which Thunderclap was used (Exposure.record), without the fight.
    const fought = { actor: c.playerActor ?? 'party', resolve: { kind: 'call', name: 'combat', args: [] } } as unknown as Operator;
    const used = [{ type: 'action', command: { ability: 'thunderclap' } }] as unknown as CombatEvent[];
    const after = Exposure.record(c.world, c.world, fought, used);
    expect(after.test({ kind: 'call', name: 'exposedTo', args: ['t__cellar', 'sonic'] })).toBe(true);
    expect(after.test({ kind: 'call', name: 'tried', args: ['t__glass', 'shattering'] })).toBe(true);
    c.commitWorld(after);
    await t.perform('wait');
    expect([t.where('dogs'), t.world.one('state', 't__glass'), loud(t)]).toEqual(['t__cellar', 't__broken', false]);
  });
});
