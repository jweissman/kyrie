import { describe, expect, it } from 'bun:test';
import { PressHold, type HoldClock } from '../../web/reader/press-hold';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SecondLooks } from '../../web/reader/second-looks';
import { SecondLook } from '../../web/reader/stage/second-look';
import { RowDepth } from '../../src/frame/row-depth';

// A held press, as one control of the page holds it (OR-1975; the owner, 28 November: "a single touch to inspect isn't
// conflated with long-press to commit"): let go before its time it reads what it is on and takes nothing; held to its
// time it takes it, once; moved off or cancelled, nothing; the keys alike; a click after a press is that press's own,
// and a click with none (a digit's, an assistive technology's activation) reads. Held to its contract by a clock of the
// spec's own, never the browser's.
class Clock implements HoldClock {
  now = 0;
  private due: { at: number; go: () => void; id: number }[] = [];
  private n = 0;
  set = (go: () => void, ms: number) => {
    const id = ++this.n;
    this.due.push({ at: this.now + ms, go, id });
    return id;
  };
  clear = (id: number) => { this.due = this.due.filter(d => d.id !== id); };
  pass(ms: number) {
    this.now += ms;
    for (const d of this.due.filter(x => x.at <= this.now)) { this.clear(d.id); d.go(); }
  }
}
const make = () => {
  const said: string[] = [], clock = new Clock();
  const m = new PressHold(650, { read: () => said.push('read'), take: () => said.push('take'),
    holding: on => said.push(on ? 'fill' : 'empty'), commit: () => said.push('commit') }, clock);
  return { said, clock, m };
};

describe('a held press', () => {
  it('keeps a finger down across a change of focus and a different pointer leaving (OR-10336)', () => {
    const { said, clock, m } = make();
    m.down(10, 10, 7); clock.pass(66); m.blur(true);
    m.move(70, 10, 1); m.leave(1); m.up(1); m.up('key'); clock.pass(584); m.up(7); m.clicked();
    expect(said).toEqual(['fill', 'commit', 'take']);
  });
  it('cancels on keyboard blur, leaving the window or the initiating finger leaving', () => {
    const { said, clock, m } = make();
    m.down(0, 0, 'key'); m.blur(true); clock.pass(700);
    m.down(10, 10, 7); m.blur(false); clock.pass(700);
    m.down(10, 10, 7); m.leave(7); clock.pass(700);
    expect(said).toEqual(['fill', 'empty', 'fill', 'empty', 'fill', 'empty']);
  });
  it('reads at a tap and takes nothing', () => {
    const { said, clock, m } = make();
    m.down(10, 10); clock.pass(120); m.up(); m.clicked();
    expect(said).toEqual(['fill', 'empty', 'read']);
  });
  it('takes when held to its time, once, the fill drawn while it is held and kept full, committed, as it is taken', () => {
    const { said, clock, m } = make();
    m.down(10, 10); clock.pass(649);
    expect(said).toEqual(['fill']);
    // Never emptied before the answer (OR-2225): committed, then taken; let go after, nothing more.
    clock.pass(1); m.up(); m.clicked(); clock.pass(5000);
    expect(said).toEqual(['fill', 'commit', 'take']);
  });
  // The page busy, a lifted finger is heard before a timer due long since: "A new life", held 1.4 seconds, had been
  // read as a tap, and nothing done (OR-12273).
  it('takes when the hand held it to its time, though the timer is not heard yet', () => {
    const { said, clock, m } = make();
    m.down(10, 10, 7, 1000); m.up(7, 2400); m.clicked(); clock.pass(5000);
    expect(said).toEqual(['fill', 'commit', 'take']);
    m.down(0, 0, 'key', 9000); m.up('key', 9650);
    m.down(10, 10, 7, 20000); m.up(7, 20649); m.clicked();
    // Moved off before it was let go, it is let go of, however long the page was busy.
    m.down(10, 10, 7, 30000); m.move(10, 40, 7); m.up(7, 32000);
    expect(said.slice(3)).toEqual(['fill', 'commit', 'take', 'fill', 'empty', 'read', 'fill', 'empty']);
  });
  it('is let go of by a finger moving off it, a scroll, which reads and takes nothing', () => {
    const { said, clock, m } = make();
    m.down(10, 10); m.move(14, 12); clock.pass(200); m.move(10, 40); clock.pass(1000); m.up();
    expect(said).toEqual(['fill', 'empty']);
    m.down(0, 0); m.cancel(); clock.pass(1000);
    expect(said).toEqual(['fill', 'empty', 'fill', 'empty']);
  });
  it('is held alike by the keys: Enter let up early reads, held takes', () => {
    const { said, clock, m } = make();
    m.down(0, 0, 'key'); clock.pass(90); m.up('key');
    m.down(0, 0, 'key'); clock.pass(700); m.up('key');
    expect(said.filter(x => x === 'read' || x === 'take')).toEqual(['read', 'take']);
  });
  it('reads at a click with no press before it, and hears a press\'s own click once', () => {
    const { said, clock, m } = make();
    m.clicked();
    m.down(); clock.pass(50); m.up(); m.cancel(); m.clicked();
    expect(said.filter(x => x === 'read' || x === 'take')).toEqual(['read', 'read']);
  });
});

