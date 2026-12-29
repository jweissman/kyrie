import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { HeldPress, type HeldEnds } from '../../web/reader/held-press';
import { PressTwice } from '../../web/reader/press-twice';
import { PressGuard } from '../../web/reader/press-guard';
import { ZxKeys, type ZxNow, type ZxSet } from '../../web/reader/spectrum/zx-keys';
import type { ZxRow } from '../../web/reader/spectrum/zx-rows';
import { Presses } from '../../src/presentation/press';

// A second press of the choice just read takes it (OR-11208, the wanderer's run of 24 December: every step of making a
// life says "hold it, or press it again, to take it", and four clicks and four taps left the step as it was; Enter
// alone took it). By the hand or the keys alike, and whatever drew it first (a card, then its row); never by a double
// click, nor for another choice, nor where the screen has changed since, nor where only a hold lets a kept game go.
let now = 0;
const seen: string[] = [];
const ends = (choice?: string): HeldEnds => ({ read: () => seen.push(`read ${choice ?? '?'}`),
  take: () => seen.push(`take ${choice ?? '?'}`), ...choice ? { choice } : {} });
const press = (choice?: string, after = 1000) => {
  now += after;
  HeldPress.pressed(ends(choice), () => seen.push('commit'));
};
const was = { clock: PressTwice.clock, document: globalThis.document };

describe('a second press of a choice held', () => {
  beforeEach(() => {
    now = 0; seen.length = 0; PressTwice.clear(); PressTwice.clock = () => now;
    Object.assign(globalThis, { document: { documentElement: { dataset: {} } } });
  });
  afterEach(() => {
    PressTwice.clear(); PressTwice.clock = was.clock;
    Object.assign(globalThis, { document: was.document });
  });
  it('takes the choice the first press read, committed as a hold commits it', () => {
    press('elf'); press('elf');
    expect(seen).toEqual(['read elf', 'commit', 'take elf']);
  });
  it('reads another choice first, whatever was read before it', () => {
    press('elf'); press('human'); press('elf'); press('elf');
    expect(seen).toEqual(['read elf', 'read human', 'read elf', 'commit', 'take elf']);
  });
  it('is no double click: the hand\'s own second click only reads, and a press after it takes', () => {
    press('elf'); press('elf', PressTwice.apart - 1); press('elf');
    expect(seen).toEqual(['read elf', 'read elf', 'commit', 'take elf']);
  });
  it('counts the time between by the presses themselves, though a busy page answers both at once', () => {
    PressTwice.heard(1000); press('elf', 0);
    PressTwice.heard(1600); press('elf', 0);
    expect(seen).toEqual(['read elf', 'commit', 'take elf']);
  });
  it('begins again on a new screen', () => {
    press('elf'); PressGuard.changed(); press('elf');
    expect(seen).toEqual(['read elf', 'read elf']);
  });
  it('never takes where only a hold does', () => {
    press(); press(); press();
    expect(seen).toEqual(['read ?', 'read ?', 'read ?']);
  });
  it('takes in the Spectrum what the keys read, and the keys what the hand read, and says how', () => {
    const row: ZxRow = { id: 'elf', label: 'Elf', press: Presses.hold('Be born of this people'), go: () => undefined };
    const said: string[] = [], set: ZxSet = { light: () => undefined, arm: id => said.push(`arm ${id ?? ''}`),
      say: s => said.push(s ?? ''), turn: () => undefined, take: id => said.push(`take ${id}`) };
    const at = (armed?: string): ZxNow => ({ parts: { kind: 'page', id: 'p', lines: [], rows: [row] }, rows: [row],
      lit: 0, pages: 1, page: 0, ...armed ? { armed } : {} });
    ZxKeys.key('Enter', at(), set);
    expect(said).toEqual(['arm elf', 'Elf (press it again, or hold it, to take it)']);
    press('elf');
    expect(seen).toEqual(['commit', 'take elf']);
    said.length = 0;
    ZxKeys.read(row, 0, set);
    ZxKeys.key('Enter', at('elf'), set);
    expect(said).toEqual(['arm elf', 'Elf (press it again, or hold it, to take it)', 'arm ', 'take elf']);
  });
});
describe('the row just taken', () => {
  // Taken away with the focus on it, a row had the browser style the half-made page whole, to move the focus off it
  // (OR-13486).
  it('lets go of the focus before the page it led to is drawn, but where that page has the row still', () => {
    const left = (act: string | undefined, rows: string[]) => {
      let blurred = 0;
      const on = { dataset: act ? { act } : {}, blur: () => { blurred++; } } as unknown as HTMLElement;
      PressGuard.left('exit:green', rows.map(id => ({ id })), on);
      return blurred;
    };
    expect([left('exit:green', ['exit:taproom']), left('exit:green', ['exit:taproom', 'exit:green']),
      left('talk:sibyl', []), left(undefined, [])]).toEqual([1, 0, 0, 0]);
  });
});
describe('the key that asks why', () => {
  // It had answered "Nothing stands out here." under a row lit in gold, and again under a red one (careful-reader-
  // v3-11, P47, P111): of a marked row it says why that row is marked, else what the diamond holds, else nothing, and
  // is not offered (OR-12950; test/small/why-answers).
  const row = (id: string, more: Partial<ZxRow> = {}): ZxRow => ({ id, label: id, go: () => undefined, ...more });
  const gold = row('stones', { tone: 'gold', more: 'Your aim: the map marks them', why: 'The map marks them.' }), plain = row('lane');
  const parts = (rows: ZxRow[], words: string[] = []) => ({ kind: 'page' as const, id: 'p', lines: [], rows,
    diamond: { words } });
  it('says of a marked row why it is marked, and never that nothing stands out beside one', () => {
    expect(ZxKeys.why(parts([gold, plain]), gold)).toBe('The map marks them.');
    expect(ZxKeys.why(parts([gold, plain], ['To learn: the sack']), gold)).toBe('The map marks them.');
    expect(ZxKeys.why(parts([gold, plain], ['To learn: the sack']), plain)).toBe('Here: To learn: the sack.');
    expect(ZxKeys.why(parts([gold, plain]), plain)).toBeUndefined();
    expect(ZxKeys.why(parts([plain]), plain)).toBeUndefined();
  });
});
