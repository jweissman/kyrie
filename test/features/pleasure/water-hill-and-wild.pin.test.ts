import { describe, expect, it } from 'bun:test';
import { Pastime } from '../../support/pastime';

// Small pleasures met by the water, on a height and in the wild country (OR-11379;
// data/generation/scenes/pastimes.json).
const outdoors = true, night = true;
describe('the water, the hill and the wild', () => {
  it('has a girl skimming stones, who has been at it ever since', async () => {
    const p = await Pastime.met('skimming-stones', { outdoors });
    expect(await p.does('Skim a flat')).toMatch(/'Seven,' says the girl/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/'Eight,' says the small girl .* as soon as she sees you/);
    const rock = await Pastime.met('skimming-stones', { outdoors });
    expect(await rock.does('Drop the biggest')).toMatch(/a cow falling into a well/);
    expect(await rock.back()).toMatch(/keeping a rock for you/);
  });
  it('has three boys at the end of a jetty who want somebody to go first', async () => {
    const p = await Pastime.met('cold-swim', { outdoors, season: 2 });
    expect(await p.does('jump in')).toMatch(/All three of them jump in on top of you/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/Do the shout again/);
    const cat = await Pastime.met('cold-swim', { outdoors, season: 2, ancestry: 'catfolk' });
    expect(cat.rows).toEqual(['Sit on their shirts, and say they will never do it']);
    expect((await Pastime.met('cold-swim', { outdoors, season: 4 })).rows).toEqual([]);
  });
  it('has a hill across the valley, and somebody on it who answers', async () => {
    const p = await Pastime.met('hill-echo', { outdoors });
    expect(await p.does('Shout your name')).toMatch(/shouts 'Huw!'/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/A speck on the other hill is waving its hat/);
    const rude = await Pastime.met('hill-echo', { outdoors });
    expect(await rude.does('the rudest thing')).toMatch(/says something worse/);
    expect(await rude.back()).toMatch(/He has been working on it/);
  });
  it('has a storm far enough off to be watched from one end to the other', async () => {
    const p = await Pastime.met('far-storm', { outdoors });
    expect(await p.does('Sit down and watch')).toMatch(/You count forty/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/bright water across the low country/);
    const gone = await Pastime.met('far-storm', { outdoors });
    expect(await gone.tomorrow()).toBe('');
    expect(gone.rows).toEqual([]);
  });
  it('has a heap where every stone is for somebody, and keeps the one set down', async () => {
    const p = await Pastime.met('stone-for-somebody', { outdoors });
    expect(await p.does('and say the name')).toMatch(/It sounds the same as it did/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/set a small white stone against yours/);
  });
  it('has fireflies that learn who stood among them, and answer a small light', async () => {
    const p = await Pastime.met('fireflies', { outdoors, night, season: 2 });
    expect(p.rows).toEqual(['Stand still among the fireflies']);
    expect(await p.does('Stand still')).toMatch(/It lights your cuff/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/do not go dark when you walk in/);
    const mage = await Pastime.met('fireflies', { outdoors, night, season: 2, calling: 'mage' });
    expect(await mage.does('Make a light of your own')).toMatch(/they think about it/);
    expect(await mage.back()).toMatch(/lights at once as you walk in/);
  });
});
