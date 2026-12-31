import { describe, it } from 'bun:test';
import { AtOnce } from './support/at-once';

// A press made at once after a life's first page (test/support/at-once), a file to each world, so that they run apart.
describe('a press made at once after a life\'s first page', () => {
  it('comes to the page one made later does', () => AtOnce.same('a1'), 300000);
  it('comes to the same world, faces and words whichever way the clock has it',
    () => AtOnce.whicheverClock('a1'), 300000);
});
