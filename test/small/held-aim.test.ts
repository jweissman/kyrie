import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../src/cli/play-tool';
import { ScreenModel } from '../../src/ui/screen-model';
import { Narrator } from '../../src/presentation/narrator';
import { Pursuit } from '../../src/session/pursuit';
import { HeldActs } from '../../src/presentation/held-acts';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import { RegionIds } from '../../src/region-ids';
import type { Promoted } from '../../src/presentation/glance-types';

// Promise fidelity's held why (the lead's ruling on PF-03): someone another aim names is led for that aim only by what
// serves it, and says which aim. Two errands in a yard: the lane followed, Halm's lost ring held; Halm is led for the
// ring, by the question that teaches where it was lost, not the first question he has (where the road goes).
describe('an aim held beside the one followed', () => {
  it('leads its person for it, by the question that serves it, and says which aim', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['test/fixtures/single/errands.kyr', '--as',
      'human/warrior/Wynn']));
    const c = journey.session.campaign;
    Pursuit.follow(c, 'errands__walk');
    const halm = Narrator.leaf(c, ScreenModel.build(c)).glance!.acts.find(a => a.subject === 'errands__halm')!;
    expect([halm.why, halm.aim, halm.for]).toEqual(['held', 'errands__ring', 'errands__ring']);
  });
});

// An adventure come to is gone into (OR-8125): on s4 the town led a mage to the way into the vale of the Wray, where
// the way on had no reason to lead and the barrow's rescue, held since, was first of the four, and she went back down
// the barrow. In an adventure and at its way in, an aim of elsewhere is offered after what the place leads with.
describe('an aim of elsewhere, in an adventure', () => {
  const act = (choice: string, why: Promoted['why'], tier: Promoted['tier']) => ({ choice, why, tier, label: choice,
    facets: [], aspects: [], marks: [] }) as unknown as Promoted;
  const pull = act('follow:region__rescue', 'held', 1), rows = (x: Promoted[]) => x.map(a => a.choice);
  const acts = [act('danger', 'danger', 0), act('in', 'deeper', 1), act('smith', 'life', 3), act('back', 'out', 3)];
  it('is after the place\'s own leads and before its ways out; else after what is urgent alone', () => {
    expect(rows(HeldActs.with({ acts, pull, before: HeldActs.bare }))).toEqual(['danger', 'in', 'smith', pull.choice, 'back']);
    expect(rows(HeldActs.with({ acts, pull }))).toEqual(['danger', pull.choice, 'in', 'smith', 'back']);
    expect(rows(HeldActs.with({ acts: [acts[3]!], pull, before: HeldActs.bare }))).toEqual([pull.choice, 'back']);
  });
  it('is last of the four at most, never off the page', () => {
    const four = [acts[1]!, acts[2]!, act('a', 'asked', 3), act('b', 'sign', 3)];
    expect(rows(HeldActs.with({ acts: four, pull, before: HeldActs.bare })).indexOf(pull.choice)).toBe(3);
  });
  it('beside an aim that waits, takes no way it leads by off the page where that is all there is', () => {
    const way = (to: string, why: Promoted['why'] = 'held') => ({ ...act(`exit:${to}`, why, 3), exit: `exit:${to}` });
    const offered = { ...pull, choice: 'follow:rescue', aim: 'rescue' } as Promoted, green = way('green');
    const screen = (followed: boolean) => ({ aims: [{ id: 'rescue', places: ['green'] },
      { id: 'tower', ...followed ? { followed: true } : {} }] }) as unknown as Parameters<typeof HeldActs.with>[1];
    const held = (its: Promoted[], followed: boolean) =>
      rows(HeldActs.with({ acts: its, pull: offered, before: HeldActs.idle }, screen(followed)));
    expect(held([green], true)).toEqual(['follow:rescue', 'exit:green']);
    expect(held([way('hill'), green], true)).toEqual(['exit:hill', 'follow:rescue']);
    expect(held([green], false)).toEqual(['follow:rescue']);
    // And comes before a way led only as the way on to what has not been.
    expect(held([way('hill', 'onward')], true)).toEqual(['follow:rescue', 'exit:hill']);
  });
  it('has the way toward it behind the way on too, and a way within the adventure where it was', () => {
    const way = (to: string, why: Promoted['why']) => act(`exit:${to}`, why, 1);
    const shop = way('region__s1_shop', 'held'), on = way('pwray__road', 'deeper'), hall = way('pwray__hall', 'held');
    const its = (place: string) => place === 'pwray__hall' || place === 'pwray__road';
    expect(rows(HeldActs.within([shop, hall, on, acts[3]!], its)))
      .toEqual([hall, on, shop, acts[3]!].map(a => a.choice));
    expect(rows(HeldActs.within([shop, on], its))).toEqual([on, shop].map(a => a.choice));
    expect(rows(HeldActs.within([hall, on], its))).toEqual([hall, on].map(a => a.choice));
  });
  it('is beside a way on into the adventure, which its way in in the town\'s wild goes into', () => {
    const at = 'region__way_wray', byId = new Map(), world = { related: () => [] } as never;
    expect(RegionIds.door(at)).toBe('pwray');
    const into = (from: string, id: string) => SiteOutsides.entered({ world, byId, from, town: true }, { id });
    expect([into(at, 'pwray__road'), into(at, 'region__s1_wood_edge'), into('region__s1_wood_edge', 'pwray__road')])
      .toEqual(['pwray', undefined, undefined]);
  });
});
