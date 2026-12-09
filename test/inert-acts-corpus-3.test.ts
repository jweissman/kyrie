import { describe, it } from 'bun:test';
import { InertCensus } from './support/inert-census';

// Acts that change nothing that matters, over every authored adventure (AU-56; the kinds and the lint's advice on a
// fragment: test/small/inert-acts), held to a baseline that can only fall: part 3 of 4, every fourth campaign
// (InertCensus.parts), so that CI's shards take the corpus apart.
describe('acts that change nothing that matters, in every authored adventure (part 3 of 4)', () => {
  it('adds none to the authored adventures, and one mended leaves the baseline', async () => {
    await InertCensus.held(2);
  }, 60000);
});
