import { describe, expect, it } from 'bun:test';
import { Typography } from '../../src/presentation/typography';

// A speech broken off with a dash closes its mark (OR-7226): the Skirl's "'Forty years she's—' She stops." had been
// set "‘Forty years she’s—‘ She stops.", the mark after the dash read as opening, and every mark after it in the line
// paired wrong. A mark after a dash where no speech is open still opens one.
describe('a mark after a dash', () => {
  it('closes a speech broken off, and the line pairs after it', () => {
    expect(Typography.curl("'Forty years she's—' She stops. She looks at you. 'You'd stand there?'"))
      .toBe('‘Forty years she’s—’ She stops. She looks at you. ‘You’d stand there?’');
    expect(Typography.curl('"Wait—" he said. "No."')).toBe('“Wait—” he said. “No.”');
  });
  it('opens a speech where none is open', () => {
    expect(Typography.curl("He turned—'Run!' she cried.")).toBe('He turned—‘Run!’ she cried.');
    expect(Typography.curl('— "Run!"')).toBe('— “Run!”');
  });
});
