import { describe, expect, it } from 'bun:test';
import { Pastime } from '../../support/pastime';

// Small pleasures met in a taproom by day (OR-11379; data/generation/scenes/pastimes.json), each done for its own sake
// and found as it was left by whoever comes back.
describe('a taproom by day', () => {
  it('has a cat that chooses a lap, and keeps the place', async () => {
    const p = await Pastime.met('lap-cat');
    expect(p.page).toMatch(/grey cat .* stops in front of you/);
    expect(await p.does('Let the cat')).toMatch(/Your leg goes dead/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/cat is in your place .* moves along/);
    const cat = await Pastime.met('lap-cat', { ancestry: 'catfolk' });
    expect(cat.rows).not.toContain('Let the cat get into your lap');
    expect(await cat.does('Sit down by the cat')).toMatch(/studies your ears/);
    expect(await cat.back()).toMatch(/has left you the other/);
  });
  it('has an old man who plays one move a day, and goes to bed on it', async () => {
    const p = await Pastime.met('bean-draughts');
    expect(await p.does('Take the bean')).toMatch(/Come back tomorrow/);
    expect(await p.back()).toBe('');
    expect(await p.tomorrow()).toMatch(/I thought of it in bed/);
    expect(p.rows).toEqual(['Jump three of his beans, one after another']);
    expect(await p.does('Jump three')).toMatch(/at four this morning/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/points at you/);
  });
  it('has a guest book, and a line written in it is answered', async () => {
    const p = await Pastime.met('guest-book');
    expect(p.page).toMatch(/Owl bad/);
    expect(await p.does('Read back')).toMatch(/Nine people have written about the owl/);
    await p.does('liked the owl');
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toBe('');
    expect(await p.tomorrow()).toMatch(/Under your line about the owl .* 'Traitors'/);
  });
  it('has a woman who draws faces, and she draws a calling as she sees it', async () => {
    const said: Record<string, RegExp> = { warrior: /split knuckle/, mage: /gets the ink exactly/,
      thief: /draws the door as well/, cleric: /What are you listening to/ };
    for (const calling of Object.keys(said)) {
      const p = await Pastime.met('limner', { calling });
      expect(p.rows).toHaveLength(2);
      // Whom they would sit for is said on the row: a second look at the page tells no more of her (OR-12906).
      expect(p.rows.every(row => /the woman with the charcoal/.test(row))).toBe(true);
      expect(await p.does('Sit')).toMatch(said[calling]!);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toMatch(/pinned up by the stairs, between a bishop and a prize pig/);
    }
  });
});
