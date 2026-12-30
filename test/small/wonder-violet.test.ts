import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { Fold } from '../../src/presentation/fold';
import { TimeRow } from '../../src/frame/time-row';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// A wonder (a marvel, `Marvel.`, met by a change) is drawn violet, the atlas's uncanny (the owner, 15 November: "there
// are basically no wonders"): the act that meets it carries the wonder aspect, and the aspect's promise
// (RunnerFidelity: it brings its change) holds. (This had pinned the producer as the thing's `wonder_…` id, which only
// the generators write; the marvel is now typed, as its author declares it: AT-01, test/small/marvel-typed.)
const glade = `
  Place glade "the glade" is room outdoors.
  Company party "You" of 1 at glade.
  Thing wonder_stone "a standing stone humming" at glade is scenery {
    Marvel.
    State unwoken "A standing stone hums, very low, a note you feel in your teeth.".
    State woken "The stone is quiet, and warm to the hand.".
    Change meet "Lay a hand on the humming stone" from unwoken to woken.
  }
  Observe wonder_stone_seen at glade when state(wonder_stone, unwoken) "A standing stone hums, very low.".
  Goal false.`;
// A marvel of more than one act: each is a row of the scene (DR-397), and the one that meets it bears what its likeness
// does (the adit's seam, kept by kindling it: OR-10745, seen when the two were folded under the seam's own row).
const drift = `
  Place drift "the old drift" is room.
  Company party "You" of 1 at drift.
  Thing seam "a seam of pale ore" at drift is scenery {
    Marvel.
    State dull "A seam of pale ore runs through the rock, dull as bone.".
    State kindled "The seam burns cold and blue the length of the drift.".
    State chipped "The seam is chipped where the pick went in.".
    Change kindle "Hold the flame to the seam" from dull to kindled.
    Change strike "Strike the seam with the pick" from dull to chipped.
  }
  Observe seam_seen at drift when state(seam, dull) "A seam of pale ore runs through the rock.".
  Goal false.`;
// One that offers nothing but a look (Tries looking.), as five of the authored are: OR-13671.
const sky = `
  Place flats "the flats" is room outdoors.
  Company party "You" of 1 at flats.
  Thing stars "a floor of stars" at flats is scenery {
    Marvel.
    Tries looking.
    State open "The sea-floor lies open to the sky, and is full of stars.".
  }
  Observe stars_looked near stars when tried(stars, looking) "Each star is a pool no wider than your hand.".
  Goal false.`;

describe('a wonder', () => {
  it('is led with its violet aspect, until it is met', async () => {
    const t = await start(glade);
    const act = t.leaf.glance?.acts.find(a => /standing stone/.test(a.label));
    expect(act).toBeDefined();
    expect(act!.aspects).toContain('wonder');
  });
  // Led by its one act, the row is the act's own, and had borne no colour (OR-11084).
  it('is violet on the row that meets it', async () => {
    const t = await start(glade), place = new EngineHost(() => undefined).adopt(t.journey.session).question!.place!;
    const row = place.rows.find(r => /humming stone/.test(r.label))!;
    expect(Fold.mark(place.marks[row.id] ?? [], true)?.tone).toBe('violet');
  });
  // Of its two acts the glance leads the seam for wonder by the one that meets it; no act had been named for that, and
  // the marvel's row bore nothing.
  it('is violet on the row of the act that meets it, of a marvel\'s two, and the other is plain', async () => {
    const t = await start(drift), place = new EngineHost(() => undefined).adopt(t.journey.session).question!.place!;
    const seam = t.leaf.glance?.acts.find(a => a.subject === 't__seam');
    expect([seam?.aspects, seam?.command]).toEqual([['wonder'], 'change_thing(t__seam_kindle)']);
    const kindle = 't__seam/0:Hold the flame to the seam', strike = 't__seam/0:Strike the seam with the pick';
    expect(place.rows.map(r => r.id)).toEqual([kindle, strike, TimeRow.id]);
    const mark = Fold.mark(place.marks[kindle]!, true);
    expect(mark?.tone).toBe('violet');
    expect(mark?.witnesses.map(w => [w.id, w.aspects])).toEqual([['change_thing(t__seam_kindle)', ['wonder']]]);
    expect(place.marks[strike]!.flatMap(m => m.witnesses)).toEqual([]);
    expect(Fold.mark(place.marks[strike]!, true)).toBeUndefined();
  });
  // Nothing it offered but a look, no act met it and it was never violet (the story graph, 30 December: OR-13671).
  it('that offers only a look is violet until it is looked at', async () => {
    const t = await start(sky, { horizon: ['probing'] }), led = () => t.leaf.glance?.acts.find(a => a.subject === 't__stars')?.aspects ?? [];
    expect(led()).toContain('wonder');
    await t.perform('look_closely(t__stars)');
    expect(led()).not.toContain('wonder');
  });
});
