import { RecruitSaid } from '../../../src/presentation/recruit-said';
import type { ReaderApp } from '../reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import type { Frame } from '../../../src/creation/protocol';
import type { Leaf } from '../../../src/presentation/fold';
import { Fold } from '../../../src/presentation/fold';
import type { ToldPart } from '../../../src/frame/scene-told';
import { Words } from '../../../src/presentation/words';
import { Toasts } from '../../../src/presentation/toasts';
import { Scenery } from '../../../src/ui/scenery';
import { Depth } from '../../../src/topology/depth';
import { Guidance } from '../guidance';
import { Shell } from '../shell';
import { Grave } from '../../../src/presentation/grave';
import { Presses } from '../../../src/presentation/press';
import type { ZxLine, ZxParts } from './zx-screen';
import { ZxRows, type Depths, type ZxRow } from './zx-rows';
import { PlaceQuestion } from '../../../src/frame/place-question';
import type { Question } from '../../../src/frame/talk-question';
import { StandingRow } from '../../../src/frame/standing-row';
import { WayOut } from '../../../src/frame/way-out';
import { RailMarks } from '../../../src/frame/rail-marks';
import { MarkAsked } from '../../../src/frame/mark-asked';
import { ZxPages } from './zx-pages';
import { ZxTree } from './zx-tree';
import { ZxPainting } from './zx-painting';
import { ZxTold } from './zx-told';
import { ToldLines } from '../../../src/presentation/told-lines';
import { SceneTold } from '../../../src/frame/scene-told';
import { WhereTold } from '../../../src/frame/where-told';
import { TalkLines, type TalkLine } from '../../../src/frame/talk-lines';
import type { Screen } from '../../../src/presentation/screen-types';
import { Marks } from '../../../src/presentation/marks';

