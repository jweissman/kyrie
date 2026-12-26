import { describe, expect, it } from 'bun:test';
import { Threshold } from '../../src/presentation/threshold';
import { WayNames } from '../../src/presentation/way-names';
import type { ExitRow, Screen } from '../../src/presentation/screen-types';

// A way on that only something barred would cross is said with what the company needs: a ranger alone at Ironkeep
// had found push, pull, listen and search empty, and only the way out (the terminal's human session, 15 November).
const exit = (over: Partial<ExitRow>): ExitRow => ({ id: 'exit:in', kind: 'exit', name: 'the bailey',
  destination: { id: 'bailey', name: 'the bailey', kind: 'room' }, transition: 'enter', passage: 'arch',
  visited: false, acts: [], ...over } as ExitRow);
const heave = { key: '0:Heave', label: 'Heave the portcullis up and wedge it', does: 'change_thing',
  disabled: 'Needs brawn: no one in the company can use it now.' };
const go = { key: '0:Go', label: 'Go', command: 'go(gate,keep)', does: 'go', moves: true };
const screen = (exits: ExitRow[], site = true) => ({ place: { id: 'gate' }, exits,
  path: site ? [{ id: 'keep', kind: 'site' }] : [{ id: 'town', kind: 'settlement' }] }) as unknown as Screen;

describe('a barred way on', () => {
  it('says what crossing it needs, in a site', () => {
    expect(Threshold.barred(screen([exit({ acts: [heave] as never }), exit({ acts: [go] as never })]), new Set()))
      .toEqual(['Heave the portcullis up and wedge it: needs brawn']);
    expect(Threshold.barred(screen([exit({ way: 'a breach in the curtain wall',
      blocked: 'You would need climbing or a coil of rope.' })]), new Set()))
      .toEqual(['A breach in the curtain wall: needs climbing or a coil of rope']);
  });
  // "The causeway: The sea is over it" had kept its sentence's capital after the colon; a name keeps its own.
  it('says what shuts it as the rest of a sentence, a name with its capital still', () => {
    const shut = (blocked: string) => Threshold.barred(screen([exit({ way: 'the causeway', blocked })]), new Set())[0];
    expect(shut('The sea is over it.')).toBe('The causeway: the sea is over it');
    const morrow = [{ type: 'group', name: 'Morrow, a captain' }, { type: 'group', name: 'You' }];
    expect(['Morrow holds the grate.', 'You cannot lift it.', 'It is nailed shut.'].map(s => WayNames.clause(s, morrow)))
      .toEqual(['Morrow holds the grate.', 'you cannot lift it.', 'it is nailed shut.']);
  });
  it('says nothing of a way open, taken, or out in a town the aim does not name', () => {
    expect(Threshold.barred(screen([exit({ acts: [heave, go] as never })]), new Set())).toEqual([]);
    expect(Threshold.barred(screen([exit({ acts: [heave] as never, visited: true })]), new Set())).toEqual([]);
    expect(Threshold.barred(screen([exit({ acts: [heave] as never })], false), new Set())).toEqual([]);
    expect(Threshold.barred(screen([exit({ acts: [heave] as never })], false), new Set(['gate']))).toHaveLength(1);
  });
});
