import { describe, expect, it } from 'bun:test';
import { PressHold, type HoldClock } from '../../web/reader/press-hold';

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
    holding: on => said.push(on ? 'fill' : 'empty') }, clock);
  return { said, clock, m };
};

describe('a held press', () => {
  it('reads at a tap and takes nothing', () => {
    const { said, clock, m } = make();
    m.down(10, 10); clock.pass(120); m.up(); m.clicked();
    expect(said).toEqual(['fill', 'empty', 'read']);
  });
  it('takes when held to its time, once, the fill drawn while it is held', () => {
    const { said, clock, m } = make();
    m.down(10, 10); clock.pass(649);
    expect(said).toEqual(['fill']);
    clock.pass(1); m.up(); m.clicked();
    expect(said).toEqual(['fill', 'empty', 'take']);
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
    m.down(0, 0, true); clock.pass(90); m.up();
    m.down(0, 0, true); clock.pass(700); m.up();
    expect(said.filter(x => x === 'read' || x === 'take')).toEqual(['read', 'take']);
  });
  it('reads at a click with no press before it, and hears a press\'s own click once', () => {
    const { said, clock, m } = make();
    m.clicked();
    m.down(); clock.pass(50); m.up(); m.cancel(); m.clicked();
    expect(said.filter(x => x === 'read' || x === 'take')).toEqual(['read', 'read']);
  });
});