// Play in the Spectrum's templates (OR-2222): the scene (the place's painting, what came of the last act and the place
// in a few sentences, the engine's four and Something else…: the place's question, PlaceQuestion), and talk (the one
// talked with in their likeness, the exchange's last lines, the talk's question).
// Each row's words its intent where the engine carries its depths, its one colour cell the first tone of its marks;
// taken by app.choose as the painted page takes it; a grave act said first and done when chosen again, which is
// chosen once the session's (Question.armed, OR-2802) and its words the engine's (Grave.said).
export class ZxPlay {
  // A row of the engine's question, as the Spectrum draws it.
  static row(app: ReaderApp, c: Choice, at: { marks?: Record<string, Leaf[]>; depths: Depths }): ZxRow {
    const { label, price, ...line } = ZxPlay.plainly(ZxPlay.marked(c, ZxRows.words(c.id, ZxPages.plain(c.label), at.depths, c.note),
      !!at.depths?.[c.id]?.why?.some(w => w.aspect === 'danger')));
    const mark = Fold.mark(at.marks?.[c.id] ?? [], Guidance.shown(app)), tone = ZxRows.tone(mark);
    // Chosen once, it asks to be chosen again; what it asks is said whole with the scene (ZxParts.asked).
    const asks = !!Grave.armed(c, app.state.frame?.question);
    const why = tone ? MarkAsked.said(at.depths?.[c.id]?.asked, Guidance.shown(app)) : undefined;
    // The act just done, offered again: held to be done again, as the engine asks (Frame.repeat, OR-2226), its words
    // under the row's in place of an aside, as the painted page says them; a press of it alone reads it.
    const repeat = Presses.again(app.state.frame?.repeat, c.command);
    return { id: c.id, label, go: repeat ? () => app.choose(c, true) : () => app.choose(c),
      ...tone ? { tone } : {}, ...mark?.tones ? { tones: mark.tones } : {}, ...why ? { why: ZxPages.plain(why) } : {},
      ...repeat ? { press: repeat.press, aside: ZxPages.plain(repeat.press.take) } : price ? { price } : {},
      ...c.disabled ? { shut: ZxPages.plain(c.disabled) } : {}, ...c.spent ? { spent: true } : {},
      ...asks ? { say: ZxPlay.again, ...line.say ? { kept: line.say } : {} } : line };
  }
  // What it risks that its words and its colour's why have not said, with what a press costs (Marks.beyond, OR-11905).
  private static marked(c: Choice, row: ReturnType<typeof ZxRows.words>, endangered: boolean): ReturnType<typeof ZxRows.words> {
    const risks = c.disabled ? [] : Marks.beyond(c, [row.label, row.say, row.more].join(' '), endangered);
    return risks.length ? { ...row, say: [row.say, ...risks].filter(Boolean).join(' · ') } : row;
  }
  private static plainly(row: Pick<ZxRow, 'label' | 'say' | 'more' | 'price'>): Pick<ZxRow, 'label' | 'say' | 'more' | 'price'> {
    return { label: ZxPages.plain(row.label), ...row.say ? { say: ZxPages.plain(row.say) } : {},
      ...row.more ? { more: ZxPages.plain(row.more) } : {}, ...row.price ? { price: ZxPages.plain(row.price) } : {} };
  }
  // What its row says then, the rest said with the scene.
  static readonly again = `${Grave.again}.`;
  // What a grave act chosen once asks before it is done, whole (Question.armed), for every page that has such rows.
  static asked(frame: Frame): Pick<ZxParts, 'asked'> {
    const armed = frame.question?.armed;
    return armed ? { asked: ZxPages.plain(armed.said) } : {};
  }
  // Where: the place, how deep, and the town, the site or the country it is in (WhereTold, OR-11913).
  static head(app: ReaderApp, frame: Frame): Pick<ZxParts, 'head' | 'diamond'> {
    return { head: ZxPlay.where(frame), diamond: ZxPlay.diamond(app, frame) };
  }
  static where(frame: Frame): string[] {
    const place = frame.screen.place;
    return [Words.upper(place.name), Depth.where(place) ?? '', WhereTold.within(frame) ?? ''].filter(Boolean).map(ZxPages.plain);
  }
  // The diamond: the pips of the lenses it folds, as the engine says them (RailMarks.diamond, OR-9215), one ink.
  static diamond(app: ReaderApp, frame: Frame): NonNullable<ZxParts['diamond']> {
    const rail = frame.leaf.glance?.rail;
    const held = rail?.drawn ? RailMarks.diamond(frame, RailMarks.of(frame), Guidance.shown(app)) : undefined;
    // Lit only where a lens it holds would add a row to the menu (rail.drawn, as the painted page's Folded.holds: the
    // owner, 29 November, "The diamond shouldn't be blue unless it actually has investigation/perception/knowledge
    // checks you can do"); else empty.
    const lit = !!held && held.tones.length > 0;
    return held && lit ? { words: held.words, tone: held.tones[0]! } : { words: [] };
  }
  // What the last act came to (Leaf.toasts), in a line of its own over the rows (ZxParts.toast).
  static toast(frame: Frame): Pick<ZxParts, 'toast'> { return { toast: ZxPages.plain(Toasts.line(frame.leaf)) }; }
  static picture(frame: Frame): Pick<ZxParts, 'picture'> {
    const plate = frame.screen.dark ? undefined : Scenery.seen(frame.screen);
    return plate ? { picture: { src: Shell.url(plate) } } : {};
  }
  // The rows of a place as this dress lists them: its acts, then its controls (see more, Back) at the list's foot, where
  // they always stand (PlaceQuestion.drawn), and past the last of them the quiet row to how the company stands
  // (StandingRow); the person lens a mark of the console line, as it is one of the painted page's rail.
  static listed({ place, focus }: Pick<Question, 'place' | 'focus'>): Choice[] {
    return place ? [...PlaceQuestion.drawn(place).filter(c => c !== place.self),
      ...StandingRow.of(place, focus.kind === 'place' ? focus.asking : '')] : [];
  }
  static scene(app: ReaderApp): ZxParts {
    const s = app.state, frame = s.frame!, asked = frame.question?.place;
    const depths = (asked as { depths?: Depths } | undefined)?.depths;
    const listed = asked ? ZxPlay.listed(frame.question!) : app.menu.choices;
    // What calls for the player before what waits for nobody: the Book's note after all that is told (OR-12269).
    const { came, noted } = Toasts.parted(frame.leaf);
    const rows = listed.map(c => ZxPlay.row(app, c, { ...asked ? { marks: asked.marks } : {}, depths }));
    const focus = frame.question?.focus, asking = focus?.kind === 'place' && focus.asking || '';
    const lit = ZxPlay.lit(listed, frame.question);
    // The place's question a page at a time, the engine's (PlaceQuestion: four rows at most, OR-8098): drawn as it is,
    // never paged again.
    return { kind: 'scene', id: `scene:${frame.screen.elapsed}:${frame.screen.place.id}:${asked?.page.at ?? 0}:${asking}`,
      ...asked ? { paged: true } : {}, ...frame.revision !== undefined ? { offer: frame.revision } : {},
      ...ZxPlay.head(app, frame), toast: ZxPages.plain(came), ...ZxPlay.picture(frame), rows, lit, ...ZxPlay.rail(app, frame),
      ...ZxPlay.asked(frame), lines: [...ZxPlay.told(app, frame),
        ...ZxPlay.now(ZxPlay.lines('says', asked?.says ? [asked.says] : [])), ...ZxPlay.lines(ZxTold.idle, noted ? [noted] : [])],
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} };
  }
  // The row the light is on as the page comes: the row asked again, else the engine's own (PlaceAsked.lit), else the
  // first with something still to give (ZxRows.first), where no question is asked.
  static lit(listed: readonly Choice[], q?: Question): number {
    const armed = q?.armed, id = q?.place?.lit;
    return armed ? Math.max(0, listed.findIndex(c => c.command === armed.command))
      : id ? Math.max(0, listed.findIndex(c => c.id === id)) : ZxRows.first(listed.map(c => ({ spent: !!c.spent, shut: c.disabled })));
  }
  // The one mark of the console line (DR-631): the cross, on a page gone back from; else the person lens (RailMarks),
  // the one lens the Spectrum turns to by a mark: the others' acts are the diamond's to say.
  static rail(app: ReaderApp, frame: Frame): Pick<ZxParts, 'rail'> {
    const m = RailMarks.of(frame).marks.find(x => x.part === 'person'), act = m?.act;
    const away = ZxPlay.away(app).rail;
    return away ? { rail: away } : m && act ? { rail: [{ id: m.part, label: ZxPages.plain(m.label), said: ZxPages.plain(m.label), glyph: m.glyph,
      ...m.on ? { on: true } : {}, go: () => app.choose(act) }] } : {};
  }
  static busy(said: string): string { return `${ZxPages.plain(Words.echo(Words.lastSaid(said)))}…`; }
  // What the scene tells, as the engine composes it (Question.told: SceneTold, OR-2413), each part a line or a few, in
  // its order: coming here, the way and then the place and who is about, then what came of it; doing something where
  // the company stands, what came of it, the place only looked about. An act's telling within the budget's sentences
  // (ToldLines), the dice behind a look the Spectrum does not draw.
  static told(app: ReaderApp, frame: Frame): ZxLine[] {
    const error = ZxPlay.now(app.state.error ? [{ text: app.state.error, kind: 'error' }] : []);
    const asked = frame.question?.armed?.said, opens = WhereTold.heading(frame.leaf);
    // The country or the chapter come into, but where the heading has just said it (OR-13796).
    const headed = !!opens && ZxPlay.where(frame).some(w => w.toLowerCase() === opens.toLowerCase());
    const told = [...opens && !headed ? ZxPlay.lines('heading', [opens]) : [], ...(frame.question?.told ?? [])
      .filter(p => p.kind !== 'asked' || p.text !== asked).flatMap(p => ZxPlay.part(p))];
    return [...error, ...SceneTold.fresh(frame.leaf.glance) ? ZxPlay.now(told) : told];
  }
  // Each line as said, marked where the engine's telling names it sure (ToldPart's sure: the Atlas's deep blue beside
  // it, OR-4915), never read from the words here.
  private static lines(this: void, kind: string, ls: readonly string[], sure?: readonly string[]): ZxLine[] {
    return ls.map(t => ({ text: ZxPages.plain(t), kind, ...sure?.includes(t) ? { sure: true as const } : {} }));
  }
  // What the last press was answered by (ZxTold).
  private static now(ls: ZxLine[]): ZxLine[] { return ls.map(l => ({ ...l, now: true as const })); }
  // Every kind the engine tells is drawn or left out here by name, none by default: what the company needs, what pulls
  // next and what a perk is for had each been told by the engine and drawn on the painted page alone (OR-11883).
  static part(p: ToldPart): ZxLine[] {
    const lines = ZxPlay.lines;
    switch (p.kind) {
      case 'recap': return lines('recap', [...p.aim ? [p.aim] : [], ...p.last ? [`${p.last.at} ${p.last.told}`] : []]);
      case 'journey': return lines('journey', p.lines);
      case 'came': return lines('journey', [p.text]);
      case 'dark': return lines('dark', [p.text]);
      case 'happened': return ZxPlay.now(ToldLines.paragraphs(p.lines).map(l => ({ text: ZxPages.plain(l.text), kind: l.kind })));
      // How a fight with a danger would go, where no row says it (OR-11906); who and what it is, the roll says (setting).
      case 'life': return [...lines('presence', [p.text], p.sure), ...lines('need', p.fight ? [p.fight] : [])];
      // Who is here is said, as their likenesses say it on the painted page: a store's page had named its keeper nowhere,
      // and looked to have no trade in it ("Is he out?": the impatient presser of 26 December, P105; OR-11881).
      case 'setting': return p.look ? [] : [...lines('place', p.lines, p.sure),
        ...lines('presence', [...p.presence, ...p.roll ? [p.roll] : []])];
      case 'place': return lines('place', p.lines, p.sure);
      case 'presence': return lines('presence', p.lines);
      case 'goal': return [{ text: `Your first goal: ${ZxPages.plain(p.text)}`, kind: 'goal' }];
      case 'changed': return lines('changed', p.lines);
      // Why the gold stops or turns back, and what is wanted (OR-11883).
      case 'need': return lines('need', [p.text]);
      case 'next': return ZxPlay.now(lines('goal', [p.text]));
      // What a perk asked lets its taker do; a grave act's asking is the page's own (asked), last of all.
      case 'asked': return lines('asked', [p.text]);
    }
  }
  // Someone talked with: their likeness where they have one, else the place's; the exchange's last lines, and under
  // them, of one who would join, who they are and what they ask (RecruitSaid, as the terminal says it); the talk's
  // question (TalkQuestion: an answer owed, what can be said, Trade, the leave).
  static talk(app: ReaderApp): ZxParts {
    const s = app.state, frame = s.frame!, t = frame.question!.talk!, subject = t.talk.subject, face = subject.portrait;
    const depths = (t as { depths?: Depths }).depths;
    const rows = t.rows.map(c => ZxPlay.row(app, c, { marks: t.marks, depths }));
    const joins = subject.recruit && RecruitSaid.line(subject.name, subject.recruit, frame.screen.purse.coin);
    const ware = subject.recruit && RecruitSaid.under(subject.recruit);
    // Who they are, under their name, as the painted page has it (OR-11907).
    const lines = [...ZxPlay.lines('who', subject.note ? [Words.role(subject.note)] : []),
      ...ZxPlay.said(t.lines, ZxPlay.heard, frame.screen), ...ZxPlay.lines('line', [joins, ware].filter((l): l is string => !!l))];
    return { kind: 'talk', id: `talk:${subject.id}:${frame.screen.elapsed}:${t.page.at}:${t.trading}:${t.lines.length}`,
      ...ZxPlay.head(app, frame), head: ZxPlay.where(frame).slice(0, 1), ...ZxPlay.toast(frame), ...ZxPlay.asked(frame), title: ZxPages.plain(subject.name),
      ...face ? { picture: ZxPainting.sitter(ZxPainting.sitting(subject.id, face.large, s.seed), face) } : ZxPlay.picture(frame),
      lines, rows, paged: true, lit: ZxRows.first(rows), back: app.back, ...ZxPlay.away(app),
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} };
  }
  // What the page is gone back from by, a row of it or not (WayOut: DR-332, DR-540): a cross in the console line.
  static away(app: ReaderApp): Pick<ZxParts, 'rail'> {
    const away = WayOut.back(app.state.frame?.question);
    return away ? { rail: [ZxTree.cross(away, () => app.choose(away))] } : {};
  }
  static readonly heard = 6;
  // The exchange's last lines, those since the company last spoke its answer.
  static said(lines: readonly TalkLine[], heard: number, screen?: Screen): ZxLine[] {
    return ZxTold.answered(lines.map((l, i) => {
      const heading = TalkLines.heading(l, lines[i - 1], screen);
      return { text: ZxPages.plain(l.kind === 'you' ? `> ${l.text}` : heading ? `${heading}: ${l.text}` : l.text), kind: l.kind };
    }), heard);
  }
}
