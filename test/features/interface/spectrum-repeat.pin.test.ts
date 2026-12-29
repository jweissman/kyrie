import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../../web/reader/reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import { Presses, type Repeat } from '../../../src/presentation/press';
import { RepeatGuard } from '../../../src/session/repeat-guard';
import { ZxPlay } from '../../../web/reader/spectrum/zx-play';
import { ZxTree } from '../../../web/reader/spectrum/zx-tree';
import { FightHand } from '../../../src/frame/fight-hand';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's scene holds the act just
// done to be done again (OR-2226: "this must be long-pressed again"; Frame.repeat): the scene's row of the act the
// engine says was just done is held, its words what the hold does ("Long-press again to repeat", as the painted page
// says them), and taken as a repeat meant (app.choose with again), as the fight's and the book's rows already took it
// (ZxTree); every other row a press, chosen as it is. One derivation of which row it is (Presses.again), the same for
// every client.
class Again {
  static readonly repeat: Repeat = { command: 'wait(10)', press: Presses.hold(RepeatGuard.hint) };
  static app(chosen: [string, boolean][], repeat: Repeat | null = Again.repeat): ReaderApp {
    return { state: { frame: { ...repeat ? { repeat } : {} } }, props: { query: new URLSearchParams() },
      choose: (c: Choice, again = false) => { chosen.push([c.id, again]); } } as unknown as ReaderApp;
  }
  static readonly wait: Choice = { id: 'wait', label: 'Wait a while', tone: 'company', command: 'wait(10)' };
  static readonly go: Choice = { id: 'go', label: 'To the green', tone: 'company', command: 'go(green)' };
}

describe('Interface › The Spectrum\'s scene holds the act just done to be done again', () => {
  it('holds the scene\'s row of the act just done, says so under it, and takes it as a repeat meant', () => {
    const chosen: [string, boolean][] = [], app = Again.app(chosen);
    const wait = ZxPlay.row(app, Again.wait, { depths: undefined });
    expect(wait.press).toEqual(Again.repeat.press);
    expect(wait.aside).toBe('Long-press again to repeat');
    wait.go();
    const go = ZxPlay.row(app, Again.go, { depths: undefined });
    expect([go.press, go.aside]).toEqual([undefined, undefined]);
    go.go();
    expect(chosen).toEqual([['wait', true], ['go', false]]);
  });
  it('holds nothing where nothing was just done', () => {
    const chosen: [string, boolean][] = [];
    const row = ZxPlay.row(Again.app(chosen, null), Again.wait, { depths: undefined });
    expect(row.press).toBeUndefined();
    row.go();
    expect(chosen).toEqual([['wait', false]]);
  });
  it('is the fight\'s and the book\'s too, by the one derivation', () => {
    expect(Presses.again(Again.repeat, 'wait(10)')).toBe(Again.repeat);
    expect([Presses.again(Again.repeat, 'go(green)'), Presses.again(Again.repeat, undefined),
      Presses.again(undefined, 'wait(10)')]).toEqual([undefined, undefined, undefined]);
    const chosen: [string, boolean][] = [];
    const pace = { id: 'pace', title: '', tone: 'company' as const, glyph: '', choices: [Again.wait] };
    const [row] = ZxTree.hand(Again.app(chosen), FightHand.of([pace]), { path: [], go: () => undefined });
    expect(row!.press).toEqual(Again.repeat.press);
    row!.go();
    expect(chosen).toEqual([['wait', true]]);
  });
});
