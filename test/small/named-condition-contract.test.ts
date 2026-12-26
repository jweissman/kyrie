import { describe, expect, it } from 'bun:test';
import { Bearing, ModuleWriter, type Wanted } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Processes } from '../../src/process';
import { PlayerView } from '../../src/presentation/player-view';

// A condition given a name (a Query) has one meaning for every reader, the one it has written out: for the world, where
// it holds or not; and for the page, where an aim is about someone or something, and an act is a step toward it or is
// none (OR-11288). Three kinds, on one fragment, each written out and named:
// - of a thing it names itself (hanging: the rail);
// - of a thing its asker names (hangs(rail));
// - of anyone who answers (helped: somebody sworn to the company who is a healer). It holds or not as the others do;
//   but it names nobody, and an act is a step toward it only where the one that act is of answers all the rest of it:
//   Ann, a healer, once sworn; never Ned, who is none. Where any of several would do, each is a step.
// And asked beside something still to be done, any of them is the aim's guard: when it holds, not its end.
// Each case left failing is wrong in today's engine, for the reason given over it, and names its row. An aim whose
// author says its end (until …) is read by that alone.
const aims = {
  hangingWritten: 'state(rail, hanging)', hangingNamed: 'hanging()', hangingAsked: 'hangs(rail)',
  helpWritten: 'not (sworn(?w, party) and healer(?w))', helpNamed: 'not helped()',
  anyoneWritten: 'not sworn(?w, party)', anyoneNamed: 'not swornOne()',
  besideWritten: 'state(rail, hanging) and memberOf(?m, party)', besideNamed: 'hangingBeside()',
  signalWritten: 'not rung(gate)', signalNamed: 'not answered(gate)',
  guardWritten: 'state(rail, hanging) and not lit(leads)', guardNamed: 'hanging() and not lit(leads)',
  endSaid: 'not lit(leads) until not state(rail, hanging)', endNamed: 'not lit(leads) until not hanging()',
  endEither: 'state(rail, hanging) until rung(gate) or lit(leads)',
};
const gatehouse = `
  Place gate "the gate" is settlement.
  Place road "the gate road" is room within gate outdoors.
  Place leads "the leads" is room within gate outdoors.
  Passage stair "the gate stair" is path between road and leads.
  Company party "You" of 1 at leads.
  Person ned "Ned" at leads { Role "a ferryman". Peaceable. }
  Person ann "Ann" at leads { Role "a herb-wife". Peaceable. }
  Thing rail "the river rail" at road { State hanging "Three men hang under it.". State cut "It is bare.". }
  Relation sworn(group, group). Relation healer(group). Relation lit(place). Relation rung(place). Relation answered(place).
  Initially Assert state(rail, hanging). Initially Assert healer(ann).
  Query hanging() means state(rail, hanging).
  Query hangs(what: entity) means state(what, hanging).
  Query helped() means sworn(?w, party) and healer(?w).
  Query swornOne() means sworn(?w, party).
  Query hangingBeside() means state(rail, hanging) and memberOf(?m, party).
  Query beaconLit() means lit(leads).
  Rule rung_written when lit(leads) and not rung(gate) { Assert rung(gate). }
  Rule rung_named when beaconLit() and not answered(gate) { Assert answered(gate). }
  Action cut_down "Cut the three down from the rail" at leads { Requires state(rail, hanging). Time 1.
    On success { Assert state(rail, cut). } Result "You cut them down.". }
  Action ask_ned "Ask Ned to swear to you" at leads { Requires not sworn(ned, party). Time 1.
    On success { Assert sworn(ned, party). } Result "Ned swears.". }
  Action ask_ann "Ask Ann to swear to you" at leads { Requires not sworn(ann, party). Time 1.
    On success { Assert sworn(ann, party). } Result "Ann swears.". }
  Action light "Light the beacon" at leads { Requires not lit(leads). Time 1.
    On success { Assert lit(leads). } Result "It burns.". }
  ${Object.entries(aims).map(([id, when]) => `Objective ${id} when ${when} "Aim ${id}.".`).join('\n  ')}
  Goal false.`;
type Aim = keyof typeof aims;
const start = () => Tiny.start(gatehouse, { horizon: ['services', 'needs', 'probing', 'inhabitants'] });
const when = (t: Tiny, id: Aim) => t.campaign.module.objectives!.find(o => o.id === `t__${id}`)!;
const open = (t: Tiny, ...ids: Aim[]) => ids.map(id => t.world.test(when(t, id).when));
// One world for whoever only reads it: following an aim changes the page alone.
let shared: Promise<Tiny> | undefined;
const page = () => shared ??= start();
const led = async (id: Aim) => (await page()).follow(id).gold.map(a => a.label);
const about = async (id: Aim) => {
  const t = await page();
  return [...Processes.of(t.campaign, when(t, id)).about].sort();
};

// Every act offered that the aim's process counts a step, whichever of them the page puts first.
const steps = async (id: Aim) => {
  const t = await page(), process = Processes.of(t.campaign, when(t, id));
  return PlayerView.choices(t.campaign).filter(r => process.advancedBy(r.action)).map(r => r.choice.name).sort();
};

