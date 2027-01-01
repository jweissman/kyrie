import { describe, expect, it, spyOn } from 'bun:test';
import { PlayTool } from '../../src/cli/play-tool';
import { ScreenModel } from '../../src/ui/screen-model';
import { Narrator } from '../../src/presentation/narrator';
import { Pursuit } from '../../src/session/pursuit';
import { HeldActs } from '../../src/presentation/held-acts';
import { AimLeading } from '../../src/presentation/aim-lead';
import { SiteOutsides } from '../../src/presentation/site-outsides';
import { RegionIds } from '../../src/region-ids';
import { Tiny } from '../support/tiny';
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
    // Nor the way that the page says is the followed aim's, at a risk, nor its step (OR-12370): neither had a row
    // beside the errand. The step stays where it leads; the way at a risk is after whatever else there is.
    const named = (continuance: object) => rows(HeldActs.with({ acts: [way('hill'), green], pull: offered,
      continuance: continuance as never }, screen(true)));
    const risk = (to: string) => ({ kind: 'frontier', said: `Your aim's way on is exit:${to}, at a risk.` });
    const kept = ['follow:rescue', 'exit:hill', 'exit:green'], left = ['follow:rescue', 'exit:hill'];
    expect([named(risk('green')), named(risk('hill'))]).toEqual([kept, left]);
    const found = act('gem#look', 'spoils', 3), first = HeldActs.with({ acts: [green, found], pull: offered,
      before: HeldActs.idle, continuance: risk('green') as never }, screen(true));
    expect(rows(first)).toEqual(['gem#look', 'follow:rescue', 'exit:green']);
    expect(['step', 'gilded', 'led'].map(kind => named({ kind, witness: 'exit:green' }))).toEqual([kept, kept, kept]);
    expect(named({ kind: 'step', witness: 'exit:hill' })).toEqual(left);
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

// One set aside for the aim that waits is not taken up in its place while anything else is led (the spiders' nest and
// the finding of one's feet had been, by turns, for thirty acts); but with nothing led at all it is offered again. In
// the Lull, its bridge to be mended on a working day and the village seen out, a monk had stood with no row led, the
// word to be brought home from the barrow set aside for the bridge. And at once where nothing the company knows of
// bears on the one followed, a way not yet gone led or none (OR-12237): six led lives of a hundred moves changed their
// aim no oftener for it, and the pages on which nothing bore went from 23 to 1 in a1.
describe('an aim set aside for one that waits', () => {
  it('is offered again where nothing known bears on that one, and not where anything does', async () => {
    const t = (await Tiny.start(`
  Place green "the market-place" is room outdoors.
  Place forge "the forge" is room indoors.
  Passage forgedoor "the forge door" is doorway between green and forge.
  Person clerk "the clerk" at green { Role "the levy's clerk". Peaceable. }
  Entity anvil: thing "the anvil". Initially Assert at(anvil, forge).
  Relation paid(group). Relation rung(group).
  Action ring(actor: group, site: place) "Ring the anvil" {
    Requires able(actor) and at(actor, site) and at(anvil, site). On success { Assert rung(actor). } }
  Objective levy when not paid(party) toward clerk "The clerk will take his seal for the levy.".
  Objective high when not rung(party) toward forge "Ring the anvil at the forge.".
  Company party "You" of 1 at green.
  Goal paid(party).`, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('high').follow('levy');
    const led = () => t.glance.acts.map(a => a.choice), pages = [led()];
    for (const to of ['forge', 'green', 'forge', 'green']) {
      await t.perform(`go(t__forgedoor,t__${to})`); pages.push(led());
    }
    expect(pages.map(p => p.length > 0)).toEqual(pages.map(() => true));
    expect(pages.map(p => p.includes('follow:t__high'))).toEqual([true, false, true, false, true]);
  });
});

// Which of the aims held is offered to be taken up is chosen by where each leads, and none is offered while one is
// followed: every one of them had been led all the same on every page of a followed life, to be put in an order that
// nothing asked for, half of what leading cost a turn (OR-12624).
describe('the aims held beside one followed', () => {
  const yard = `
    Place yard "the yard" is room outdoors.
    Place mill "the mill" is room outdoors.
    Place ford "the ford" is room outdoors.
    Passage lane "the lane" is path between yard and mill.
    Passage track "the track" is path between mill and ford.
    Company party "You" of 1 at yard.
    Objective walk when not been(party, mill) toward mill "Go to {mill}.".
    Objective wade when not been(party, ford) toward ford "Go to {ford}.".
    Goal false.`;
  it('are led nowhere, and led again as soon as none is followed', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), lead = spyOn(AimLeading, 'lead');
    const led = async () => {
      lead.mockClear(); await t.perform('wait'); expect(t.look().glance.acts).not.toEqual([]);
      return [...new Set(lead.mock.calls.map(([, , def]) => def.id))].sort();
    };
    try {
      expect(await led()).toEqual(['t__wade', 't__walk']);
      expect(t.leaf.glance!.acts.some(a => a.aim === 't__walk')).toBe(true);
      t.follow('walk');
      expect(await led()).toEqual(['t__walk']);
    } finally { lead.mockRestore(); }
  });
});
