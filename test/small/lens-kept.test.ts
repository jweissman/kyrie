import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Frame } from '../../src/creation/protocol';
import type { Lens, Promoted } from '../../src/presentation/glance-types';
import type { ReaderApp } from '../../web/reader/reader-app';
import { Act } from '../../web/reader/stage/act';
import { GlanceStage } from '../../web/reader/stage/glance';
import { Paging } from '../../src/frame/paging';
import { MenuTree } from '../../src/frame/menu-tree';
import { ToldWalk } from '../support/told-walk';
import { ToldContract } from '../support/told-contract';
import { LensWay } from '../support/lens-way';
import { PlayerView } from '../../src/presentation/player-view';
import { LensKept } from '../../src/presentation/lens-kept';
import type { Candidate } from '../../src/presentation/promotion';

// A lens opened never puts a led act a lens away (OR-240: the first blind cold play of the page, P72-73 and P85-86:
// the badger's Attack gone with Look, lifting the prop with Dai only once Talk was put away). What the resting scene
// led with that will not wait (the danger) or carries the aim on (its gold) stays in sight above whichever lens is
// open, in the four's places (Lensed.kept), and is no part of the lens's own mark. Read on the page as it draws each
// lens (GlanceStage.Lens over MenuModel's menu), headlessly, at every lens the rail opens.
const adit = `
  Place adit "the old adit" is room underground.
  Place drift "the drift" is room underground.
  Passage upway "the way up" is passage between adit and drift.
  Place stope "the stope" is room underground. Passage crosscut "a crosscut" is passage between adit and stope.
  Place sump "the sump" is room underground. Passage winze "the winze" is passage between adit and sump.
  Company party "You" of 1 at adit.
  Person badger "an old boar badger" at adit { Role "a badger". Species badger. Level 1. }
  Person dai "Dai" at adit { Role "a boy". Ancestry human. Peaceable. Pronouns he. }
  Thing prop "the fallen prop" at adit { State fallen "A prop lies across the drift.". State lifted "The prop is lifted.".
    Change lift "Lift the fallen prop" from fallen to lifted. }
  Objective out when state(prop, fallen) "Lift the prop.".
  Goal false.`;
const states: [Lens, Record<string, unknown>][] = [['things', { exploring: 'look' }], ['people', { talking: true }],
  ['places', { exploring: 'go' }], ['time', { exploring: 'wait' }]];
