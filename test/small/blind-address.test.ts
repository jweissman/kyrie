import { describe, expect, it } from 'bun:test';
import { BlindAddress } from '../../scripts/cold-play/blind-address';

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
});
