import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { Processes } from '../src/process';
import { HonestPlayer } from './support/honest-player';

// The small stories a generated element may have (data/generation/wild/chains.kyrt; OR-10375), each staged in a tiny
// world on somebody by some water and played to its end, where it is found: what was done is there to see after.
class Picayune {
  // What a story gives that is not food or coin is of the belongings' rules (the oil of the lamp in the peat's hut).
  static readonly horizon: Record<string, string[]> = { 'peat-man': ['belongings'] };
  private static readonly news = `Entity howe: fact "A king's howe is opened.".
  Observe howe_heard near fisher as hearsay when been(party, road) and not knows(party, howe)
    "'They have opened a king's howe,' says Abel." teaches howe.`;
  // news: something else its keeper would tell whoever they have met, unasked (word.kyrt's volunteered).
  static start(situation: string, roles = 'keeper bound to fisher. water bound to shore.', seed = 'picayune',
    news = false): Promise<Tiny> {
    return Tiny.start(`Place shore "the lakeside" is room outdoors.
  Place hut "the hut" is room outdoors.
  Passage shore_way "the shore path" is path between shore and hut taking 5 minutes.
  Person fisher "Abel" at hut { Role "a fisher". Peaceable. }
  Stage story "a small story" of ${situation} at hut { ${roles} }
  Place road "the road" is room outdoors.
  Person seller "Nell" at road { Role "a fishwife". Peaceable. }
  Passage shore_road "the road" is path between shore and road taking 5 minutes.
  Company party "You" of 1 at hut.
  ${news ? this.news : ''}
  Initially Set quantity(party, gold) to 5.`, { horizon: this.horizon[situation] ?? [], seed });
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
  it('has a dead man under a sack, told as a stranger: the trench filled in, and the lamp kept from then on', async () => {
    const t = await Picayune.start('peat-man', 'keeper bound to fisher.');
    expect(t.journey.seen()).toContain('a sack lies over one end');
    expect(t.journey.offers('Lift the sack')).toBe(false);
    await t.play('Talk to Abel', 'Ask Abel about the lamp', 'Lift the sack');
    expect(t.journey.latest).toContain('never cut before');
    await t.play('Tell Abel this man died long before their father');
    expect(t.journey.seen()).toContain('trench behind the hut is filled in');
    expect(t.journey.seen()).toContain('A lamp burns in the window');
  });
  it('or called the father: a stone over him, and the window dark', async () => {
    const t = await Picayune.start('peat-man', 'keeper bound to fisher.');
    await t.play('Talk to Abel', 'Ask Abel about the lamp', 'Lift the sack', 'Tell Abel it is their father');
    expect(t.journey.seen()).toContain('It says FATHER');
    expect(t.journey.seen()).not.toContain('A lamp burns');
    expect(t.journey.offers('Tell Abel this man died')).toBe(false);
  });
  it('or covered again with nothing said, and the peat cut elsewhere', async () => {
    const t = await Picayune.start('peat-man', 'keeper bound to fisher.');
    await t.play('Talk to Abel', 'Ask Abel about the lamp', 'Lift the sack', 'Lay the sack back');
    expect(t.journey.seen()).toContain('A new trench is cut');
    expect(t.journey.offers('Lift the sack')).toBe(false);
  });
  it('has a heifer let out of the pound for her fine, and the girl gone home with her', async () => {
    const t = await Picayune.start('pound-heifer', 'keeper bound to fisher.');
    expect(t.journey.offers('Pay the heifer')).toBe(false);
    await t.play('Talk to the girl', 'Ask the girl about the heifer', 'Pay the heifer');
    expect(t.journey.seen()).toContain('The gate is tied back');
    expect(t.journey.offers('Talk to the girl')).toBe(false);
  });
  it('or by night, with its keeper asleep: a chain on the gate from then on, and the fine dearer', async () => {
    const t = await Picayune.start('pound-heifer', 'keeper bound to fisher.');
    await t.play('Talk to the girl', 'Ask the girl about the heifer');
    expect(t.journey.offers('Lift the gate')).toBe(false);
    await t.play('==day 1 22:00');
    expect(t.journey.seen()).toContain('Abel is asleep');
    expect(t.journey.offers('Ask Abel to forgive')).toBe(false);
    await t.play('Lift the gate', '==day 2 08:00');
    expect(t.journey.seen()).toContain('a new chain');
    await t.play('Talk to Abel', 'Ask Abel about the chain');
    expect(t.journey.latest).toContain('six coins now');
  });
  // By day, with her keeper asked and set against it, the aim had no step at all, and the gold went off to another's.
  it('and once he has refused to forgive her, the night is waited for beside her pound', async () => {
    const t = await Picayune.start('pound-heifer', 'keeper bound to fisher.', 'c'), wait = 'Sit up with the girl until Abel';
    await t.play('Talk to the girl', 'Ask the girl about the heifer');
    expect(t.journey.offers(wait)).toBe(false);
    await t.play('Ask Abel to forgive');
    expect(t.journey.latest).toContain('what is the wall for');
    await t.play(wait);
    expect([t.journey.offers('Lift the gate'), t.journey.offers(wait)]).toEqual([true, false]);
  });
  // OR-8127: near, somebody of the town, is told how it ended, as it did and once, and nothing till then.
  it('is told of to somebody of the town as it ended, and not before', async () => {
    const both = 'keeper bound to fisher. water bound to shore. near bound to seller.';
    const one = 'keeper bound to fisher. near bound to seller.', rim = ['Ask Abel why the yard', 'Look over the toll-dish'];
    const peat = ['Ask Abel about the lamp', 'Lift the sack'];
    for (const [of, roles, acts, tell, says] of [
      ['lent-lamp', both, ['Ask Abel about the empty ring', 'To the lakeside', 'Dive for the lamp', 'To the hut',
        'Hang the lamp'], 'the lamp is hung', 'steered home by that lamp'],
      ['cats-bell', both, ['Ask Abel about the cat', 'To the lakeside', 'Feel along the shallows', 'To the hut',
        'Give Abel the bell'], 'the bell is found', 'every prayer'],
      ['crossed-lines', both, ['Ask Abel about the fishing', 'To the lakeside', 'Cut the other boat', 'To the hut'],
        'the other boat is gone', 'one boat sets the price'],
      ['toll-dish', one, [...rim, 'Show Abel the second rim'], 'the second rim is off', 'sell Abel\'s flour again'],
      ['toll-dish', one, [...rim, 'Tell Abel the dish is fair'], 'the dish is fair', 'What did Abel pay you'],
      ['peat-man', one, [...peat, 'Tell Abel this man'], 'the man in the peat is a stranger', 'two to pray for'],
      ['peat-man', one, [...peat, 'Tell Abel it is their father'], 'the father is found', 'What did he look like'],
      ['peat-man', one, [...peat, 'Lay the sack back'], undefined, ''],
      ['pound-heifer', one, ['Talk to the girl', 'Ask the girl about the heifer', 'Pay the heifer'],
        'the heifer is out', 'do not tell me']] as const) {
      const t = await Picayune.start(of, roles), told = () => t.journey.offers('Tell Nell');
      await t.play('To the lakeside', 'To the road', 'Talk to Nell');
      expect([of, told()]).toEqual([of, false]);
      await t.play('To the lakeside', 'To the hut', 'Talk to Abel', ...acts, 'To the lakeside', 'To the road', 'Talk to Nell');
      expect([of, told()]).toEqual([of, !!tell]);
      if (!tell) { continue; }
      await t.play(`Tell Nell ${tell}`);
      expect(t.journey.latest).toContain(says);
      expect([of, told()]).toEqual([of, false]);
    }
  });
  // OR-10481: each an undertaking by the same object, with nothing said of it but its walking away.
  it('is held as an aim when walked away from once told of, and is there to come back to', async () => {
    const both = 'keeper bound to fisher. water bound to shore.';
    for (const [of, roles, asked, left, back] of [
      ['lent-lamp', both, 'Ask Abel about the empty ring', 'The ring over Abel\'s door still hangs empty.', undefined],
      ['cats-bell', both, 'Ask Abel about the cat', 'Abel\'s old cat still goes without its bell.', undefined],
      ['crossed-lines', both, 'Ask Abel about the fishing', 'Abel still waits for word of the fishing lines.', undefined],
      ['toll-dish', 'keeper bound to fisher.', 'Ask Abel why the yard is empty', 'Abel\'s wheel still stands idle.',
        'Look over the toll-dish'],
      ['peat-man', 'keeper bound to fisher.', 'Ask Abel about the lamp', 'Abel still does not know who lies in the peat.',
        'Lift the sack'],
      ['pound-heifer', 'keeper bound to fisher.', 'Ask the girl about the heifer',
        'The girl still waits by the pound for her heifer.', 'Talk to the girl']] as const) {
      const t = await Picayune.start(of, roles), aims = () => t.screen.aims?.map(a => a.text) ?? [];
      await t.play('To the lakeside', 'To the road');
      expect([of, aims()]).toEqual([of, []]);
      await t.play('To the lakeside', 'To the hut', 'Talk to Abel', asked, 'To the lakeside', 'To the road');
      expect([of, aims()]).toEqual([of, [left]]);
      await t.session.command({ key: `follow:${t.screen.aims![0]!.id}` });
      await t.play('To the lakeside');
      if (back) { await t.play('To the hut', back); } else { expect(t.gold.length).toBeGreaterThan(0); }
      expect([of, Processes.situations(t.campaign)[0]!.phase]).toEqual([of, 'left']);
    }
  });
});

