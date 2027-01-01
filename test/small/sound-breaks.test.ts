import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Content } from '../../src/content';
import type { CreatureStore } from '../../src/creature-store';
import { FieldUse } from '../../src/campaign/field-use';
import { DeepMechanisms } from '../../src/world/deep/deep-mechanisms';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepRooms } from '../../src/world/deep/deep-rooms';

// Sound breaks what is brittle (OR-8348, OR-9692; data/rules/elements.kyr): thunder's try, `shattering`, as burning is
// fire's. A thing its author says suits the try (`Tries shattering.`) offers every sonic spell the company can cast,
// from its own row (data/rules/elements.kyr's loose_at), by the one rule: no spell is named by the thing, and no thing
// by a spell. Its author answers the try. Fire does not break it, and a company with no such spell has no row.
const vault = `
  Place keep "the keep" is settlement.
  Place vault "the vault" is room within keep.
  Company party "You" of 1 at vault.
  Thing glass "a case of thick glass" at vault {
    State sealed "A case of thick glass, leaded shut all round. A silver cup stands inside it.".
    State broken "The glass lies in pieces round a silver cup.".
    Tries shattering, burning.
  }
  Event glass_breaks at vault when tried(glass, shattering) and state(glass, sealed) "The glass rings, stars, and falls in." then { Assert state(glass, broken). }
  Goal false.`;
const cast = (t: Tiny, spell = '') => t.journey.choices().map(c => c.command)
  .filter(c => c.startsWith(`loose_at(t__member_party_1,${spell}`));
