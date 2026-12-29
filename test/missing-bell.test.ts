import { describe, expect, it } from 'bun:test';
import { StandingTown as S } from './support/standing-town';
import type { Tiny } from './support/tiny';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { StagedSituations } from '../src/campaign/staged-situations';
import { Pursuit } from '../src/session/pursuit';
import { ModuleWriter } from 'kyr-lang';

// The missing bell (DR-416; data/situations/missing-bell, a brick staged by data/generation/town/bond.kyrt): what is
// said of the shrine's bell before it is found, and what is met a night after it is hung, sold or kept. Finnan, before
// a roomful of people, says a tinker had it: he heard it ring. He is honest, and wrong. Levan, who buys that tinker's
// pans, was never offered a bell; and the bell, looked at closely, has its clapper tied. In the fragment of the first
// town (StandingTown), each account broken in the brick's own script and the property seen to fail.
const script = StagedSituations.script('missing-bell');
class Bell {
  static async start(edit?: (scene: string) => string): Promise<Tiny> {
    const source = NodeBundleSource.shared, at = source.resolve(script);
    const base = edit && new OverlayBundleSource(source, { [script]: edit(await source.read(at)) });
    return S.start(S.nature('provider'), undefined, 30, base);
  }
  static readonly found = ['?^Take your leave', 'To the green', '>t__oak_ud', 'Search here', 'Take', '>t__oak_green'];
  static readonly told = ["To Finnan's house", '^Ask Finnan about the shrine\'s bell'];
  static readonly night = ['Wait until dark', 'Wait until first light'];
  static offers(t: Tiny, words: RegExp): boolean { return S.labels(t).some(l => words.test(l)); }
  static note(t: Tiny, words: string) {
    const k = t.screen.knowledge.find(x => x.text.includes(words));
    return k && [k.kind, k.how.split(', Day')[0]];
  }
  static async said(t: Tiny, ...steps: string[]): Promise<string> {
    const from = t.journey.taken.length;
    await t.play(...steps);
    return t.journey.taken.slice(from).map(x => x.told ?? '').join(' ');
  }
}
describe('the missing bell', () => {
  it('is told of by a witness as told, never as so, and Levan is asked of a tinker only by who has heard of one',
    async () => {
      const t = await Bell.start();
      await t.play('To the green', "To Levan's store");
      expect(Bell.offers(t, /tinker/)).toBe(false);
      await t.play('To the green');
      expect(await Bell.said(t, ...Bell.told)).toMatch(/'A tinker,' says Finnan\. 'He went by with a sack/);
      expect(Bell.note(t, 'A tinker went by')).toEqual(['reported', 'Finnan, herb-wife, told you']);
      // And of a tinker asked after, whom to ask is kept, and is an aim once it is chosen (OR-12254).
      const ask = 'Ask Levan, keeper of the store at Oakhythe, about the tinker.';
      expect(t.screen.askedAfter?.map(a => [a.text, a.told.split(':')[0]])).toEqual([[ask, 'Finnan told you']]);
      Pursuit.follow(t.campaign, t.screen.askedAfter![0]!.id); t.look();
      expect(t.screen.askedAfter).toBeUndefined();
      expect(t.screen.aims?.find(a => a.followed)?.text).toBe(ask);
      await t.play('?^Take your leave', 'To the green', "To Levan's store");
      expect(t.journey.choices().find(c => /Ask Levan about the tinker/.test(c.label))).toBeDefined();
      expect(await Bell.said(t, '^Ask Levan about the tinker')).toMatch(/'He never offered me a bell\.'/);
      // The one account put to the other: he has heard it, and holds to his own.
      await t.play('?^Take your leave', 'To the green', "To Finnan's house");
      expect(await Bell.said(t, '^Tell Finnan that Levan')).toMatch(/'I know a bell from a pan,' says Finnan/);
      expect([S.holds(t, 'believes', 't__oak_innkeeper', 'toakmissing__tinker'), Bell.note(t, 'A tinker went by')?.[0]])
        .toEqual([true, 'reported']);
    });
  it('looked at closely, overturns what was told of it, and the telling is kept as it was made', async () => {
    const look = async (edit?: (scene: string) => string) => {
      const t = await Bell.start(edit);
      await t.play('To the green', ...Bell.told, ...Bell.found);
      expect(Bell.note(t, 'A tinker went by')?.[0]).toBe('reported');
      await t.play('Look closely');
      return [Bell.note(t, 'took the shrine\'s bell down herself')?.[0], Bell.note(t, 'A tinker went by')];
    };
    expect(await look()).toEqual(['seen', ['mistaken', 'Finnan, herb-wife, told you, and was wrong']]);
    // Broken: the pocket telling against nothing, the company goes on having it from Finnan.
    expect(await look(s => s.replace('It never rang on the way.; refutes the tinker', 'It never rang on the way.')))
      .toEqual(['seen', ['reported', 'Finnan, herb-wife, told you']]);
  });
  // Seen by who had never been told of a tinker, it had been "So the tinker threw it away", and then "Woundwort closes
  // cuts" (the blind returner of 27 December, P240 to P242; OR-12603, OR-12604).
  it('seen in the pack of a company told of no tinker, is their mother\'s, and what they ask about before all else',
    async () => {
      const t = await Bell.start();
      await t.play(...Bell.found);
      expect(await Bell.said(t, "To Finnan's house"))
        .toMatch(/'That was my mother's,' says Finnan, seeing the bell\. 'A tinker went off with/);
      expect(Bell.note(t, 'A tinker went by')).toEqual(['reported', 'Finnan, herb-wife, told you']);
      expect(S.holds(t, 'bringsTheirs', 't__oak_innkeeper', 'party')).toBe(true);
      expect(await Bell.said(t, '^Talk to Finnan')).toMatch(/'Where was her bell\?'/);
      expect(await Bell.said(t, '^Say it was under the bottom step')).toMatch(/'Then he followed her down,'/);
      await t.play('?^Take your leave', 'To the green', "To Levan's store");
      expect(Bell.offers(t, /Ask Levan about the tinker/)).toBe(true);
    });
  it('told to the witness, has them own to it before the room, and make it good a day later', async () => {
    const t = await Bell.start();
    await t.play('To the green', ...Bell.told, ...Bell.found);
    expect(await Bell.said(t, "To Finnan's house")).toMatch(/'So the tinker threw it away,' says Finnan, seeing/);
    // Their mother's, it is not a thing they would buy; and not looked at, there is nothing to tell them.
    expect(Bell.offers(t, /^Sell|hand-bell to Finnan/)).toBe(false);
    expect(Bell.offers(t, /how the clapper was tied/)).toBe(false);
    const before = S.standing(t, 'innkeeper');
    expect(await Bell.said(t, 'Look closely', '^Tell Finnan how the clapper was tied'))
      .toMatch(/Nobody in the room says anything\. 'Then it was pans\. I have called that man a thief in here/);
    expect(S.standing(t, 'innkeeper') - before).toBe(1);
    expect(S.holds(t, 'believes', 't__oak_innkeeper', 'toakmissing__tinker')).toBe(false);
    expect(await Bell.said(t, ...Bell.night)).toMatch(/'I found the tinker, and told him what I had called him,'/);
    expect(S.holds(t, 'holding', 'party', 'pot')).toBe(true);
  });
  it('left unsaid, has the tinker turned from the door', async () => {
    const t = await Bell.start();
    await t.play(...Bell.found, "To Finnan's house");
    expect(await Bell.said(t, ...Bell.night)).toMatch(/'The tinker was by,' says Finnan\. 'I shut the door on him\.'/);
    // Said late, it is owned to all the same.
    await t.play('Look closely', '^Tell Finnan how the clapper was tied');
    expect(await Bell.said(t, ...Bell.night)).toMatch(/'I found the tinker/);
  });
  it('is answered for by its keeper on a later day: hung, a bed for nothing; kept, none until it hangs', async () => {
    const hung = await Bell.start(), bed = (t: Tiny) => ['onTheHouse', 'refusesService'].map(r =>
      S.holds(t, r, 't__oak_priest', 'party'));
    await hung.play(...Bell.found, 'To the shrine of Lugh', '^Give Samwise the bell');
    expect(bed(hung)).toEqual([false, false]);
    expect(await Bell.said(hung, ...Bell.night)).toMatch(/'The bell woke the whole green this morning,'/);
    expect(bed(hung)).toEqual([true, false]);
    const kept = await Bell.start();
    await kept.play(...Bell.found, "To Finnan's house", ...Bell.night, 'To the green');
    expect(await Bell.said(kept, 'To the shrine of Lugh')).toMatch(/'Finnan tells me you have the bell,' says Samwise\. 'There is no bed/);
    expect(bed(kept)).toEqual([false, true]);
    await kept.play('^Give Samwise the bell');
    expect(bed(kept)).toEqual([false, false]);
    // Kept and shown to nobody, there is nobody to tell her.
    const hidden = await Bell.start();
    await hidden.play(...Bell.found, ...Bell.night);
    expect(await Bell.said(hidden, 'To the shrine of Lugh')).not.toMatch(/you have the bell/);
  });
  // Sold for three coin by whoever sells what it finds, it had shut the first town's one bed for the rest of the life:
  // the keeper said it was for sale, and nobody sold it (OR-11840).
  it('sold, makes its keeper\'s bed dear and never shut, and is bought back where she says it is for sale', async () => {
    const t = await Bell.start(), fee = () => t.world.number(ModuleWriter.call('fee', 't__oak_priest_lodging'));
    const beds = () => t.journey.choices().filter(c => /^take_lodging\(/.test(c.command)).length;
    await t.play(...Bell.found, "To Levan's store", '?^Talk to Levan', '?^Say you wanted more light',
      'Sell › A bronze hand-bell', '?^Take your leave', 'To the green');
    expect(await Bell.said(t, 'To the shrine of Lugh')).toMatch(/for sale at Levan's\. A bed here is six coin to you/);
    expect([fee(), beds(), S.holds(t, 'refusesService', 't__oak_priest', 'party')]).toEqual([6, 1, false]);
    await t.play('To the green', "To Levan's store", '?^Talk to Levan');
    const had = S.coin(t, 'party'), asked = t.world.number(ModuleWriter.call('price', 't__oak_shrine_bell'));
    await t.play('^Buy › A bronze hand-bell', '?^Take your leave');
    expect([had - S.coin(t, 'party') === asked && asked > 3, S.holds(t, 't__oak_bell_sold'), S.holds(t, 'keeps', 't__oak_merchant', 't__oak_shrine_bell')])
      .toEqual([true, false, false]);
    // Bought back, it is led on to her, and hung makes the bed what it was.
    expect(t.look().glance.acts[0]?.label).toBe('Set out to take the shrine\'s bell to Samwise');
    await t.play('To the green', 'To the shrine of Lugh', '^Give Samwise the bell');
    expect([fee(), S.holds(t, 't__oak_shrine_bell_hung')]).toEqual([1, true]);
  });
  it('sold, is laid at the tinker\'s door, until the company says whose doing it was', async () => {
    const t = await Bell.start();
    await t.play(...Bell.found, "To Levan's store", '?^Talk to Levan', '?^Say you wanted more light',
      'Sell › A bronze hand-bell', '?^Take your leave', 'To the green');
    expect(await Bell.said(t, "To Finnan's house")).toMatch(/on a shelf,' says Finnan\. 'The tinker sold it, then\.'/);
    expect(await Bell.said(t, '^Tell Finnan it was you who sold it')).toMatch(/'Then I have called the wrong man a thief/);
    expect(S.holds(t, 'believes', 't__oak_innkeeper', 'toakmissing__tinker')).toBe(false);
  });
});