// The mill, the pinfold and the gates of the great house by the first village (OR-14162): one story's end is read in
// the next, by people who know one another.
describe('the stories beside the first village', () => {
  it('have a heifer let out on the word of whoever left the gates open, and seen at the mill from then on', async () => {
    const t = await Picayune.start('pound-heifer', 'keeper bound to fisher. porter bound to seller. miller bound to seller. mill bound to road.');
    await t.play('Talk to the girl', 'Ask the girl about the heifer', 'Ask the girl whose oats', 'To the lakeside');
    expect(t.screen.aims?.map(a => a.text)).toContain('Ask at Undley House how a heifer came in at the gates.');
    await t.play('To the road', 'Talk to Nell', 'Ask Nell how a heifer came in');
    expect(t.journey.latest).toContain('I wanted to see who would come');
    await t.play('To the lakeside', 'To the hut', 'Say that the gates were left open');
    expect(t.journey.latest).toContain('She was let in');
    await t.play('To the lakeside', 'To the road');
    expect(t.journey.seen()).toContain('A red heifer stands up to her knees in the race');
  });
  it('have a mill\'s dish put right by a line written at the gates, and the mill good for the heifer after', async () => {
    const t = await Picayune.start('toll-dish', 'keeper bound to fisher. porter bound to seller.');
    await t.play('Talk to Abel', 'Ask Abel why the yard is empty', 'Look over the toll-dish', 'Ask Abel whose mark',
      'To the lakeside', 'To the road', 'Talk to Nell', 'Ask Nell about the mark');
    expect(t.journey.latest).toContain('There is no line under it');
    await t.play('To the lakeside', 'To the hut', 'Tell Abel that the levy is over');
    expect(t.journey.latest).toContain('Every spring');
    expect(t.journey.holds('grateful', 'fisher', 'party')).toBe(true);
  });
  // Come to for the girl, a led life had met the pinder, and been led away with her unspoken to.
  it('lead whoever has met the pinder on to the girl, and then to her heifer', async () => {
    const t = await Picayune.start('pound-heifer', 'keeper bound to fisher.');
    await t.play('Talk to Abel');
    expect(t.screen.aims?.map(a => a.text)).toEqual(['Ask the girl about her heifer.']);
    await t.play('Ask the girl about the heifer');
    expect(t.screen.aims?.map(a => a.text)).toEqual(['Get the girl\'s heifer out of the pound.']);
  });
});

