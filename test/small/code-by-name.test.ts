import { describe, expect, it } from 'bun:test';
import { Code } from '../../scripts/code';

// The code read by name and not by the page (scripts/support outline, show; OR-14087).
describe('the code by name', () => {
  const text = `import { a } from './a';
// What a room is for.
export class RoomUses {
  static readonly most = 4;
  // Where it is put.
  static place(room: Room): Use {
    const inner = () => room;
    return inner();
  }
  private readonly late = (e: Event) => { a(e); };
}
describe('a hall', () => {
  it.each([1, 2])('has %i doors', n => {
    expect(n).toBe(n);
  });
});`;
  const all = Code.outline('x.test.ts', text);
  it('says what a file holds, a line each: its classes, their members, its cases, and nothing within them', () => {
    expect(Code.listed(all)).toEqual(['    3-11    export class RoomUses', '    4         static readonly most = 4;',
      '    6-9       static place(room: Room): Use', '   10         private readonly late = (e: Event)',
      '   12-16    describe a hall', '   13-15      it has %i doors']);
  });
  it('finds one by its whole name, its own, or some words of it, from the comment over it to its end', () => {
    for (const asked of ['RoomUses.place', 'place']) {
      expect(Code.named(all, asked).map(n => [n.name, n.over, n.end])).toEqual([['RoomUses.place', 5, 9]]);
    }
    expect(Code.named(all, 'doors').map(n => n.line)).toEqual([13]);
    expect(Code.named(all, 'gate')).toEqual([]);
  });
  it('has a module\'s declarations, each to the end of what it holds', () => {
    const kyr = Code.outline('inn.kyr', 'Module inn "The {inn}" {\n  Place hall "The hall" is room.\n  // By day.\n'
      + '  Action sweep "Sweep" {\n    Assert swept(hall).\n  }\n}');
    expect(kyr.map(n => [n.name, n.over, n.line, n.end])).toEqual([['inn', 1, 1, 7], ['hall', 2, 2, 2], ['sweep', 3, 4, 6]]);
  });
  it('cuts what is long, and says how to have the rest', () => {
    const long = Array.from({ length: 400 }, (_, i) => `line ${i + 11}`), cut = Code.cut(long, { first: 11 });
    expect([cut.length, cut.at(-1)]).toEqual([161, '… 240 lines more: --from 171, or --all']);
    expect(Code.cut(long, { first: 11, from: 171 })[0]).toBe('line 171');
    expect(Code.cut(long, { first: 11, all: true })).toEqual(long);
  });
});
