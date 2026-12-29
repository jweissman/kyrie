import { describe, expect, it } from 'bun:test';
import { BlindAddress } from '../../scripts/cold-play/blind-address';
import { BlindPage } from '../../scripts/cold-play/blind-page';

// The blind kit's own word of the world it played (careful-reader-v3-14: about.txt said tovenalu, the life pufopude;
// OR-12963): asked for at the site's front page, whose doors carry no address on, it was dropped there.
describe('a blind session', () => {
  const front = 'https://example.org/kyrie/';
  it('opens the game\'s own page where a world is asked for, and the front page where none is', () => {
    expect(BlindAddress.page(front, '').href).toBe(front);
    expect(BlindAddress.page(front, 'tovenalu').href).toBe(`${front}mono.html?world=tovenalu`);
    expect(BlindAddress.page(`${front}mono.html?render=painted`, 'iscoed').href)
      .toBe(`${front}mono.html?render=painted&world=iscoed`);
  });
  it('says the world the life was played in, once, whatever was asked for', () => {
    const about = 'revision: a\nworld: tovenalu\nbegun: today\n';
    const said = BlindAddress.played(about, '{"seed":"pufopude"}');
    expect(said).toBe(`${about}played: pufopude\n`);
    expect(BlindAddress.played(said, '{"seed":"pufopude"}')).toBe(said);
  });
  // Two misses in one round were one line of the session's, and the player reported a blow that nothing came of
  // (impatient-presser-v3-9, P45 and P146); the page had drawn both.
  it('says a line the page draws twice running as drawn twice', () => {
    const miss = 'You strike at the crocodile with the battleaxe and miss.';
    expect(BlindPage.said({ controls: [{ n: 1, words: 'Strike', lit: true }],
      order: [{ text: miss }, { text: miss }, { text: 'The crocodile snaps.' }, { control: 1 }] }))
      .toBe(`${miss}  (drawn 2 times)\nThe crocodile snaps.\n  [#1] Strike  (lit)`);
  });
  // The creation page draws an ornament no reader is told of: the session stopped at the first press on it (OR-13404).
  it('passes over what is drawn with no words to it, as a page read aloud would', () => {
    expect(BlindPage.said({ controls: [{ n: 1, words: 'Go on' }], order: [{ text: '' }, { control: 1 }] }))
      .toBe('  [#1] Go on');
  });
});