// OR-14233: the company back at a story's own place has the act it waits on for its first row, never a resolve to see
// about where it stands; and whoever waits on the last word of it tells no other news till that is said.
describe('a picayune come back to', () => {
  const k = 'keeper bound to fisher.', both = `${k} water bound to shore.`;
  const gates = `${k} porter bound to seller.`, mill = `${gates} miller bound to seller. mill bound to road.`;
  const back = ['To the lakeside', 'To the hut'];
  // Each: the story, its roles, what is asked, what is done out of its place, the first row back, and what answers it.
  const all: [string, string, string[], string[], string, string?][] = [
    ['lent-lamp', both, ['Ask Abel about the empty ring'], ['Dive for the lamp'], 'Hang the lamp in the ring over the door'],
    ['cats-bell', both, ['Ask Abel about the cat'], ['Feel along the shallows'], 'Give Abel the bell'],
    ['crossed-lines', both, ['Ask Abel about the fishing'], ['Cut the other boat'], 'Talk to Abel', 'Tell Abel the lines are cut'],
    ['toll-dish', k, ['Ask Abel why the yard is empty'], [], 'Look over the toll-dish'],
    ['toll-dish', gates, ['Ask Abel why the yard is empty', 'Look over the toll-dish', 'Ask Abel whose mark'],
      ['To the road', 'Talk to Nell', 'Ask Nell about the mark'], 'Talk to Abel', 'Tell Abel that the levy is over'],
    ['peat-man', k, ['Ask Abel about the lamp'], [], 'Lift the sack off the trench'],
    ['peat-man', k, ['Ask Abel about the lamp', 'Lift the sack'], [], 'Talk to Abel', 'Tell Abel it is their father'],
    ['pound-heifer', mill, ['Ask the girl about the heifer', 'Ask the girl whose oats'],
      ['To the road', 'Talk to Nell', 'Ask Nell how a heifer came in'], 'Say that the gates were left open'],
    ['false-tokens', k, ['Ask Abel what the market'], [], 'Rake ash over the tokens while the market\'s man looks at the road']];
  it('has the act it waits on for its first row, and no other news before it', async () => {
    for (const [of, roles, asked, done, first, says] of all) {
      const t = await Picayune.start(of, roles, 'picayune', true), rows = () => t.glance.acts.map(a => a.label);
      await t.play(of === 'pound-heifer' ? 'Talk to the girl' : 'Talk to Abel', ...asked, 'To the lakeside', 'To the road');
      t.follow();
      await t.play('To the lakeside', ...done, ...done[0]?.startsWith('To the road') ? back : ['To the hut']);
      t.follow();
      expect([of, rows()[0]]).toEqual([of, expect.stringContaining(first)]);
      expect([of, rows().filter(r => r.includes('see about the hut'))]).toEqual([of, []]);
      const waits = says ?? (/^(Hang|Give|Say)/.test(first) ? first : undefined);
      expect([of, first, t.journey.latest.includes('king\'s howe')]).toEqual([of, first, !waits]);
      if (waits) { await t.play(...says ? ['Talk to Abel'] : [], waits, 'To the lakeside', 'To the hut'); }
      expect([of, t.journey.holds('knows', 'party', 'howe')]).toEqual([of, true]);
    }
  });
});

