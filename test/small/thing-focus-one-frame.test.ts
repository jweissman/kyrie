import { Chests } from '../support/chests';
import { describe, expect, it, spyOn } from 'bun:test';
import { Doable } from '../../src/presentation/doable';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { FourWords } from '../../src/frame/four-words';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Frame } from '../../src/creation/protocol';
import type { Promoted } from '../../src/presentation/glance-types';
import { PlaceQuestion } from '../../src/frame/place-question';
import { ThingAsked } from '../../src/frame/thing-asked';
import { AskedRows } from '../support/asked-rows';
import { PageCensus } from '../support/page-census';
import { WorldStage } from '../../web/reader/stage/world-stage';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { WayOut } from '../../src/frame/way-out';
import { ReaderApp } from '../../web/reader/reader-app';
import type { Focus } from '../../src/session/focus';
import type { Choice } from '../../src/presentation/choice-list';

// A thing's acts are rows of the one scene (the owner's play, 16 December, OR-8669: "Still seeing violations of 'one
// resting scene' requirement with focus taking me out (looking at cards in this case)"; and 24 December, OR-11130:
// "Again it should all just be options on the one screen"): no row of the scene asks what is to be done to a thing.
// The place's own rows that ask how long to wait, or which way, are no thing's (AskedRows; OR-13284).
// What still asks is its likeness, pressed: the engine's focus (focus:ask, the session's own, no time), its acts the
// rows of the place's question with Back fourth and what it is said above them, drawn in the resting scene.
const table = `
  Place parlour "the parlour" is room.
  Company party "You" of 1 at parlour.
  Thing cards "the cards on the table" at parlour {
    State dealt "The cards lie dealt.". State turned "One more card is turned.". State gathered "The cards are gathered.".
    Change turn "Turn a card" from dealt to turned. Change gather "Gather the cards" from dealt to gathered. }
  Goal false.`;
