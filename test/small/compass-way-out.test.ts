import { describe, expect, it } from 'bun:test';
import { Compass } from '../../src/presentation/compass';
import type { Offer, Offered } from '../../src/presentation/offer';
import type { Promoted, Route } from '../../src/presentation/glance-types';
import { Guarded } from '../../src/presentation/guarded';
import { HeldActs } from '../../src/presentation/held-acts';

// The way out of an enclosed place is a row of the engine's own offer (OR-188; CN-02, CN-03), drawn as every row is:
// the page had drawn it as a row of its own making beside the menu, an arrow where the indicator stands. Its words and
// time the journey's own; no marks of its own, so its indicator is the quiet one; always the last of the four (where
// they are full, what it displaces the first of the rest); never twice; and nothing offered where something bars it.
const out: Route = { to: 'yard', name: 'the churchyard', ways: ['the stair', 'the crypt door'], minutes: 4,
  command: 'travel:yard' };
const act = (choice: string): Offered => ({ choice, label: choice, type: 'other', aspects: [], marks: [] });
const offer = (n: number, rest: Offered[] = []): Offer => ({ primary: Array.from({ length: n }, (_, i) => act(`a${i}`)),
  rest });

describe('the way out, in the engine offer', () => {
  it('is the last of the four where there is room, a journey with its time and no marks of its own', () => {
    const got = Compass.offered(offer(2), out)!;
    expect(got.primary.map(o => o.choice)).toEqual(['a0', 'a1', 'travel:yard']);
    expect(got.primary[2]).toEqual({ choice: 'travel:yard', command: 'travel:yard', label: 'Out to the churchyard',
      type: 'journey', aspects: [], marks: [], leaves: true, minutes: 4 });
  });
  it('takes the last of four that are full, what it displaces the first of the rest', () => {
    const got = Compass.offered(offer(4, [act('r0')]), out)!;
    expect([got.primary.map(o => o.choice), got.rest.map(o => o.choice)])
      .toEqual([['a0', 'a1', 'a2', 'travel:yard'], ['a3', 'r0']]);
  });
  // "Your aim's way on is to the head of the stair, at a risk", and no row to go by: the way out had its place
  // (OR-12531).
  it('takes it not from the way that the page names, but from the row before it', () => {
    const got = Compass.offered(offer(4), out, true, 'a3')!;
    expect([got.primary.map(o => o.choice), got.rest.map(o => o.choice)])
      .toEqual([['a0', 'a1', 'a3', 'travel:yard'], ['a2']]);
  });
  // Nor from any other row the page says the aim is led by, at a risk (OR-13095).
  it('nor from a step of the aim\'s led at a risk', () => {
    const acts = offer(4).primary as unknown as Promoted[];
    expect(HeldActs.risk({ acts, continuance: { kind: 'led', witness: 'a3', said: 'Your aim\'s way on is that, at a risk.' } })
      ?.choice).toBe('a3');
    expect(HeldActs.risk({ acts, continuance: { kind: 'step', witness: 'a3' } })).toBeUndefined();
  });
  // Where what somebody asks is said after it (AimAsked), the way is known by what was said before (OR-13680).
  it('nor from the way named with an asking said after it', () => {
    const acts = offer(4).primary as unknown as Promoted[], was = Guarded.risky(acts[3]!.label, true);
    expect(HeldActs.risk({ acts, continuance: { kind: 'frontier', was, said: `${was} What Bess asks will not wait.` } })
      ?.choice).toBe('a3');
  });
  it('in a house of a town, takes no place from four that are full (CL-25)', () => {
    const full = offer(4, [act('r0')]);
    expect(Compass.offered(full, out, false)).toBe(full);
    expect(Compass.offered(offer(2), out, false)!.primary.map(o => o.choice)).toEqual(['a0', 'a1', 'travel:yard']);
  });
  it('is never offered twice, nor where something bars it', () => {
    const led = offer(1); led.primary.push({ ...act('x'), command: 'travel:yard' });
    expect(Compass.offered(led, out)).toBe(led);
    const rest = Compass.offered(offer(1, [{ ...act('x'), command: 'travel:yard' }]), out)!;
    expect([rest.primary.map(o => o.choice), rest.rest]).toEqual([['a0', 'x'], []]);
    const plain = offer(1);
    expect(Compass.offered(plain, { ...out, command: undefined, barred: 'The crypt door is locked.' })).toBe(plain);
  });
  // At the old drift's end, "Up to the old drift's mouth" among the four, the page had drawn "Out to the old drift's
  // mouth" beside it: one place, two rows (offer-parity, 25 November).
  it('is not offered beside a way among the four that goes there already', () => {
    for (const command of ['go(stair,yard)', 'renamed']) {
      const up = offer(1);
      up.primary.push({ ...act('exit:yard'), command, does: 'go', to: 'yard' });
      expect(Compass.offered(up, out)).toBe(up);
    }
    const hazard = offer(1);
    hazard.primary.push({ ...act('exit:yard'), command: 'go(stair,yard)', does: 'risk', to: 'yard' });
    expect(Compass.offered(hazard, out)!.primary.at(-1)?.command).toBe('travel:yard');
  });
});