// OR-11113: told of it, the page has what is wanted next as an aim, before anything of elsewhere, and whoever keeps to
// the page brings it to an end: down to the water and back again, where a life had been led off to the town.
describe('a picayune kept to by the page alone', () => {
  it('is brought to its end, there and back', async () => {
    const both = 'keeper bound to fisher. water bound to shore.';
    for (const [of, roles, asked, next, over] of [
      ['lent-lamp', both, 'Ask Abel about the empty ring', 'look for the lamp in the water', 'the lamp burns green'],
      ['cats-bell', both, 'Ask Abel about the cat', 'look for the bell in the shallows', 'wears a brass bell'],
      ['crossed-lines', both, 'Ask Abel about the fishing', 'settle the two boats', '']] as const) {
      const t = await Picayune.start(of, roles);
      await t.play('Talk to Abel', asked);
      expect([of, t.glance.acts[0]!.label]).toEqual([of, expect.stringMatching(new RegExp(`^(Resolve|Set out) to ${next}`))]);
      const life = new HonestPlayer(t.session), done = () => Processes.situations(t.campaign)[0]!.phase === 'done';
      for (let i = 0; i < 12 && !done(); i++) { await life.step(); }
      expect([of, done()]).toEqual([of, true]);
      if (over) { expect(t.journey.seen()).toContain(over); }
    }
  });
});
