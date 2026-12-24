import { describe, expect, it } from 'bun:test';
import { ModuleParser, PlainCopy } from 'kyr-lang';

// The copy a parse is handed out as (PlainCopy), held to structuredClone's own answer.
describe('a copy of plain data', () => {
  const parsed = ModuleParser.parse(`Module inn "The inn" {
    Place hall "The hall" is room.
    Company party "You" of 1 at hall.
    Person wat "Wat" at hall { Peaceable. }
    Rule warmed when at(party, hall) and not warm(party) { Assert warm(party). }
    Observe hearth at hall as sight when (at(party, hall)) "A fire.".
    Goal false.
  }`);
  it('is the parse whole, and none of it the parse\'s own', () => {
    const copy = PlainCopy.of(parsed);
    expect(copy).toStrictEqual(structuredClone(parsed));
    copy.initial.length = 0; copy.entities[0]!.id = 'elsewhere';
    expect(PlainCopy.of(parsed)).toStrictEqual(structuredClone(parsed));
    expect(parsed.entities[0]!.id).not.toBe('elsewhere');
  });
  it('keeps what is one object in two places one, a ring among them, and thaws what was frozen', () => {
    const span = Object.freeze({ line: 3, file: undefined }), ring: { of: object[]; self?: object } = { of: [span, [span, null, 'a', 0]] };
    ring.self = ring;
    const copy = PlainCopy.of(ring);
    expect(copy).toStrictEqual(structuredClone(ring));
    expect([copy.self === copy, copy.of[0] === (copy.of[1] as object[])[0], Object.isFrozen(copy.of[0])])
      .toEqual([true, true, false]);
  });
  it('is a value itself where it is given one', () => {
    expect([PlainCopy.of(4), PlainCopy.of('a'), PlainCopy.of(null), PlainCopy.of(undefined)]).toEqual([4, 'a', null, undefined]);
  });
});