// A mage who has learned the spell; a warrior, who casts nothing.
const company = async (classId: string, spell?: string, kyr = vault) => {
  const t = await Tiny.start(kyr, { horizon: ['elements', 'belongings'],
    party: [{ name: 'Aud', raceId: 'human', classId, level: 5 }] as never });
  const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(['t__party_1']);
  try {
    const own = lease.creatures[0]!;
    if (spell && !own.base.abilities.includes(spell)) { own.state.learnedAbilities.push(spell); }
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  // A while waited: the world's rules have read what the company can cast.
  return t.perform('wait');
};
const sonic = ['bell_of_brass', 'break_the_looking_glass', 'glass_chime', 'greater_shout', 'judgment_of_the_peaks',
  'orb_of_sound', 'orb_of_sound_lesser', 'shatter', 'shatter_divine', 'shout', 'sonic_orb_lesser', 'sound_burst', 'sound_lance', 'the_iron_choir', 'thunderclap', 'thunderstorm', 'whistle_down_the_king'];
describe('sound breaks what is brittle', () => {
  it('offers every sonic spell of the catalog at a thing that suits the try, by one rule', async () => {
    const t = await company('warrior');
    const looses = t.world.related('looses').filter(r => r.args[1] === 'shattering').map(r => r.args[0]!).sort();
    expect(looses).toEqual(sonic);
    // And what burns the undead alone lets no light loose at a thing: a cure is cast at nobody's casket.
    expect(['cure', 'cure_minor', 'heal'].filter(id => FieldUse.looses(id))).toEqual([]);
  });
  it('breaks a sealed glass case by Thunderclap cast at it, from its own row', async () => {
    const t = await company('mage', 'thunderclap');
    expect(cast(t, 'thunderclap')).toEqual(['loose_at(t__member_party_1,thunderclap,t__glass)']);
    await t.perform(cast(t, 'thunderclap')[0]!);
    expect(t.world.one('state', 't__glass')).toBe('t__broken');
    expect(cast(t, 'thunderclap')).toEqual([]);
  });
  it('is unbroken by fire, and no row to one with no such spell', async () => {
    const fire = await company('mage', 'firebolt');
    expect(cast(fire, 'firebolt')).toEqual(['loose_at(t__member_party_1,firebolt,t__glass)']);
    await fire.perform(cast(fire, 'firebolt')[0]!);
    expect(fire.world.one('state', 't__glass')).toBe('t__sealed');
    expect(cast(await company('warrior'))).toEqual([]);
  });
});
// Where it is met (DR-395): a deep site's purpose says what in it sound breaks, and what that keeps until then
// (data/generation/deep/mechanisms.kyrt's brittle; DeepMechanisms). The king-barrow, the reference game's dungeon, has
// a pane of old glass in its cross-chamber that no pick has marked, a gold pin behind it; the singing halls a niche
// sung shut in the singers' store. Each as the generator writes it, in a room of its own.
const site = (art: string) => {
  const purpose = DeepPurposes.of(art)!, b = purpose.mechanisms.brittle!;
  const kept = Object.values(purpose.valuables ?? {}).flat().find(v => v.id === b.keeps)!;
  const layout = { site: 'keep', links: [], levels: [{ rooms: [{ id: 'room', role: b.role }] }] };
  const lines = DeepMechanisms.lines(layout as never, { fate: '', oldup: '', kept: DeepRooms.called(b.keeps, purpose) },
    { brittle: b });
  return { b, kept, kyr: `
  Place keep "the keep" is settlement.
  Place room "the room" is room within keep.
  Company party "You" of 1 at room.
  Kind ${kept.id} ${JSON.stringify(kept.name)} is treasure worth ${kept.worth} weighing ${kept.weight} described ${JSON.stringify(kept.text)}.
  ${lines.join('\n')}
  Goal false.` };
};
// A site's brittle thing keeps what is in it until a sonic spell is cast at it, and then gives it up.
const kept = async (art: string) => {
  const { b, kyr } = site(art), t = await company('mage', 'thunderclap', kyr);
  const take = () => t.journey.choices().map(c => c.command).filter(c => /^take_(item|pile)\(/.test(c));
  expect(Object.keys(DeepPurposes.of(art)!.roles)).toContain(b.role);
  expect(take()).toEqual([]);
  await t.perform(cast(t, 'thunderclap')[0]!);
  expect(t.world.one('state', 't__room_brittle')).toBe('t__broken');
  expect(take()).toHaveLength(1);
  await t.perform(take()[0]!);
  expect(t.world.test({ kind: 'call', name: 'at', args: ['t__room_brittle_kept', 't__room'] })).toBe(false);
};
describe('what sound breaks in a deep site', () => {
  // Each named in full: a met scenario names its test word for word (scripts/haystack.ts).
  it('keeps what is in it until a sonic spell is cast at it, and then gives it up: bone', () => kept('bone'));
  it('keeps what is in it until a sonic spell is cast at it, and then gives it up: stone', () => kept('stone'));
  it('is no row to a company that casts no sonic spell: the pane stays in its slab', async () => {
    const t = await company('warrior', undefined, site('bone').kyr);
    expect(t.journey.choices().map(c => c.command).filter(c => /brittle/.test(c))).toEqual([]);
    expect(t.world.one('state', 't__room_brittle')).toBe('t__sealed');
  });
});
// Shatter (the SRD's, Sor/Wiz 2), the spell made for it: it harms no one, and tries thunder's verb on what it is cast
// at (`Try shattering on it.`), so the pane breaks to it as to any sonic spell. That it is heard as they are is
// test/small/sound-carries'.
describe('Shatter', () => {
  it('is a second-level evocation that harms no one, and breaks the pane it is cast at', async () => {
    const t = await company('mage', 'shatter', site('bone').kyr);
    const shatter = Content.abilities.find(a => a.id === 'shatter')!;
    expect([shatter.spell, shatter.effects.map(e => e.kind)]).toEqual([
      { subschool: 'sound', tradition: 'arcane', level: 2, range: 'close',
        school: 'evocation', descriptors: ['sonic'], instantaneous: true },
      ['try']]);
    expect(cast(t, 'shatter')).toEqual(['loose_at(t__member_party_1,shatter,t__room_brittle)']);
    await t.perform(cast(t, 'shatter')[0]!);
    expect(t.world.one('state', 't__room_brittle')).toBe('t__broken');
  });
});
