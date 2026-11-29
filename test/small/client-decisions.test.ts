import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ClientDecisions, type Counts } from '../../scripts/client-decisions';

// What a client decides that the engine's question should say (AGENTS.md: one projection; the engine owns the
// question): every place a file of web/ pages, prices or composes for itself what the engine's rows should carry is a
// separation finding, and each is burnt down by moving the decision into the engine's question (OR-2551, the trade's
// pages and prices: none left). Each kind's count in each file may only fall, and a fall is written back (`bun
// scripts/client-decisions.ts --write`) so that the count holds the gain; a kind at nothing stays there.
describe('what a client decides for itself', () => {
  const kept = (JSON.parse(readFileSync(ClientDecisions.file, 'utf8')) as { kinds: Counts }).kinds;
  const now = ClientDecisions.count();
  const each = (c: Counts) => Object.entries(c).flatMap(([k, files]) => Object.entries(files).map(([f, n]) =>
    ({ at: `${k} ${f}`, n })));
  it('gains none', () => {
    const was = new Map(each(kept).map(x => [x.at, x.n]));
    expect(each(now).filter(x => x.n > (was.get(x.at) ?? 0)).map(x => `${x.at}: ${x.n} (was ${was.get(x.at) ?? 0})`))
      .toEqual([]);
  });
  it('keeps no count above what is decided, where decisions fell', () => {
    const is = new Map(each(now).map(x => [x.at, x.n]));
    expect(each(kept).filter(x => (is.get(x.at) ?? 0) < x.n).map(x => x.at)).toEqual([]);
  });
  it('holds every kind it counts', () => {
    expect(Object.keys(kept).sort()).toEqual(Object.keys(ClientDecisions.kinds).sort());
  });
  it('no web/ file pages a trade, matches its wares or reads a price from words (OR-2551)', () => {
    expect(ClientDecisions.total(now, 'trade')).toBe(0);
  });
  it('no web/ file composes a fight\'s hand or a sheet (OR-2062), says a grave act (OR-1455) or how deep (OR-2750)', () => {
    expect(['sheets', 'confirm', 'depth'].map(k => ClientDecisions.total(now, k))).toEqual([0, 0, 0]);
  });
  it('no web/ file does a row before play from its id rather than its act (OR-2410)', () => {
    expect(ClientDecisions.total(now, 'page-rows')).toBe(0);
  });
  it('no web/ file remembers which grave act was chosen once (OR-2802)', () => {
    expect(ClientDecisions.total(now, 'armed')).toBe(0);
  });
  it('no web/ file pages creation\'s cards or makes its ways out (OR-2411)', () => {
    expect(ClientDecisions.total(now, 'creation')).toBe(0);
  });
  it('no web/ file reads the scene\'s marks from the frame\'s menu rather than the question (OR-2803)', () => {
    expect(ClientDecisions.total(now, 'marks')).toBe(0);
  });
  it('no web/ file reads the ways from here from the frame\'s menu rather than the question (OR-2803)', () => {
    expect(ClientDecisions.total(now, 'ways')).toBe(0);
  });
  it('no web/ file reads the frame\'s menu or builds the page\'s from the frame, not the question (OR-2803)', () => {
    expect(ClientDecisions.total(now, 'menu')).toBe(0);
  });
  it('no web/ file counts the opening\'s pages for itself (OR-2412)', () => {
    expect(ClientDecisions.total(now, 'opening')).toBe(0);
  });
  it('no web/ file composes what the scene tells for itself (OR-2413)', () => {
    expect(ClientDecisions.total(now, 'told')).toBe(0);
  });
});
