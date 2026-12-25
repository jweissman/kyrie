import { describe, expect, it } from 'bun:test';
import { Pastime } from '../../support/pastime';

// Small pleasures met on a town's green, by day and after dark (OR-11379; data/generation/scenes/pastimes.json).
const outdoors = true, night = true;
describe('a town\'s green', () => {
  it('has a baker short of a hand, and bakes tomorrow what was made for her today', async () => {
    const p = await Pastime.met('first-loaf', { outdoors });
    expect(p.page).toMatch(/Make that into something/);
    expect(await p.does('Give the dough a snout')).toMatch(/You give it currants/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/nine hedgehogs on the baker's board/);
    const late = await Pastime.met('first-loaf', { outdoors });
    await late.does('Wait until noon|Wait an hour', 'Wait an hour', 'Wait an hour', 'Wait an hour');
    expect(late.rows).toEqual([]);
  });
  it('has a barber who has never been beaten by a head', async () => {
    const said: Record<string, [RegExp, RegExp]> = {
      human: [/his sister's goose/, /pleased with the back of your head/],
      catfolk: [/heap of fur/, /nest is the colour of your fur/], birdfolk: [/may keep it/, /long feather in his hat/],
      lizardfolk: [/who hasn't bled/, /drawn you on the label/] };
    for (const ancestry of Object.keys(said)) {
      const p = await Pastime.met('barbers-chair', { outdoors, ancestry });
      expect(p.rows).toHaveLength(1);
      expect(await p.does('Sit down')).toMatch(said[ancestry]![0]);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.back()).toMatch(said[ancestry]![1]);
    }
  });
  it('has a wedding going by, once, with barley for everybody', async () => {
    const p = await Pastime.met('wedding-barley', { outdoors });
    expect(p.page).toMatch(/does not ask who you are/);
    expect(await p.does('Hold a ribbon')).toMatch(/They have to kiss to get by/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.tomorrow()).toMatch(/He thinks about it. 'You can.'/);
    const by = await Pastime.met('wedding-barley', { outdoors });
    await by.back();
    expect(by.rows).toEqual([]);
    expect(await by.tomorrow()).toMatch(/barley all over the green/);
  });
  it('has a wolf behind a pig, and somebody in a coat like yours ever after', async () => {
    const p = await Pastime.met('puppet-wolf', { outdoors });
    expect(await p.does('Shout with the children')).toMatch(/telling lies/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.back()).toMatch(/a coat like yours/);
    const wolf = await Pastime.met('puppet-wolf', { outdoors });
    expect(await wolf.does('Howl')).toMatch(/the wolf .* bows to you/);
    expect(await wolf.back()).toMatch(/keep well back from you/);
  });
  it('has a feast with a place at it, and knows the guest in the morning', async () => {
    const said: [string, RegExp, RegExp][] = [['Take the jug', /everybody wants you to try theirs/, /her plum one/],
      ['Sit by the oldest', /She calls you Tam/, /'Tam!' an old woman calls to you/],
      ['Get up when', /will not let you stop/, /four steps of the dance/]];
    for (const [row, told, after] of said) {
      const p = await Pastime.met('long-table', { outdoors, night });
      expect(p.page).toMatch(/a man moves up to make room for you/);
      expect(await p.does(row)).toMatch(told);
      expect(p.left).toEqual(Pastime.forItself);
      expect(await p.tomorrow()).toMatch(after);
    }
  });
  it('has a spyglass on three legs, and a star that wants a name', async () => {
    const p = await Pastime.met('star-glass', { outdoors, night });
    expect(await p.does('Look through')).toMatch(/It is two stars/);
    expect(p.rows).toEqual(['Name the small star after your mother', 'Name the small star the Frying Pan']);
    expect(await p.does('Frying Pan')).toMatch(/There's the handle/);
    expect(p.left).toEqual(Pastime.forItself);
    expect(await p.tomorrow()).toMatch(/can show you the Frying Pan/);
  });
});
