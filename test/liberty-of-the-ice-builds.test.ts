import { describe, expect, it } from 'bun:test';
import { Pellam, home } from './support/pellam';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 1 test).

// Who the protagonist is changes what they can do on the ice: not a number on a roll, but another way through
// (doc/adventures/liberty-of-the-ice/06-builds.md (archived: docs-prune-2026-12-28)). Each journey is one person,
// alone. The two principal approaches,
// for a liar and for a plain strong back, are in test/liberty-of-the-ice.test.ts; the thief's and the scholar's
// settlements there too.
const as = (classId: string, backgroundId: string) => Pellam.start(home, 'lisk', Pellam.one(classId, backgroundId));

describe('The Liberty of the Ice: who you are', () => {
  it('a priest is lent the old register as one of the cloth, for nothing, and reads the alderman\'s first wedding', async () => {
    const g = await as('cleric', 'acolyte'), before = g.gold();
    await g.fixture('cleric');
    expect(g.knows('gosling_wed')).toBe(true);
    expect(g.gold()).toBe(before);
    const lay = await Pellam.start();
    await lay.play('go:swan_lane', 'Shake on a penny a stair', 'go:freezeland', 'Ask her for your purse back', 'go:chapel', 'Ask Parson Doody whether');
    expect(lay.j.offers('as one of the cloth')).toBe(false);
  }, 300000);

});
