import { describe, expect, it } from 'bun:test';
import { Attention, type AttentionEvent, type AttentionKind, type AttentionState } from '../../../src/presentation/attention';

// Interface › The lifecycle of attention and commitment (the owner, 2 December: "An animation finishing should not
// independently change what the engine believes the player is attending to. An encyclopedia entry appearing should not
// inadvertently cause the instrument to reset. An update to the action list should not necessarily erase an otherwise
// valid focus. A narration update should not prematurely terminate the presentation of the previous action's
// consequence"; OR-7180, OR-7182). A model-based check of src/presentation/attention: random sequences of events,
// rapid and interrupted ones among them (a change of mind mid-drift, a resize, an animation's end arriving late for a
// focus already left), and after every event the invariants the direction names. A mutant that lets the page undo a
// focus of its own accord (the sky's old idle return, OR-78) is caught by the same check, so the check has teeth.
class Model {
  // A small deterministic generator (mulberry32), seeded per run, so that a failure names its seed.
  static rng(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  static readonly ids = ['a', 'b', 'c', 'd', 'e'];
  // One event, weighted to make rapid attention and interruptions common.
  static event(r: () => number, s: AttentionState): AttentionEvent {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
    const id = r() < .7 && s.available.length ? pick(s.available) : pick(Model.ids);
    const offer = () => Model.ids.filter(() => r() < .75);
    const kinds: (() => AttentionEvent)[] = [
      () => ({ kind: 'attend', id }), () => ({ kind: 'attend', id }), () => ({ kind: 'soft-commit', id }),
      () => ({ kind: 'commit', id }), () => ({ kind: 'return' }), () => ({ kind: 'leave' }),
      () => ({ kind: 'dwell', id: r() < .8 && s.attended ? s.attended : id }),
      () => ({ kind: 'arrived', id: r() < .7 && s.focus ? s.focus : id }), () => ({ kind: 'arrived', id }),
      () => ({ kind: 'held', id: s.focus ?? id }), () => ({ kind: 'interrupted' }), () => ({ kind: 'resize' }),
      () => ({ kind: 'note' }), () => ({ kind: 'narration' }), () => ({ kind: 'settled' }),
      () => ({ kind: 'recompose', available: r() < .6 ? s.available : offer() }),
      () => ({ kind: 'answered', available: offer() }), () => ({ kind: 'released' })];
    return pick(kinds)();
  }
  // Every breach of the direction's rules by one step, in words (none: the step kept them).
  static breaches(before: AttentionState, e: AttentionEvent, after: AttentionState): string[] {
    const out: string[] = [], same = JSON.stringify(before) === JSON.stringify(after);
    if (['note', 'resize', 'interrupted', 'leave', 'narration'].includes(e.kind) && !same) {
      out.push(`${e.kind} changed the state`);
    }
    if (e.kind === 'arrived' && after.attended !== before.attended) { out.push('an animation ending changed attention'); }
    if (e.kind === 'arrived' && after.focus !== before.focus) { out.push('an animation ending changed the focus'); }
    // Focus let go or moved by the page's own event: only to follow attention (dwell), only because its object is no
    // longer offered (recompose), or as a commitment's answer.
    if (!Attention.isPlayer(e) && before.focus !== undefined && after.focus !== before.focus) {
      const gone = e.kind === 'recompose' && !e.available.includes(before.focus);
      const follows = e.kind === 'dwell' && after.focus === before.attended;
      const answered = before.phase === 'committed' && e.kind === 'answered';
      if (!gone && !follows && !answered) { out.push(`${e.kind} undid the focus on ${before.focus}`); }
    }
    if (before.phase === 'consequence-presented' && e.kind === 'narration' && after.phase !== before.phase) {
      out.push('a narration cut off the consequence');
    }
    if (before.phase === 'committed' && !['answered', 'released'].includes(e.kind) && after.committed !== before.committed) {
      out.push('a second commitment while the first was answered');
    }
    for (const k of ['attended', 'focus', 'soft'] as const) {
      if (after[k] !== undefined && !after.available.includes(after[k])) { out.push(`${k} ${after[k]} is not offered`); }
    }
    if (after.phase === 'attended' && !after.attended) { out.push('attended with nothing attended'); }
    if (Attention.focusing.has(after.phase) && !after.focus) { out.push(`${after.phase} with nothing focused`); }
    if (after.phase === 'focused' && before.phase !== 'focused' && before.phase !== 'committed'
      && !(before.phase === 'transitioning' && e.kind === 'arrived')) {
      out.push(`focused from ${before.phase} by ${e.kind}, not by arriving`);
    }
    return out;
  }
  // A run of n events from the page as it comes; the first breach, with the seed and the events before it.
  static run(seed: number, n: number, kind: AttentionKind,
    step: typeof Attention.step = Attention.step.bind(Attention)): string | undefined {
    const r = Model.rng(seed);
    let s = Attention.start(['a', 'b', 'c'], 'a');
    const seen: string[] = [];
    for (let i = 0; i < n; i++) {
      const e = Model.event(r, s), after = step(s, e, kind);
      seen.push(JSON.stringify(e));
      const broken = Model.breaches(s, e, after);
      if (broken.length) { return `seed ${seed}, event ${i}: ${broken.join('; ')} (last: ${seen.slice(-4).join(' ')})`; }
      s = after;
    }
    return undefined;
  }
}

describe('Interface › The lifecycle of attention and commitment', () => {
  it('keeps the direction\'s rules over random sequences of events, rapid and interrupted, with an instrument and without', () => {
    const failures: string[] = [];
    for (const instrument of [true, false]) {
      for (let seed = 1; seed <= 400; seed++) {
        const f = Model.run(seed, 120, { instrument });
        if (f) { failures.push(`${instrument ? 'instrument' : 'rows'}: ${f}`); }
      }
    }
    expect(failures.slice(0, 3)).toEqual([]);
  });

  it('goes overview, attention, transition, focused inspection, sustained focus and deliberate return, and nothing else returns it', () => {
    const sky = { instrument: true };
    const go = (s: AttentionState, ...es: AttentionEvent[]) => es.reduce((x, e) => Attention.step(x, e, sky), s);
    let s = Attention.start(['crown', 'swan'], 'crown');
    expect(s.phase).toBe('available');
    s = go(s, { kind: 'attend', id: 'swan' });
    expect([s.phase, s.attended, Attention.shown(s)]).toEqual(['attended', 'swan', undefined]);
    s = go(s, { kind: 'dwell', id: 'swan' });
    expect([s.phase, Attention.shown(s)]).toEqual(['transitioning', 'swan']);
    // The hand goes to the sky to look, a note is drawn, the rows are drawn again, the window is resized.
    s = go(s, { kind: 'leave' }, { kind: 'note' }, { kind: 'recompose', available: ['crown', 'swan'] }, { kind: 'resize' });
    expect([s.phase, Attention.shown(s)]).toEqual(['transitioning', 'swan']);
    s = go(s, { kind: 'arrived', id: 'swan' }, { kind: 'held', id: 'swan' });
    expect([s.phase, Attention.shown(s)]).toEqual(['sustained', 'swan']);
    // Minutes later, still there.
    s = go(s, { kind: 'leave' }, { kind: 'interrupted' }, { kind: 'narration' });
    expect([s.phase, Attention.shown(s)]).toEqual(['sustained', 'swan']);
    s = go(s, { kind: 'return' });
    expect([s.phase, s.attended, Attention.shown(s)]).toEqual(['attended', 'swan', undefined]);
  });

  it('changes its mind mid-drift: the late arrival of the first focus is not the second\'s', () => {
    const sky = { instrument: true };
    const go = (s: AttentionState, ...es: AttentionEvent[]) => es.reduce((x, e) => Attention.step(x, e, sky), s);
    const s = go(Attention.start(['a', 'b']), { kind: 'attend', id: 'a' }, { kind: 'dwell', id: 'a' },
      { kind: 'attend', id: 'b' }, { kind: 'dwell', id: 'b' }, { kind: 'arrived', id: 'a' });
    expect([s.phase, Attention.shown(s), s.attended]).toEqual(['transitioning', 'b', 'b']);
    // A dwell that comes late for a row already left draws nothing up.
    const t = go(Attention.start(['a', 'b']), { kind: 'attend', id: 'a' }, { kind: 'attend', id: 'b' },
      { kind: 'dwell', id: 'a' });
    expect([t.phase, Attention.shown(t)]).toEqual(['attended', undefined]);
  });

  it('takes one commitment at a time, holds its consequence through a narration, and lets the player move on', () => {
    const rows = { instrument: false };
    const go = (s: AttentionState, ...es: AttentionEvent[]) => es.reduce((x, e) => Attention.step(x, e, rows), s);
    let s = go(Attention.start(['x', 'y']), { kind: 'attend', id: 'x' }, { kind: 'commit', id: 'x' },
      { kind: 'commit', id: 'y' }, { kind: 'attend', id: 'y' });
    expect([s.phase, s.committed]).toEqual(['committed', 'x']);
    s = go(s, { kind: 'answered', available: ['p', 'q'] }, { kind: 'narration' });
    expect([s.phase, s.available]).toEqual(['consequence-presented', ['p', 'q']]);
    expect(go(s, { kind: 'settled' }).phase).toBe('next-available');
    expect(go(s, { kind: 'attend', id: 'q' }).phase).toBe('attended');
  });

  it('returns to available when an unanswered commitment is no longer offered', () => {
    for (const instrument of [true, false]) {
      const go = (s: AttentionState, ...events: AttentionEvent[]) =>
        events.reduce((state, event) => Attention.step(state, event, { instrument }), s);
      const focus: AttentionEvent[] = instrument ? [{ kind: 'dwell', id: 'a' }, { kind: 'arrived', id: 'a' }] : [];
      const state = go(Attention.start(['a']), { kind: 'attend', id: 'a' }, ...focus,
        { kind: 'commit', id: 'a' }, { kind: 'recompose', available: ['b'] }, { kind: 'released' });
      expect([state.phase, state.attended, state.focus, state.committed]).toEqual(['available', undefined, undefined, undefined]);
      expect(go(state, { kind: 'attend', id: 'b' }).attended).toBe('b');
    }
  });

  it('catches a page that undoes its own focus (the sky\'s old return after three seconds over no row)', () => {
    // The mutant: a resize (standing in for the old idle timer, a page's own event) lets the focus go.
    const idle: typeof Attention.step = (s, e, kind) => e.kind === 'resize' && s.focus
      ? { ...s, phase: 'attended', focus: undefined } : Attention.step(s, e, kind);
    let caught = 0;
    for (let seed = 1; seed <= 100; seed++) { if (Model.run(seed, 120, { instrument: true }, idle)) { caught++; } }
    expect(caught).toBeGreaterThan(50);
  });
});
