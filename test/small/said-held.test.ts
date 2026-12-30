import { describe, expect, it } from 'bun:test';
import { ClaimGround } from '../../scripts/census/claim-ground';
import { Claims } from '../../scripts/census/claims';
import { SaidHeld } from '../../scripts/census/said-held';

// The count of what is said and not held (OR-13583): what is a claim, and what stands behind one. The whole of the
// first village's templates are test/said-held's.
describe('what is said and not held', () => {
  it('reads who did, is, has or does what, and leaves what is told as told', () => {
    expect(['Nemo sold you a map.', 'She lives above the mill.', 'He owes you a favour.', 'She never sleeps.', 'The pass is shut.',
      'They say he sold his own horse.', 'Has he sold it?', 'The Delvers walled up the stair.', 'Oak is dear.']
      .map(s => Claims.of('speech', s))).toEqual(['did', 'where', 'has', 'habit', 'stands', 'told', 'told', 'told', undefined]);
  });
  it('takes what is seen now for itself, and what somebody did before for a claim', () => {
    expect(['A bench stands by the wall.', 'He wipes the counter.', 'Nobody has burned here for years.']
      .map(s => Claims.of('narration', s))).toEqual([undefined, undefined, 'did']);
  });
  it('finds what a sentence is said under: the world, the Book alone, or that somebody is there', () => {
    const topic = (when: string, then = '') => ClaimGround.of(ClaimGround.stated(
      [`  Topic t_x with t_smith "Ask" when ${when} once {`, '    Says "He sold it.".', `    On discuss { ${then} }`, '  }'], 1));
    expect([topic('state(t_gate, open)'), topic('true', 'Give t_map to actor. Decrease quantity(t_smith, gold) by 1.'),
      topic('true', 'Assert knows(actor, t_fact).'), topic('able(t_smith) and at(t_smith, t_smithy)')])
      .toEqual(['held', 'held', 'noted', 'bare']);
  });
  // Only how an old acquaintance knew them and what they want, until those are played (OR-13581).
  it('finds nothing of the village\'s own held by nothing but its old acquaintances', () => {
    const bare = SaidHeld.bare(SaidHeld.judged(SaidHeld.village));
    expect(bare.filter(j => !/(?:backgrounds|old-ties)\.json$/.test(j.file)).map(j => j.text)).toEqual([]);
  });
});
