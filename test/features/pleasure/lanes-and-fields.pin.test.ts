import { describe, expect, it } from 'bun:test';
import { Pastime } from '../../support/pastime';

// Small pleasures met by day in the home fields and the lanes behind a town, or stopping on a road (OR-11379;
// data/generation/scenes/pastimes.json).
const outdoors = true;
describe('the lanes and the fields by day', () => {
  it('has a wall down beside it, and the stone put into it stays there', async () => {
    const p = await Pastime.met('gap-in-the-wall', { outdoors });
    expect(await p.does('Find him a long stone')).toMatch(/like a door shutting/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/You would know your stone in the dark/);
    const dwarf = await Pastime.met('gap-in-the-wall', { outdoors, ancestry: 'dwarf' });
    expect(await dwarf.does('Put your hand on the right stone')).toMatch(/takes off his hat, and watches/);
    const middle = await Pastime.met('gap-in-the-wall', { outdoors });
    await middle.does('Pack the middle');
    expect(await middle.back()).toMatch(/A wren goes into the middle of the field wall/);
  });
  it('has a red cow who wants milking, and she is milked however it goes', async () => {
    const ends = new Set<string>();
    for (const seed of ['pail', 'gate', 'sling', 'udder', 'lid', 'hair', 'song', 'drum']) {
      const p = await Pastime.met('red-cow', { outdoors, seed }), told = await p.does('Milk the red cow');
      expect(told).toMatch(/The pail rings|will have to learn the song/);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toMatch(/walks along the hedge beside you/);
      ends.add(/The pail rings/.test(told) ? 'milked' : 'sung to');
      if (ends.size === 2) { break; }
    }
    expect([...ends].sort()).toEqual(['milked', 'sung to']);
  });
  it('has nine ducklings to be got across it, and nine on the pond after', async () => {
    const p = await Pastime.met('nine-ducklings', { outdoors });
    expect(await p.does('Stand in front of the cart')).toMatch(/it shouts at you/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/nine ducklings on the pond. You count them twice/);
    const hat = await Pastime.met('nine-ducklings', { outdoors });
    expect(await hat.does('in your hat')).toMatch(/They will not stay in the hat/);
    expect(await hat.back()).toMatch(/The duck sees your hat/);
    const by = await Pastime.met('nine-ducklings', { outdoors });
    await by.back();
    expect(by.rows).toEqual([]);
  });
  it('has a hay barn with room in it, and a hen who wants a boot', async () => {
    const p = await Pastime.met('hay-barn', { outdoors });
    expect(await p.does('Take your boots off')).toMatch(/holding your other boot for the dog/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/five eggs under her, and that it was your idea/);
    const boots = await Pastime.met('hay-barn', { outdoors });
    expect(await boots.does('Lie down in the hay')).toMatch(/warm egg in the top of your left boot/);
    expect(await boots.back()).toMatch(/looking at your boots/);
  });
  it('has a hedge with something in it in every season', async () => {
    const said: [string, RegExp][] = [['Eat wild garlic', /flat place on the bank/],
      ['look for strawberries', /flat place on the bank/], ['Eat blackberries', /as high as your arm goes/],
      ['Squeeze the rosehips', /as high as your arm goes/]];
    for (const [i, [row, after]] of said.entries()) {
      const p = await Pastime.met('hedge-side', { outdoors, season: i + 1 });
      expect(p.rows).toHaveLength(2);
      await p.does(row);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toMatch(after);
    }
    const left = await Pastime.met('hedge-side', { outdoors, season: 3 });
    await left.does('Leave a leafful');
    expect(await left.back()).toMatch(/three hazelnuts on it, and a blue button/);
  });
  it('has a brown dog who goes along as far as the last gate', async () => {
    const p = await Pastime.met('brown-dog', { outdoors });
    expect(await p.does('about your day')).toMatch(/It is a good listener/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/comes along on your left, where it was before/);
    const stick = await Pastime.met('brown-dog', { outdoors });
    await stick.does('Throw a stick');
    expect(await stick.back()).toMatch(/It is the same stick/);
  });
  it('has a gate to be raced to with a companion, who does not forget who won', async () => {
    const said: [string, RegExp][] = [['Run after Tam', /'Mine,' says Tam Reed/],
      ['Cut across', /looks at the corner of the field, and looks at you/], ['Walk, and let', /with great dignity/]];
    for (const [row, after] of said) {
      const p = await Pastime.met('first-to-the-gate', { outdoors, friend: true });
      expect(p.page).toMatch(/'See that gate\?' says Tam Reed/);
      await p.does(row);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toMatch(after);
    }
  });
});
