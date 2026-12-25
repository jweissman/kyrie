import { describe, expect, it } from 'bun:test';
import { HarmProbe } from '../support/harm-probe';

// A beast's body says what it is the worse for (the owner, 25 December: every kind of harm a critical use, by what a
// creature is). Three traits of Kyr's own and one species' own weakness, each a family a player could guess, each
// half again (the SRD's vulnerability): the cold-blooded and cold; what goes in a shell and acid; what hunts by ear
// and a loud sound (the SRD yrthak's own vulnerability, shared with the bat and the hollow stalker); the rat and
// poison. Beside each stands a beast of like size without the trait, which takes the same harm as it comes.
describe('a beast\'s body, and the harm it is the worse for', () => {
  const each = (kinds: string[], type: string) => kinds.map(kind => [kind, HarmProbe.struck(kind, type)]);
  const all = (kinds: string[], amount: number) => kinds.map(kind => [kind, amount]);
  it('the cold-blooded take half again of cold; the warm take it as it comes', () => {
    const cold = ['snake', 'snake/great', 'lizard', 'crocodile', 'frog', 'turtle', 'glide_lizard'];
    expect(each(cold, 'cold')).toEqual(all(cold, 15));
    expect(each(['wolf', 'rat', 'bat'], 'cold')).toEqual(all(['wolf', 'rat', 'bat'], 10));
  });
  it('what goes in a shell takes half again of acid; the centipede and the spider do not', () => {
    const shelled = ['beetle', 'turtle', 'bone_scuttler', 'mud_skimmer'];
    expect(each(shelled, 'acid')).toEqual(all(shelled, 15));
    expect(each(['centipede', 'spider', 'snake'], 'acid')).toEqual(all(['centipede', 'spider', 'snake'], 10));
  });
  it('what hunts by ear takes half again of a sound, thunder or sonic; the rat and the hound do not', () => {
    const eared = ['bat', 'yrthak', 'hollow_stalker'];
    expect(each(eared, 'sonic')).toEqual(all(eared, 15));
    expect(each(eared, 'thunder')).toEqual(all(eared, 15));
    expect(each(['rat', 'hound'], 'sonic')).toEqual(all(['rat', 'hound'], 10));
  });
  it('the rat takes half again of poison, in every breed of it; the bat does not', () => {
    const rats = ['rat', 'rat/midden', 'rat/dire', 'great_rat'];
    expect(each(rats, 'poison')).toEqual(all(rats, 15));
    expect(each(['bat', 'beetle'], 'poison')).toEqual(all(['bat', 'beetle'], 10));
  });
  it('a first-level caster\'s least spell of the kind does more than their weapon or fist to the kind it answers', () => {
    // The mage's Ray of Frost on a snake, their Acid Splash on a beetle and their Thunderclap on a bat; the cleric's
    // Toxic Spray on a midden rat: each a cantrip or a first-level spell, each on a kind the first dungeons field.
    const cases = [['ray_of_frost', 'snake', 'mage', 'wolf'], ['acid_splash', 'beetle', 'mage', 'centipede'],
      ['thunderclap', 'bat', 'mage', 'rat'], ['toxic_spray', 'rat/midden', 'cleric', 'bat']] as const;
    for (const [spell, weak, calling, neutral] of cases) {
      const on = HarmProbe.compared(spell, weak, calling), beside = HarmProbe.compared(spell, neutral, calling);
      expect([spell, on.spell > on.weapon * 1.25, on.spell > on.fist * 2]).toEqual([spell, true, true]);
      // And more than the same casts do to the like beast that is not the worse for it.
      expect([spell, on.spell > beside.spell]).toEqual([spell, true]);
    }
  });
});
