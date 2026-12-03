import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold in the barrow (the owner's play of 3
// December, OR-7351: inside the barrow the crown's aim had no gold at the forecourt, the cross-chamber or the
// back-stone for seven to twenty-two acts, on every seed, its way on the portal stone's counterweight drawn plain).
// Two causes, each pinned here on a hold of its own. A keeper met in a room off the aim's way (the robbers' camp off
// the forecourt) had set the whole aim aside (AimAside), so the counterweight, the lead's own step, was never gilded;
// and gilded, an opener's act inside it was led only as the place's own, so no client drew it gold. And further in,
// nothing within known to hold what the aim waits on, the rooms were a frontier with nothing gold at all: the way on
// into a room not yet been to is now the step, the frontier said beside it.
const hold = (aim: string, at: string, keeper = true) => `
  Place hill "the hill" is wilderness at 0, 0.
  Place hold "the old hold" is site within hill at 1, 0.
  Place mouth "the forecourt" is room within hold at 0, 0 indoors.
  Place camp "the robbers' camp" is room within hold at 0, 1 indoors.
  Place back "the back room" is room within hold at 1, 0 indoors.
  Place below "the vault below" is room within hold at 1, 1 indoors.
  Place hillside "the hillside" is room within hill at 0, 0 outdoors.
  Passage gate "the hold's gate" is door between hillside and mouth.
  Passage camp_way "the camp opening" is doorway between mouth and camp.
  Passage back_way "the back opening" is doorway between mouth and back.
  Passage stair "the stair down" is stair between back and below opening when state(wheel, turning) "The stair is shut under a slab.".
  Thing wheel "the portal stone's counterweight" at back {
    State still "A counterweight hangs in the wall, jammed.". State turning "The counterweight is free, and the slab is up.".
    Change turn "Lever the jammed counterweight free" from still to turning.
  }
  Company party "You" of 1 at ${at}.
  ${keeper ? `Person conger "the conger" at camp {
    Role "a sea-eel thicker than a man's arm". Species eel. Numbers 1. Level 5. Temperament territorial. Lair camp.
    Warns "A grey back as long as you are rolls past the chain.".
  }
  Initially Assert been(party, camp).` : ''} Initially Assert been(party, mouth).
  ${aim}
  Goal false.`;
const vault = 'Objective vault when not been(party, below) toward below "Go down into the vault under the old hold.".';
const crown = 'Relation raised(). Objective crown when not raised() toward hold "Bring the crown up out of the old hold.".';
const party = [{ name: 'Ilse', raceId: 'elf' as const, classId: 'mage' as const }];
describe('World › Gold in the barrow', () => {
  it('gilds the counterweight that opens the aim\'s way, a keeper met off that way setting nothing aside', async () => {
    const t = await Tiny.start(hold(vault, 'back'), { party, horizon: ['probing', 'inhabitants'] });
    t.follow('vault');
    expect(String((t.glance.continuance as { said?: string } | undefined)?.said ?? '')).not.toMatch(/^Your aim waits/);
    const [step] = t.gold;
    expect(step?.label).toMatch(/counterweight/);
    // Its act inside drawn in the aim's gold, as every client folds it (Attest: what an opener is led for inside).
    const inside = step?.inside?.find(x => x.command === step.command) ?? step;
    expect(inside?.aspects).toContain('undertaking');
  });
  it('leads further in by gold where nothing within is known to hold what the aim waits on', async () => {
    const t = await Tiny.start(hold(crown, 'mouth', false), { party, horizon: ['probing', 'inhabitants'] });
    t.follow('crown');
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded',
      said: 'Nothing here is known to hold what your aim waits on: the old hold is still to be explored.' });
    expect(t.gold.map(a => a.command)).toEqual(['go(t__back_way,t__back)']);
  });
});