describe('a named condition in the world', () => {
  it('holds just when it does written out, before and after: of a thing it names, and of one its asker names', async () => {
    const t = await start();
    expect(open(t, 'hangingWritten', 'hangingNamed', 'hangingAsked')).toEqual([true, true, true]);
    await t.play('Cut the three down from the rail');
    expect(open(t, 'hangingWritten', 'hangingNamed', 'hangingAsked')).toEqual([false, false, false]);
  }, 30000);
  it('and of anyone who answers: Ned sworn, who is no healer, is no help; Ann sworn is', async () => {
    const t = await start();
    expect(open(t, 'helpWritten', 'helpNamed')).toEqual([true, true]);
    await t.play('Ask Ned to swear to you');
    expect(open(t, 'helpWritten', 'helpNamed')).toEqual([true, true]);
    await t.play('Ask Ann to swear to you');
    expect(open(t, 'helpWritten', 'helpNamed')).toEqual([false, false]);
  }, 30000);
});
describe('of a thing the condition names', () => {
  it('leads to the act that ends it, named as written', async () => {
    expect(await led('hangingWritten')).toEqual(['Cut the three down from the rail']);
    expect(await led('hangingNamed')).toEqual(await led('hangingWritten'));
  }, 30000);
  it('and is about that thing (OR-11559)', async () => {
    expect(await about('hangingNamed')).toEqual(await about('hangingWritten'));
  }, 30000);
  it('and leads there with a part beside it that anyone answers (OR-11559)', async () => {
    expect(await led('besideWritten')).toEqual(['Cut the three down from the rail']);
    expect(await led('besideNamed')).toEqual(await led('besideWritten'));
  }, 30000);
  it('and leads there where a rule asks it by its name, a step back (OR-11559)', async () => {
    expect(await led('signalWritten')).toEqual(['Light the beacon']);
    expect(await led('signalNamed')).toEqual(await led('signalWritten'));
  }, 30000);
});
describe('asked beside something still to be done', () => {
  it('is no step undone, by its name', async () => {
    expect(await steps('guardNamed')).toEqual(['Light the beacon']);
  }, 30000);
  it('nor written out (OR-11551)', async () => {
    expect(await steps('guardWritten')).toEqual(['Light the beacon']);
  }, 30000);
});
// Where a `not` is the guard, and what is asked beside it is the end, no reading of the two can tell: the author's own
// word does (Objective … when … until …), and it is held while the one holds and the other does not.
describe('its end said by its author (OR-11551)', () => {
  it('is what is waited on, and nothing beside it, written out or by its name', async () => {
    expect(await steps('endSaid')).toEqual(['Cut the three down from the rail']);
    expect(await steps('endNamed')).toEqual(['Cut the three down from the rail']);
  }, 30000);
  it('and either of two ends is', async () => {
    expect(await steps('endEither')).toEqual(['Light the beacon']);
    const t = await page();
    const calls: readonly Wanted[] = Processes.of(t.campaign, when(t, 'endEither')).waitsOn.calls;
    expect(calls.map(c => `${c.way} ${c.name}`)).toEqual(expect.arrayContaining(['up t__rung', 'up t__lit']));
  }, 30000);
  it('is over as its end comes, and lapses as what it stood on goes', async () => {
    const t = await start();
    expect(open(t, 'endSaid', 'endEither')).toEqual([true, true]);
    await t.play('Light the beacon');
    expect(open(t, 'endSaid', 'endEither')).toEqual([false, false]);
  }, 30000);
});
describe('of a thing its asker names', () => {
  it('leads to the act that ends it, and is about the thing asked of', async () => {
    expect(await led('hangingAsked')).toEqual(await led('hangingWritten'));
    expect(await about('hangingAsked')).toContain('t__rail');
  }, 30000);
});
describe('of anyone who answers', () => {
  it('is about nobody by name: neither Ann nor Ned', async () => {
    for (const id of ['helpWritten', 'helpNamed'] as const) {
      expect((await about(id)).filter(x => /ann|ned/.test(x))).toEqual([]);
    }
  }, 30000);
  it('leads to the one who would answer all of it, and to nobody else, written out (OR-11550)', async () => {
    expect(await led('helpWritten')).toEqual(['Ask Ann to swear to you']);
  }, 30000);
  it('and by its name (OR-11550)', async () => {
    expect(await led('helpNamed')).toEqual(['Ask Ann to swear to you']);
  }, 30000);
  it('has a step in each of them where any one would do, written out', async () => {
    expect(await steps('anyoneWritten')).toEqual(['Ask Ann to swear to you', 'Ask Ned to swear to you']);
  }, 30000);
  it('and by its name, where any one would do (OR-11559)', async () => {
    expect(await steps('anyoneNamed')).toEqual(await steps('anyoneWritten'));
  }, 30000);
  it('looks for its own one, apart from the one its asker looks for (OR-11559)', async () => {
    const named = (await page()).campaign.module.queries.find(q => q.name.endsWith('swornOne'))!;
    const read = Bearing.asked({ kind: 'and', left: ModuleWriter.call('healer', '?w'),
      right: ModuleWriter.call(named.name) }, 'up', name => name === named.name ? named : undefined);
    const sought = (fact: string) => read.find(c => c.name.endsWith(fact))!.args[0];
    expect(sought('healer')).toBe('?w');
    expect(sought('sworn')).not.toBe('?w');
  }, 30000);
});