const framed = (t: Tiny, focus = t.session.focus) => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame, focus);
  return frame;
};
describe('a thing of several acts, looked at', () => {
  it('is each of its acts on the one scene, on either side of More (OR-11130, OR-10346)', async () => {
    const t = await Chests.begin(), pages: string[][] = [];
    for (let at = 0; at < 6; at++) {
      const frame = Chests.frame(t), q = frame.question.place!;
      expect(PageCensus.html(frame)).toContain('data-mode="explore"');
      expect(q.rows.filter(r => ThingAsked.asks(r) && !AskedRows.is(r)).map(r => r.label)).toEqual([]);
      pages.push(q.rows.map(r => r.label));
      if (at + 1 >= q.page.own!) { break; }
      await Chests.press(t, PlaceQuestion.more);
    }
    for (const wood of ['elm', 'pine']) {
      expect(pages.flat()).toEqual(expect.arrayContaining([`Lift the ${wood} lid`, `Knock on the ${wood} lid`]));
    }
  });
  it('is asked nowhere: its acts are rows of the four, the one it is led for first, each done at one press', async () => {
    const t = await Tiny.start(table, { horizon: ['probing'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    const frame = framed(t), menu = QuestionMenu.drawn(frame, 'here', []);
    const look = t.glance.offer!.primary.find(o => o.choice === 't__cards#look')!;
    expect(look).toBeDefined();
    const row = FourWords.taken({ glance: t.glance, screen: t.screen, menu }, look as unknown as Promoted)!;
    expect(row.command).toBe('change_thing(t__cards_turn)');
    const rows = frame.question!.place!.rows;
    expect(rows.slice(0, 2).map(r => [r.label, r.command])).toEqual([['Turn a card', 'change_thing(t__cards_turn)'],
      ['Gather the cards', 'change_thing(t__cards_gather)']]);
    expect(rows.filter(r => ThingAsked.asks(r) && !AskedRows.is(r))).toEqual([]);
    expect(PageCensus.page(frame).phantoms).toEqual([]);
    await t.perform(rows[0]!.command!);
    expect(t.session.focus).toEqual({ kind: 'place' });
  }, 60000);
  // The hole's standard in the page (its contact sheet, exit2-1221): the glance led its look with an act none of its
  // rows does by that command (the bronze hand set with the head carried), and the four's row had fallen back to the
  // look with no command, which the page turned to a page of its own. Its first act stands there.
  it('is its first act where the act the glance leads with is none of its rows', async () => {
    const t = await Tiny.start(table, { horizon: ['probing'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    const frame = framed(t), menu = QuestionMenu.drawn(frame, 'here', []);
    const look = t.glance.offer!.primary.find(o => o.choice === 't__cards#look')! as unknown as Promoted;
    const one = spyOn(Doable, 'one').mockReturnValue({ does: 'set_hand(party,t__cards,t__head)' } as never);
    try {
      expect(FourWords.taken({ glance: t.glance, screen: t.screen, menu }, look)!.command)
        .toBe('change_thing(t__cards_turn)');
    } finally { one.mockRestore(); }
  }, 60000);
  // An animal's likeness opened a page of the page's own (its acts are rows of the scene, and no row looks at it).
  it('is asked by the likeness of an animal, its acts the rows', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.
      Person fly "Fly" at yard { Role "the yard dog". Species dog. Peaceable. } Goal false.`, { horizon: ['inhabitants'] });
    const fly = framed(t).question!.resting!.scene.subjects.find(x => x.kind === 'animal')!;
    expect(fly.choices.length).toBeGreaterThan(0);
    const into = WorldStage.into(fly)!;
    expect([into.label, into.command]).toEqual(['Look at Fly', `focus:ask:${fly.id}#look`]);
    await t.perform(into.command!);
    const asked = framed(t.look()).question!.place!;
    expect(asked.rows.map(r => r.command)).toEqual(fly.choices.flatMap(c => c.command ?? []));
    expect(WayOut.of({ place: asked })?.command).toBe('focus:place');
  });
  // The Spectrum had drawn a page of its own for a thing, which said the thing's words and never what came of an act
  // done to it ("Gather up the coins" told only after Back: OR-2961).
  it('is said by the Spectrum too, and what comes of an act of it is told in the same frame', async () => {
    const t = await Tiny.start(table, { horizon: ['probing'] });
    await t.perform('focus:ask:t__cards#look');
    const parts = ZxPlay.scene(PageCensus.app(framed(t.look())));
    expect(parts.lines!.filter(l => l.kind === 'says').map(l => l.text)).toEqual(['The cards lie dealt.']);
    expect(parts.rows!.map(r => r.label)).toEqual(['Turn a card', 'Gather the cards']);
    expect(parts.rail!.map(r => [r.label, r.glyph])).toContainEqual(['Back', 'away']);
    await t.perform(framed(t).question!.place!.rows[0]!.command!);
    const after = ZxPlay.scene(PageCensus.app(framed(t.look())));
    expect(after.lines!.map(l => l.text).join(' ')).toContain('One more card is turned.');
    expect(after.rows!.map(r => r.label)).not.toContain('Back');
  });
  // The marks on a lintel in the old script, looked at by a company with no lore, were said again with only Back
  // (OR-11650: the careful reader's run of 25 December, P102).
  it('says why, where nothing can be done with it, and never only what the scene has said', async () => {
    const marks = `Place ledge "the ledge" is room underground. Company party "You" of 1 at ledge.
      Thing makers "the marks on the lintel" at ledge { State unread "Marks are cut along the lintel in the old script.".
        State read "They are the makers' own.".
        Change read "Read the marks on the lintel" from unread to read needing lore. } Goal false.`;
    const t = await Tiny.start(marks, { horizon: ['probing'], party: [{ name: 'Wynn', raceId: 'human', classId: 'ranger' }] });
    await t.perform('focus:ask:t__makers#look');
    const asked = framed(t.look()).question!.place!;
    expect(asked.rows.map(r => r.label)).toEqual(['Back']);
    expect(asked.says).toBe('You cannot read the marks on the lintel. Needs lore: no one in the company can use it now.');
  });
  it('is turned away from by Escape, as by its Back', async () => {
    const t = await Tiny.start(table, { horizon: ['probing'] });
    const back = (focus: Focus) => {
      const app = PageCensus.app(framed(t, focus)), chosen: (string | undefined)[] = [];
      Object.assign(app, { choose: (c: Choice) => { chosen.push(c.command); }, aside: () => { chosen.push('aside'); } });
      ReaderApp.backOf(app);
      return chosen;
    };
    expect(back({ kind: 'place', asking: 't__cards#look' })).toEqual(['focus:place']);
    expect(back({ kind: 'place' })).toEqual(['aside']);
  });
});
