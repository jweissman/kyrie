import { describe, expect, it } from 'bun:test';
import { Pastime } from '../../support/pastime';

// Small pleasures met in a taproom after dark (OR-11379; data/generation/scenes/pastimes.json).
describe('a taproom after dark', () => {
  it('has a song behind the wall that wants a line, and keeps the one it is given', async () => {
    const p = await Pastime.met('wall-song', { night: true });
    expect(p.page).toMatch(/stops, and goes back to the first/);
    expect(await p.does('lost her button')).toMatch(/A child laughs/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/all the way to the end now. 'And the moon has lost her button.'/);
    const low = await Pastime.met('wall-song', { night: true });
    expect(await low.does('home by morning')).toMatch(/only breathing/);
    expect(await low.back()).toMatch(/'And the boats are home by morning.'/);
    const heard = await Pastime.met('wall-song', { night: true });
    await heard.does('Sit with your back');
    expect(await heard.back()).toMatch(/It is about a goat/);
  });
  it('has a hot tub that was somebody else\'s, and a beard or a crest is seen to in it', async () => {
    const said: Record<string, RegExp> = { human: /floats off you in a grey ring/, dwarf: /The beard takes longer/,
      lizardfolk: /brings another kettle/ };
    for (const ancestry of Object.keys(said)) {
      const p = await Pastime.met('copper-tub', { night: true, ancestry });
      expect(p.rows).toHaveLength(2);
      expect(await p.does('Get into the')).toMatch(said[ancestry]!);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toMatch(/We've tried sand/);
    }
  });
  it('has a miller\'s wife with a list on the beam, and whoever loses goes up on it', async () => {
    const ends = new Set<string>();
    for (const seed of ['elbow', 'candle', 'beam', 'cup', 'chalk', 'miller', 'nineteen', 'twenty']) {
      const p = await Pastime.met('strong-arm', { night: true, seed });
      const won = /chalks her own name/.test(await p.does('Put your elbow'));
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toMatch(won ? /last is the miller's wife's own/ : /Your name is twentieth on the beam/);
      ends.add(won ? 'won' : 'lost');
      if (ends.size === 2) { break; }
    }
    expect([...ends].sort()).toEqual(['lost', 'won']);
  });
  it('has a companion who makes a dog on the wall, and remembers the bird that came to it', async () => {
    const p = await Pastime.met('hand-shadows', { night: true, friend: true });
    expect(p.page).toMatch(/Tam Reed sets a light on the floor/);
    expect(await p.does('Make a heron')).toMatch(/The dog shuts its mouth/);
    expect(p.left).toEqual(Pastime.forItself);
    await p.tomorrow();
    expect(await p.does('Wait until dark')).toMatch(/It is your heron. The beak is wrong/);
  });
});
