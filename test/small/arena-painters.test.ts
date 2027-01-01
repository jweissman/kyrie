import { afterEach, beforeEach, describe, expect, type Mock, spyOn, test } from 'bun:test';
import type { ArenaPainter, Frame } from '../../web/arenas/arena-painter';
import { ArenaPainters } from '../../web/arenas/arena-painters';
import { GlCard } from '../../web/effects/gl-card';

// An arena is drawn by the graphics card where there is one, and on a plain canvas where there is none, or where the
// card is lost as it draws (OR-14180): the page never stands empty.
describe('whoever draws an arena', () => {
  const frame = {} as Frame, said: string[] = [];
  let quiet: Mock<typeof console.error>;
  beforeEach(() => { said.length = 0; quiet = spyOn(console, 'error').mockImplementation(() => undefined); });
  afterEach(() => { quiet.mockRestore(); });
  const by = (name: string, paint: () => boolean): ArenaPainter => ({ name, paint,
    canvas: { remove: () => { said.push(`${name} is taken away`); } } as HTMLCanvasElement,
    drop: () => { said.push(`${name} is dropped`); } });
  const plain = () => by('plain', () => false);
  test('is the plain painter until the other is asked for, and again when it is put off', () => {
    const all = new ArenaPainters([() => by('card', () => true), plain], () => undefined), names = [all.now.name];
    for (let i = 0; i < 2; i++) { all.turned(); names.push(all.now.name); }
    expect([names, said]).toEqual([['plain', 'card', 'plain'],
      ['plain is taken away', 'plain is dropped', 'card is taken away', 'card is dropped']]);
  });
  test('is the plain painter where there is no WebGL', () => {
    const none = { getContext: () => null } as unknown as HTMLCanvasElement, taken: string[] = [];
    const card = () => { new GlCard(none, '', []); return by('card', () => true); };
    const all = new ArenaPainters([card, plain], p => { taken.push(p.name); });
    all.turned();
    expect([all.now.name, taken, all.paint(frame)]).toEqual(['plain', ['plain'], false]);
    // There is nobody else to have then, and it is not asked again.
    expect(all.turned()).toBe(false);
  });
  // A card stands half a second over its programs the first time (OR-14214).
  test('has the best made ready beforehand, once, and keeps it while it is put off', async () => {
    const card = (): ArenaPainter => ({ ...by('card', () => true), ahead: async (_, wait) => { await wait(); said.push('ready'); } });
    let made = 0;
    const all = new ArenaPainters([() => { made++; return card(); }, plain], () => undefined);
    await all.ready(frame, async () => { said.push('the page goes on'); }, () => true);
    expect([all.now.name, said.splice(0)]).toEqual(['plain', ['the page goes on', 'ready']]);
    for (let i = 0; i < 3; i++) { all.turned(); }
    expect([all.now.name, made, said]).toEqual(['card', 1, ['plain is taken away', 'plain is dropped',
      'card is taken away', 'plain is taken away', 'plain is dropped']]);
  });
  test('is the plain painter from the frame in which the card is lost', () => {
    const gl = { isContextLost: () => true, createBuffer: () => null, bindBuffer: () => undefined,
      pixelStorei: () => undefined };
    const lost = { getContext: () => gl } as unknown as HTMLCanvasElement;
    const card = () => { const held = new GlCard(lost, '', []); return by('card', () => { held.held(); return true; }); };
    const all = new ArenaPainters([card, plain], () => undefined);
    all.turned();
    expect(all.now.name).toBe('card');
    said.length = 0;
    expect(all.paint(frame)).toBeUndefined();
    expect([all.now.name, all.paint(frame), said]).toEqual(['plain', false, ['card is taken away', 'card is dropped']]);
  });
});