const drawn = (t: Tiny, state: Record<string, unknown>, lens: Lens) => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame), menu = QuestionMenu.drawn(frame, 'here', []);
  const app = { state: { frame, open: [], keyed: false, cursor: 0, ...state }, menu,
    props: { query: new URLSearchParams() }, choose: () => undefined, setState: () => undefined,
    hover: () => undefined } as unknown as ReaderApp;
  // Within the lens, where the keys reach its rows (Explorer.key reads `.glance .lens [data-act]`): kept above a lens
  // drawn by focus, a row lit by the arrows had done nothing on Enter (the Slip's way onto the Strand under Wait…,
  // test/skeel-browser).
  const html = renderToStaticMarkup(createElement(GlanceStage.Lens, { app, draw: Act.draw(app), lens }));
  const within = html.slice(html.indexOf('data-lens='));
  return { rows: [...within.matchAll(/data-act="([^"]+)"/g)].map(m => m[1]!), focused: html.includes('lens-focus') };
};
describe('a lens opened', () => {
  it('keeps what will not wait and the aim\'s step in sight above it', async () => {
    const t = await Tiny.start(adit, { horizon: ['conflict', 'probing'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    t.follow('out');
    const four = t.glance.offer!.primary;
    expect(four.find(o => o.continues)?.choice).toBe('t__prop#look');
    expect(four.map(o => o.choice)).toContain('t__badger/0:Attack');
    const forms = new Set<boolean>();
    for (const [lens, state] of states) {
      const { rows, focused } = drawn(t, state, lens), lensed = t.glance.lenses![lens];
      forms.add(focused);
      expect([lens, rows.includes('t__badger/0:Attack'), rows.includes('t__prop/0:Lift the fallen prop')])
        .toEqual([lens, true, true]);
      // In the four's places, and no part of the lens's mark: Look is not red for the badger kept above it.
      expect((lensed.kept ?? []).length + lensed.promoted.length).toBeLessThanOrEqual(4);
      if (lens !== 'people') { expect(lensed.aspects).not.toContain('danger'); }
    }
    // Both of a lens's forms, its rows and by focus (its ways; the hours to wait had been, till none are offered beside
    // a badger that has not let the company be: OR-13020).
    expect([...forms].sort()).toEqual([false, true]);
  });
  // What the lens draws in a thing's place is what its look opens onto, and the check of a lens knows the aim's step
  // there by the act the look leads to (Promoted.for): the three on Wrayford's rail, a grave act its look alone leads
  // to, cut down under Look with the aim's gold on the row, had been counted a step the lens did not reach (talirawe's
  // hero ranger, turn 67; OR-12930).
  it('reaches a grave step of the aim\'s by the act its look leads to', async () => {
    const grave = adit.replace(/Change lift.*lifted\./, '').replace('  Objective', `  Action cut "Cut the prop away" at adit {
    Grave "The roof comes down behind you, and it cannot be put back.".
    Requires state(prop, fallen). On success { Retract state(prop, fallen). Assert state(prop, lifted). }
    Result "The prop goes, and the drift is open.". }
  Objective`);
    const t = await Tiny.start(grave, { horizon: ['conflict', 'probing'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    t.follow('out');
    const step = t.glance.offer!.primary.find(o => o.continues)!;
    expect([step.choice, step.command, step.for]).toEqual(['t__prop#look', undefined, 't__cut(party,t__adit)']);
    expect(drawn(t, { exploring: 'look' }, 'things').rows).toContain('t__prop/0:Cut the prop away');
    expect(LensWay.breaches(t.campaign, { screen: t.screen, snapshot: PlayerView.observe(t.campaign),
      now: ToldContract.acts(t.screen), moved: false })).toEqual([]);
  });
  // The bed a followed aim waits for stands on the page at one press; under Talk it is a row of its keeper's talk, and
  // had been counted there as drawn, the gold gone from the page with it (OR-13458; three led lives of 29 December).
  it('keeps the bed the aim leads to, where the lens draws only the talk it is asked in', async () => {
    const t = await Tiny.start(`
      Place town "Holm" is settlement.
      Place shop "the store" is room within town indoors.
      Place inn "the inn" is room within town indoors.
      Passage door "the store's door" is door between inn and shop.
      Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 5. Initially Assert weary(party).
      Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
      Topic salt with keeper "Ask Branwen about the store" when true { Says "'Open by day,' says Branwen.". }
      Measure wages(group).
      Action hire(actor: group, site: place) "Hire on at the store" {
        Requires able(actor) and at(actor, site) and at(actor, shop) and not weary(actor).
        Time 8. On success { Increase wages(actor) by 3. } Result "You stack sacks.".
      }
      Objective living when wages(party) < 20 toward shop "Earn your living at the store.".
      Goal false.`, { horizon: ['services', 'needs'] });
    t.follow('living');
    const step = t.gold[0]!, lens = t.glance.lenses!.people!;
    expect(step.label).toBe('Take a pallet by the fire · 1 coin');
    expect(lens.promoted.map(a => a.command)).toEqual(['talk_to(t__keeper)']);
    expect(lens.kept?.map(a => a.choice)).toEqual([step.choice]);
  });
  // The kept take a lens's places on its first page only: on the others its own rows keep theirs, so that what pages
  // keeps its pages (the drove landing's ways by quarter had gone from three pages to four: test/lens-rows-valid).
  it('pages its own rows as it would without them, the kept on the first page only', () => {
    const items = Array.from({ length: 8 }, (_, i) => i);
    expect(Paging.of(items, 4, 0, { lead: 1 })).toEqual({ shown: [0, 1], at: 0, pages: 3 });
    expect(Paging.of(items, 4, 1, { lead: 1 })).toEqual({ shown: [2, 3, 4], at: 1, pages: 3 });
    expect(Paging.of(items, 4, 2, { lead: 1 })).toEqual({ shown: [5, 6, 7], at: 2, pages: 3 });
    expect(Paging.of(items, 4, 0)).toEqual({ shown: [0, 1, 2], at: 0, pages: 3 });
    expect(Paging.of([0, 1, 2], 4, 0, { lead: 1 })).toEqual({ shown: [0, 1, 2], at: 0, pages: 1 });
  });
});

// A lens never leaves the company without the way on (OR-10270; careful-reader-v3-6, P86, P91-P92, P105): under the
// Wait lens the pit's one act ("Sit in the straw and wait") was gone, then the climb out past the rider his "Out."
// had just opened, and the player believed the game soft-locked; under the Talk lens the shrine's bed, the way out
// of the market. Kept above every lens (LensKept): the scene's own act, what the last act opened, and a way out where
// the lens draws none; held over every turn of the told walk (LensWay), as every client draws a lens.
const pit = `
  Place pit "the pit" is room underground.
  Place lane "the lane" is room outdoors.
  Place shrine "the shrine" is room outdoors.
  Passage gate "the shrine gate" is path between lane and shrine.
  Company party "You" of 1 at pit.
  Person wenna "Wenna" at pit { Role "a miller's daughter". Ancestry human. Peaceable. Pronouns she. }
  Person wat "Wat" at lane { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Entity called: fact "The rider's word".
  Action sit(actor: group) "Sit in the straw and wait" {
    Requires at(actor, pit) and not knows(party, called).
    On success { Assert knows(party, called). }
    Result "A rider looks down over the edge. 'Out.'".
  }
  Action climb(actor: group) "Climb out past the rider" {
    Requires at(actor, pit) and knows(party, called).
    On success { Retract at(actor, pit). Assert at(actor, lane). }
    Result "The rider walks you up and out, and leaves you in the lane.".
  }
  Goal false.`;
describe('a lens over a scene with one way on', () => {
  it('keeps the scene\'s own act, what its last act opened and a way out above every lens', async () => {
    const t = await Tiny.start(pit, { horizon: ['conflict'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    const kept = (lens: Lens) => (t.glance.lenses?.[lens]?.kept ?? []).map(k => k.label);
    const others = (draws: string) => (['things', 'people', 'places', 'time'] as Lens[])
      .filter(l => t.glance.lenses?.[l] && !t.glance.lenses[l].promoted.some(p => p.label === draws));
    expect(others('Sit in the straw and wait').map(kept).every(k => k.includes('Sit in the straw and wait'))).toBe(true);
    const walk = new ToldWalk(t.journey);
    await walk.played('Sit in the straw and wait'); t.look(true);
    expect(t.glance.acts.map(a => a.label)).toContain('Climb out past the rider');
    expect(others('Climb out past the rider').map(kept).every(k => k.includes('Climb out past the rider'))).toBe(true);
    expect(kept('time')).toContain('Climb out past the rider');
    await walk.played('Climb out past the rider'); t.look(true);
    expect(others('To the shrine').map(kept).every(k => k.includes('To the shrine'))).toBe(true);
    expect(kept('people')).toContain('To the shrine');
    expect(walk.breaches).toEqual([]);
  });
  // The one way led, its rune risked: the people's lens of an empty passage had drawn no row at all (s0's prince's
  // mage, the quality gate's told walk, 28 December).
  it('keeps the way out that is gone by at a hazard\'s risk', () => {
    const at = { exit: 'exit:chamber', why: 'unvisited', tier: 4 };
    const risk = { ...at, choice: 'exit:chamber/0:Risk the rune', command: 'risk(rune,rose)', label: 'To the chamber' };
    const look = { ...at, choice: 'exit:chamber/0:Look closely', command: 'look_closely(rune)', label: 'Look closely' };
    const cands = new Map([[risk, 'risk'], [look, 'look_closely']].map(([a, does]) => [(a as typeof risk).choice,
      { ...a as typeof risk, does, kind: 'way' } as unknown as Candidate]));
    const kept = (...led: (typeof risk)[]) => LensKept.of(led as unknown as Promoted[], [], cands).map(a => a.choice);
    expect(kept(look, risk)).toEqual([risk.choice]);
    expect(kept(look)).toEqual([]);
  });
  // The adit's crossing: "To the air shaft — risk the humming thing", the things lens's own, had stood for the way out
  // the scene led with, "To the old stope" (OR-10554).
  it('keeps the way led with that has no hazard beside one of its own at a risk, and no second way at a risk', () => {
    const act = (choice: string, does: string) => ({ choice, does, exit: choice.split('/')[0]!, why: 'deeper', tier: 4,
      kind: 'way', label: choice });
    const stope = act('exit:stope', 'go'), shaft = act('exit:shaft/0:Risk it', 'risk'), rune = act('exit:hall/0:Risk it', 'risk');
    const cands = new Map([stope, shaft, rune].map(a => [a.choice, a as unknown as Candidate]));
    const kept = (led: typeof stope) => LensKept.of([led] as unknown as Promoted[], [shaft], cands).map(a => a.choice);
    expect([kept(stope), kept(rune)]).toEqual([[stope.choice], []]);
    // Both led, the one at a risk first, and the lens with no way of its own (the Fishwater in spate: OR-11665).
    const both = LensKept.of([rune, stope] as unknown as Promoted[], [], cands).map(a => a.choice);
    expect(both).toEqual([stope.choice]);
  });
});
