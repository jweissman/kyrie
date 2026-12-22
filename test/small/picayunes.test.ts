import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The small stories a generated element may have (data/generation/wild/chains.kyrt; OR-10375), each staged in a tiny
// world on somebody by some water and played to its end, where it is found: what was done is there to see after.
class Picayune {
  static start(situation: string, roles = 'keeper bound to fisher. water bound to shore.'): Promise<Tiny> {
    return Tiny.start(`Place shore "the lakeside" is room at 0, 0 outdoors.
  Place hut "the hut" is room at 1, 0 outdoors.
  Passage shore_way "the shore path" is path between shore and hut taking 5 minutes.
  Person fisher "Abel" at hut { Role "a fisher". Peaceable. }
  Stage story "a small story" of ${situation} at hut { ${roles} }
  Company party "You" of 1 at hut.`, { horizon: [], seed: 'picayune' });
  }
}

describe('a picayune', () => {
  it('has a lamp dived for and hung, and lit from then on', async () => {
    const t = await Picayune.start('lent-lamp');
    expect(t.journey.seen()).toContain('with nothing in it');
    await t.play('Talk to Abel', 'Ask Abel about the empty ring', 'To the lakeside', 'Dive for the lamp', 'To the hut',
      'Hang the lamp');
    expect(t.journey.seen()).toContain('the lamp burns green');
    expect(t.journey.seen()).not.toContain('with nothing in it');
  });
  it('has a cat\'s bell found and given, and worn from then on', async () => {
    const t = await Picayune.start('cats-bell');
    expect(t.journey.seen()).toContain('band of worn fur');
    await t.play('Talk to Abel', 'Ask Abel about the cat', 'To the lakeside', 'Feel along the shallows',
      'To the hut', 'Give Abel the bell');
    expect(t.journey.latest).toContain('It was the bell');
    expect(t.journey.seen()).toContain('wears a brass bell');
  });
  it('has crossed lines parted by a stake, which stands from then on', async () => {
    const t = await Picayune.start('crossed-lines');
    await t.play('Talk to Abel', 'Ask Abel about the fishing', 'To the lakeside');
    expect(t.journey.offers('Drive a stake')).toBe(false);
    await t.play('Talk to the woman in the other boat', 'Ask the woman in the other boat about the lines',
      'Drive a stake');
    expect(t.journey.seen()).toContain('A stake stands in the shallows');
    expect(t.journey.offers('Cut the other boat')).toBe(false);
    await t.play('To the hut', 'Talk to Abel', 'Tell Abel about the stake');
    expect(t.journey.latest).toContain('I was too angry');
  });
  it('or cut, and the other boat gone from then on', async () => {
    const t = await Picayune.start('crossed-lines');
    await t.play('Talk to Abel', 'Ask Abel about the fishing', 'To the lakeside', 'Cut the other boat');
    expect(t.journey.seen()).toContain('One line of floats');
    expect(t.journey.offers('Talk to the woman')).toBe(false);
    await t.play('To the hut', 'Talk to Abel', 'Tell Abel the lines are cut');
    expect(t.journey.latest).toContain('two children');
  });
  it('has a toll-dish looked over and its second rim shown, and the carts back from then on', async () => {
    const t = await Picayune.start('toll-dish', 'keeper bound to fisher.');
    expect(t.journey.seen()).toContain('grass has come up in the yard');
    expect(t.journey.offers('Look over the toll-dish')).toBe(false);
    await t.play('Talk to Abel', 'Ask Abel why the yard is empty', 'Look over the toll-dish');
    expect(t.journey.latest).toContain('a second rim');
    await t.play('Show Abel the second rim');
    expect(t.journey.latest).toContain('files the rim off');
    expect(t.journey.seen()).toContain('a cart has come into the yard');
    expect(t.journey.seen()).not.toContain('grass has come up');
  });
  it('or called fair, and the yard empty from then on', async () => {
    const t = await Picayune.start('toll-dish', 'keeper bound to fisher.');
    await t.play('Talk to Abel', 'Ask Abel why the yard is empty', 'Look over the toll-dish',
      'Tell Abel the dish is fair');
    expect(t.journey.latest).toContain('four coins');
    expect(t.journey.seen()).toContain('FULL MEASURE');
    expect(t.journey.offers('Show Abel the second rim')).toBe(false);
  });
});