// The touch grammar applied to a row's second look (OR-2270; the owner, 28 November: a tap reads, a long press
// commits): where the engine holds a row (Depth.more 'press'), a tap opens its second look and takes nothing, a second
// tap closes it, and a hold takes the row, its look closed; where a press takes the row, as every row of play is taken
// (OR-185), a tap on the mark beside it (Depth.more 'beside') opens its look, kept from the row, so that nothing is
// taken, and a tap elsewhere closes it. One look stands open at a time, on the screen it was opened on.
describe('a row\'s second look, at a touch', () => {
  const held = () => {
    const said: string[] = [], clock = new Clock(), looks = new SecondLooks(), screen = {};
    const ends = looks.held('row', screen, () => said.push('take'));
    const m = new PressHold(650, { ...ends, holding: () => undefined, commit: () => undefined }, clock);
    return { said, clock, looks, screen, m };
  };
  it('opens at a tap on a held row and takes nothing; a second tap closes it', () => {
    const { said, clock, looks, screen, m } = held();
    m.down(10, 10); clock.pass(120); m.up(); m.clicked();
    expect(looks.open(screen)).toBe('row');
    expect(said).toEqual([]);
    m.down(10, 10); clock.pass(120); m.up(); m.clicked();
    expect(looks.open(screen)).toBeUndefined();
    expect(said).toEqual([]);
  });
  it('takes a held row at a long press, its look closed', () => {
    const { said, clock, looks, screen, m } = held();
    m.down(10, 10); clock.pass(100); m.up(); m.clicked();
    expect(looks.open(screen)).toBe('row');
    m.down(10, 10); clock.pass(650); m.up(); m.clicked();
    expect(said).toEqual(['take']);
    expect(looks.open(screen)).toBeUndefined();
  });
  it('opens beside a row a press takes, kept from the row, and closes at a tap elsewhere or on a new screen', () => {
    const screen = {}, depth = RowDepth.of('Ask Eamon for news of the beeches beyond the mill-race');
    expect(depth.more).toBe('beside');
    const seen = SecondLook.parts(undefined, screen, 'row', { depth, drawn: depth.intent });
    const mark = seen.more as ReactElement<{ id: string; on: unknown; open: boolean; lines: readonly string[] }>;
    const tap = (SecondLook.Mark(mark.props) as ReactElement<{ onClick: (e: unknown) => void }>).props.onClick;
    const event = { stopped: false, stopPropagation() { this.stopped = true; }, preventDefault() { /* a tap */ } };
    tap(event);
    expect(event.stopped).toBe(true);
    expect(SecondLook.looks.open(screen)).toBe('row');
    expect(SecondLook.looks.open({})).toBeUndefined();
    // Said in the reserved line under the rows (OR-2557), never under the row: the lines it opened with, what the
    // title says beyond the words drawn, never those words again.
    expect(SecondLook.looks.said(screen)?.[0]).toBe(depth.says!);
    expect(renderToStaticMarkup(createElement(SecondLook.Said, { lines: SecondLook.looks.said(screen)! })))
      .toContain(depth.says!);
    SecondLook.looks.elsewhere();
    expect(SecondLook.looks.open(screen)).toBeUndefined();
    expect(SecondLook.parts(undefined, screen, 'row', { depth: RowDepth.of('Go down'), drawn: 'Go down' })).toEqual({});
  });
});
