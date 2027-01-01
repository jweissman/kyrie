import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { RepeatGuard } from '../../src/session/repeat-guard';
import { EngineRepeat } from '../../web/engine/engine-repeat';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Choice } from '../../src/presentation/choice-list';
import { Played } from '../support/played';

// The engine refuses a duplicate (the owner, 28 November, evening, OR-2226: "the engine itself should also reject
// duplicate back to back commands within a certain timeframe (could be hinted to presentation layer as 'this must be
// long-pressed [again etc]')"). The session weighs a hand's command against the act it last answered: the same, within
// half a second, is refused, unless it is meant (sent by the hold the frame asks for it); another act, or the same
// after the window, is taken; a command of no hand is never weighed. The frame says of the act just done, where it is
// offered again, that it is held to repeat, and a refused press is told the frame again, saying so.
const yard = `Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.
  Action pat(actor: group) "Pat the dog" { Requires at(actor, yard). Result "He leans on you.". }
  Action whistle(actor: group) "Whistle for the dog" { Requires at(actor, yard). Result "He looks up.". }`;

describe('the same act twice by a hand, back to back', () => {
  it('is refused within the window, unless meant; another act, or after the window, is taken', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Pat the dog');
    const pat = t.session.transcript.steps.at(-1)!.command;
    await t.play('Whistle for the dog');
    const whistle = t.session.transcript.steps.at(-1)!.command;
    expect([t.session.repeats.refuses(whistle), t.session.repeats.refuses(whistle, true),
      t.session.repeats.refuses(pat)]).toEqual([true, false, false]);
    // A command of no hand is never weighed: the session does it again at once.
    await Played.perform(t.session, whistle);
    expect(t.session.transcript.steps.slice(-2).map(s => s.command)).toEqual([whistle, whistle]);
    await Bun.sleep(RepeatGuard.window + 20);
    expect(t.session.repeats.refuses(whistle)).toBe(false);
  });
  // Back to back is with nothing between (careful-reader-v3-5, P106; OR-10201): a rest, a talk opened and left, and the
  // rest pressed again had only armed its hold, the page left standing as it was, read as the rest told again. A
  // command of the focus between is a command between: the act before it is no longer held to repeat, nor refused.
  it('holds no act to repeat across a command of the focus between', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Pat the dog');
    const pat = t.session.transcript.steps.at(-1)!.command;
    expect(t.session.repeats.again(c => c === pat)).toBe(pat);
    await t.session.command({ key: 'focus:place', quiet: true });
    expect([t.session.repeats.again(c => c === pat), t.session.repeats.refuses(pat)]).toEqual([undefined, false]);
    // Nor is that command itself weighed as an act: asked to go on twice, a speaker's two turns are read (Low Water's
    // Isaura, her second go on refused as a double press: the nightly of 18 December).
    expect(t.session.repeats.refuses('focus:place')).toBe(false);
  });
  it('is weighed by its clock: refused until the window from its answer is out', () => {
    let now = 1000;
    const guard = new RepeatGuard(() => now);
    expect(guard.refuses('wait')).toBe(false);
    guard.answered('wait');
    now += RepeatGuard.window - 1;
    expect(guard.refuses('wait')).toBe(true);
    now += 1;
    expect(guard.refuses('wait')).toBe(false);
  });
  it('says in the frame that the act just done, offered again, is held to repeat; refused, told so', async () => {
    let now = 0;
    const guard = new RepeatGuard(() => now), session = { repeats: guard } as unknown as PlaySession;
    // The question's resting scene (OR-2803), with the act among its rows.
    const asked = (...commands: string[]) => ({ resting: { choices: [{ id: 'wait…', label: 'Wait…',
      children: commands.map(command => ({ id: command, label: command, command }) as Choice) }] } }) as unknown as
      Frame['question'];
    let shown: Frame = { question: asked('wait', 'rest') } as Frame;
    const repeats = new EngineRepeat(() => session, () => { repeats.hint(shown); return shown; });
    guard.answered('wait');
    repeats.hint(shown);
    expect(shown.repeat).toEqual({ command: 'wait', press: { kind: 'hold', ms: 650, take: RepeatGuard.hint } });
    expect(RepeatGuard.hint).toBe('Long-press again to repeat');
    // Pressed again at once by a hand: the frame told again, refused; held (again), or by no hand, done.
    expect((await repeats.pressed({ kind: 'perform', command: 'wait', hand: true }))?.repeat?.refused).toBe(true);
    expect(repeats.pressed({ kind: 'perform', command: 'wait', hand: true, again: true })).toBeUndefined();
    expect(repeats.pressed({ kind: 'perform', command: 'wait' })).toBeUndefined();
    expect(repeats.pressed({ kind: 'perform', command: 'rest', hand: true })).toBeUndefined();
    now += RepeatGuard.window;
    expect(repeats.pressed({ kind: 'perform', command: 'wait', hand: true })).toBeUndefined();
    // Where the act is offered no more, nothing is said of it.
    shown = { question: asked('rest') } as Frame;
    repeats.hint(shown);
    expect(shown.repeat).toBeUndefined();
  });
});
