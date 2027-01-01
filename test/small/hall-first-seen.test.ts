import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { FigurePlayed } from '../../web/arenas/figure/figure-played';
import { HallLights } from '../../web/arenas/hall/hall-lights';

// Whoever plays is in the hall, in the round, from the first that is seen of it (OR-14311).
describe('who is drawn in the round first', () => {
  // A card that has whatever it is asked for, at once.
  const card = new Proxy({}, { get: (_, name) => name === 'isContextLost' ? (): boolean => false
    : name === 'getAttribLocation' ? (): number => 0 : (): object => ({}) }) as WebGL2RenderingContext;
  const wait = async (): Promise<unknown> => Promise.resolve();
  const of = (body: string): Parameters<FigurePlayed['draws']>[0] =>
    ({ body: { of: body, facing: 0, gone: 0, pace: 0 } });
  test('is whoever plays, alone; the others who may be there come after, and nobody else is made', async () => {
    const played = new FigurePlayed(card, ['mage', 'rat']), shown: boolean[] = [];
    await played.ahead(wait, drawn => { drawn(); });
    shown.push(played.draws(of('mage')), played.draws(of('rat')));
    for (let i = 0; i < 100 && !played.draws(of('rat')); i++) { await wait(); }
    expect([...shown, played.draws(of('rat')), played.draws(of('warrior'))]).toEqual([true, false, true, false]);
  });
});
describe('the hall before its lights', () => {
  const had = globalThis.document;
  const made = { createElement: (): object => ({ setAttribute: wait }) };
  beforeAll(() => { Object.assign(globalThis, { document: made }); });
  afterAll(() => { Object.assign(globalThis, { document: had }); });
  const wait = (): void => { /* Nothing is kept of it. */ };
  const lights = (ready: () => Promise<boolean>): HallLights => {
    let on = false;
    return new HallLights({ ready, on: () => on, turns: () => { on = !on; }, why: () => '' });
  };
  test('is dark while they come, for four seconds at the most', async () => {
    let come = wait;
    const one = lights(async () => new Promise(done => { come = (): void => { done(true); }; })), set = one.set();
    expect([0, 3900, 4100].map(ms => one.isDark(ms))).toEqual([true, true, false]);
    come();
    await set;
    expect(one.isDark(0)).toBe(false);
  });
  test('is not dark where nobody has asked for them', () => {
    expect(lights(async () => Promise.resolve(true)).isDark(0)).toBe(false);
  });
});
