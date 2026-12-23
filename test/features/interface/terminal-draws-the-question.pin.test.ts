import { describe, expect, it } from 'bun:test';
import { Hythe } from '../../support/hythe';
import { Terminal, type Listed } from '../../../src/cli/terminal';
import { TerminalMarks } from '../../../src/cli/terminal-marks';
import { TerminalScene } from '../../../src/cli/terminal-scene';
import { TerminalColour } from '../../../src/cli/terminal-colour';
import { MenuTree } from '../../../src/frame/menu-tree';
import { PlaceQuestion } from '../../../src/frame/place-question';
import { QuestionAsked } from '../../../src/frame/question-asked';
import type { Question } from '../../../src/frame/talk-question';
import { Fold } from '../../../src/presentation/fold';
import type { Attested } from '../../../src/presentation/attest';
import { ScreenModel } from '../../../src/ui/screen-model';
import type { Frame } from '../../../src/creation/protocol';
import { Tiny } from '../../support/tiny';
import { Played } from '../../support/played';

// The page and the terminal draw one question (TB-09, OR-2061; the external review of 29 November, step 1): asked of
// the same player revision, every row the page draws on the place's pages, and every row of a talk, is a row the
// terminal lists, submitting the same command (a talk the page opens on the question it is led for, the terminal
// asks: one-projection), and marked alike: the same colour, faint or not, the same icons and the same words said
// without colour, the page's fold of the question's leaves (Fold.mark) and the terminal's (TerminalMarks.mark). The
// terminal reckons none of its own (scripts/frame-marks.ts at zero).
type Drawn = { tone?: string; faint: boolean; icons: string[]; said: string[] } | undefined;
const drawn = (m: Attested | undefined): Drawn => m && { ...m.tone ? { tone: m.tone } : {}, faint: m.faint,
  icons: m.icons.map(i => i.sign), said: [...m.said] };
class Both {
  constructor(readonly t: Tiny) {}
  asked(): { question: Question; listed: Listed[] } {
    const c = this.t.campaign, screen = ScreenModel.build(c), leaf = new TerminalScene().leaf(c, screen);
    const question = QuestionAsked.settle(this.t.session, MenuTree.framed({ screen, leaf } as unknown as Frame));
    const o = Terminal.foreground(this.t.session, leaf.glance, screen, { question });
    // Something else…, typed as next, the way back, typed as back, and the person lens, typed as you (OR-8198).
    const next = [o.next, o.back, o.self]
      .flatMap(x => x ? [{ id: x.command, name: x.label, time: 0, leaves: x.leaves }] : []);
    return { question, listed: [...o.first, ...o.rest ?? [], ...o.all, ...next] };
  }
  // Each row the page draws now, by the command it submits and its mark as the page folds it; and the terminal's.
  rows(): { page: [string, Drawn][]; terminal: [string, Drawn][] } {
    const { question, listed } = this.asked(), glance = this.t.glance, place = question.place, talk = question.talk;
    const page: [string, Drawn, Listed | undefined][] = [];
    const listedBy = (id: string) => listed.find(l => l.id === id);
    if (talk) {
      for (const r of talk.rows.filter(x => x.command)) {
        page.push([r.command!, drawn(Fold.mark(talk.marks[r.id] ?? [], true)), listedBy(r.command!)]);
      }
    }
    // (The turn to the lenses' rest, PlaceAsked.lens, is the Spectrum's alone, which has no lenses: the page and the
    // terminal have theirs.)
    for (const [i, r] of (place ? PlaceQuestion.drawn(place) : []).entries()) {
      if (!r.command || r.command.startsWith('view:') || r === place!.lens) { continue; }
      // The four as the page draws them (GlanceStage.marked): gold only on the one that carries the aim on.
      const four = !place!.page.at && i < place!.promoted, act = glance.acts.find(a => a.choice === r.id);
      const command = four && act?.for ? act.for : r.command;
      page.push([command, drawn(Fold.mark(place!.marks[r.id] ?? [], !four || !!act?.continues)), listedBy(command)]);
    }
    return { page: page.map(([c, d]) => [c, d]),
      terminal: page.map(([c, , l]) => [l?.id ?? `none for ${c}`, l && drawn(TerminalMarks.mark(l))]) };
  }
}

// The awkward green at Hythe (test/support/hythe), on the kernel: three people, a door, an aim and a companion.
const start = () => Tiny.start(Hythe.kyr,
  { pages: true, horizon: ['conflict'], calendar: Hythe.calendar, earned: true, party: Hythe.party });
describe('the page and the terminal draw one question', () => {
  it('on every page of the place, the aim followed and not, each row the same command and the same mark', async () => {
    for (const followed of [false, true]) {
      const t = await start();
      if (followed) { t.follow('ford'); }
      const both = new Both(t), { question } = both.asked();
      for (let n = 0; n < question.place!.page.of; n++) {
        if (n) { await Played.perform(t.session, `focus:page:${n}`); }
        const { page, terminal } = both.rows();
        expect(page.length).toBeGreaterThan(0);
        expect(terminal).toEqual(page);
      }
      // The aim's question is gold on both once it is followed, and on neither before.
      if (followed) { await Played.perform(t.session, 'focus:page:0'); }
      const gold = both.rows().page.filter(([, d]) => d?.tone === 'gold').map(([c]) => c);
      expect(gold).toEqual(followed ? ['t__osric_ford'] : []);
    }
  });
  it('in a talk, each thing to say the same command and the same mark', async () => {
    const t = await start();
    await Played.perform(t.session, 'talk_to(t__wenna)');
    const both = new Both(t), { page, terminal } = both.rows();
    expect(page.length).toBeGreaterThan(1);
    expect(terminal).toEqual(page);
    // And the terminal says without colour what the page says: the companion, in words.
    const come = both.asked().listed.find(l => l.id === 't__wenna_come')!;
    expect(TerminalColour.choice(1, 'Ask Wenna whether she would come along', { mark: TerminalMarks.mark(come) },
      'none')).toBe('1. Ask Wenna whether she would come along  [a companion]');
  });
  // The page after the four under the engine's headings (OR-8080): the terminal prints each over the rows the page
  // draws under it, read from the question (PlaceQuestion.headings), none of its own; the runner carries the same.
  it('on the page after the four, the engine\'s headings over the same rows', async () => {
    const t = await start();
    await Played.perform(t.session, 'focus:page:1');
    const c = t.campaign, screen = ScreenModel.build(c), leaf = new TerminalScene().leaf(c, screen);
    const question = QuestionAsked.settle(t.session, MenuTree.framed({ screen, leaf } as unknown as Frame));
    const place = question.place!, o = Terminal.foreground(t.session, leaf.glance, screen, { question });
    expect(place.page.at).toBe(1);
    // Since OR-8098 a page holds four rows at most and turns by kind, so it carries its own kinds' headings (one, or
    // the kind it began inside of again: PlaceQuestion.within), not every kind's.
    const engine = PlaceQuestion.headings(place);
    expect(engine.length).toBeGreaterThan(0);
    expect((o.headings ?? []).map(h => [h.label, o.first[h.at]?.id])).toEqual(engine.map(h => [h.label, h.before]));
    expect(engine.map(h => h.label)).toEqual((place.groups ?? []).map(g => g.label)
      .filter(l => engine.some(h => h.label === l)));
    expect(PlaceQuestion.turns(place)?.headings).toEqual(engine);
  });
});
