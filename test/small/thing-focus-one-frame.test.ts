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
import { MenuModel } from '../../src/frame/menu-model';
import { PageCensus } from '../support/page-census';
import { WorldStage } from '../../web/reader/stage/world-stage';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { ReaderApp } from '../../web/reader/reader-app';
import type { Focus } from '../../src/session/focus';
import type { Choice } from '../../src/presentation/choice-list';

// Focus stays in the one frame (the owner's play, 16 December, OR-8669: "Still seeing violations of 'one resting
// scene' requirement with focus taking me out (looking at cards in this case) … we should only draw a single template
// and let the engine fill it in"). A thing of several acts is the engine's focus, asked in place of the four by its
// row (focus:ask, the session's own, no time), its acts the rows of the place's question with Back fourth and what it
// is said above them, drawn in the resting scene. The page's own thing page is gone with what it kept (DR-389): a
// likeness asks the same focus, and the way back from it is Escape's.
const table = `
  Place parlour "the parlour" is room at 0, 0.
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
  it('opens a find in the same frame on either side of More (OR-10346)', async () => {
    const t = await Chests.begin();
    for (const wood of ['elm', 'pine']) {
      if (wood === 'pine') { await Chests.press(t, PlaceQuestion.more); }
      const frame = await Chests.press(t, `t__${wood}#look`);
      expect(frame.question.place?.says).toBe(`The ${wood} lid is shut.`);
      expect(frame.question.place?.rows.map(r => r.label)).toEqual([
        `Lift the ${wood} lid`, `Knock on the ${wood} lid`, 'Back']);
      expect(PageCensus.html(frame)).toContain('data-mode="explore"');
      await Chests.press(t, PlaceQuestion.back);
    }
  });
  it('is asked in place of the four in the one frame, its acts the rows and Back fourth', async () => {
    const t = await Tiny.start(table, { horizon: ['probing'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    const frame = framed(t), menu = QuestionMenu.drawn(frame, 'here', []);
    const look = t.glance.offer!.primary.find(o => o.choice === 't__cards#look')!;
    expect(look).toBeDefined();
    // The row the four draw for it asks the engine's focus, and the page performs it.
    const row = FourWords.taken({ glance: t.glance, screen: t.screen, menu }, look as unknown as Promoted)!;
    expect(row.command).toBe('focus:ask:t__cards#look');
    expect(row.children).toBeUndefined();
    expect(ThingAsked.asks(row)).toBe(true);
    // The place's question leads with the same row.
    const four = frame.question!.place!.rows.find(r => r.id === 't__cards#look')!;
    expect(four.command).toBe('focus:ask:t__cards#look');
    // And the menu's own choice for it, as the keys press it by its id (the hole's standard on its contact sheet had
    // been turned to a page of the page's own this way), is done by that row.
    const keyed = MenuModel.lead(menu, 't__cards#look')!;
    expect(ThingAsked.pressed(frame, keyed).command).toBe('focus:ask:t__cards#look');
    await t.perform(row.command!);
    expect(t.session.focus).toEqual({ kind: 'place', asking: 't__cards#look' });
    const asked = framed(t.look()).question!.place!;
    expect(asked.says).toBe('The cards lie dealt.');
    expect(asked.rows.map(r => r.label)).toEqual(['Turn a card', 'Gather the cards', 'Back']);
    expect(asked.rows.at(-1)!.command).toBe('focus:place');
    // Drawn in the resting scene's frame: the explore stage, its rows the question's, the thing said above them.
    const html = PageCensus.html(framed(t));
    expect(html).toContain('data-mode="explore"');
    expect(html).toContain('The cards lie dealt.');
    expect(html).toContain('data-question="says"');
    expect(PageCensus.page(framed(t)).phantoms).toEqual([]);
    // An act done, the four again.
    await t.perform(asked.rows[0]!.command!);
    expect(t.session.focus).toEqual({ kind: 'place' });
  }, 60000);
  // The hole's standard in the page (its contact sheet, exit2-1221): the glance led its look with an act none of its
  // rows does by that command (the bronze hand set with the head carried), and the four's row had fallen back to the
  // look with no command, which the page turned to a page of its own.
  it('is asked in place of the four where the act the glance leads with is none of its rows', async () => {
    const t = await Tiny.start(table, { horizon: ['probing'], party: [{ name: 'Wynn', raceId: 'human', classId: 'warrior' }] });
    const frame = framed(t), menu = QuestionMenu.drawn(frame, 'here', []);
    const look = t.glance.offer!.primary.find(o => o.choice === 't__cards#look')! as unknown as Promoted;
    const one = spyOn(Doable, 'one').mockReturnValue({ does: 'set_hand(party,t__cards,t__head)' } as never);
    try {
      expect(FourWords.taken({ glance: t.glance, screen: t.screen, menu }, look)!.command)
        .toBe('focus:ask:t__cards#look');
    } finally { one.mockRestore(); }
  }, 60000);
  // An animal's likeness opened a page of the page's own (its acts are rows of the scene, and no row looks at it).
  it('is asked by the likeness of an animal, its acts the rows', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
      Person fly "Fly" at yard { Role "the yard dog". Species dog. Peaceable. } Goal false.`, { horizon: ['inhabitants'] });
    const fly = framed(t).question!.resting!.scene.subjects.find(x => x.kind === 'animal')!;
    expect(fly.choices.length).toBeGreaterThan(0);
    const into = WorldStage.into(fly)!;
    expect([into.label, into.command]).toEqual(['Look at Fly', `focus:ask:${fly.id}#look`]);
    await t.perform(into.command!);
    const asked = framed(t.look()).question!.place!;
    expect(asked.rows.map(r => r.command)).toEqual([...fly.choices.flatMap(c => c.command ?? []), 'focus:place']);
  });
  // The Spectrum had drawn a page of its own for a thing, which said the thing's words and never what came of an act
  // done to it ("Gather up the coins" told only after Back: OR-2961).
  it('is said by the Spectrum too, and what comes of an act of it is told in the same frame', async () => {
    const t = await Tiny.start(table, { horizon: ['probing'] });
    await t.perform('focus:ask:t__cards#look');
    const parts = ZxPlay.scene(PageCensus.app(framed(t.look())));
    expect(parts.lines!.filter(l => l.kind === 'says').map(l => l.text)).toEqual(['The cards lie dealt.']);
    expect(parts.rows!.map(r => r.label)).toEqual(['Turn a card', 'Gather the cards', 'Back']);
    await t.perform(framed(t).question!.place!.rows[0]!.command!);
    const after = ZxPlay.scene(PageCensus.app(framed(t.look())));
    expect(after.lines!.map(l => l.text).join(' ')).toContain('One more card is turned.');
    expect(after.rows!.map(r => r.label)).not.toContain('Back');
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
