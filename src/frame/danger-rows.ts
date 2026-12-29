import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { Attending } from '../presentation/attending';
import { ChoiceWords } from '../presentation/choice-words';
import { SceneModel, type SceneSubject } from '../presentation/scene';
import type { MenuNode } from './menu-tree';
import { OnwardRows, type Laid } from './onward-rows';
import { QuestionPages, type Page, type Paged } from './question-pages';

type Lit = Pick<Frame, 'screen' | 'leaf'>;
// What the page is laid by: its room, the way back, the gold's rows among the four, and the company's own rows.
interface By { room: number; came: Choice | undefined; golden: readonly Choice[]; mine: readonly Choice[] }
// The page as it is being filled: its rows, those put off it, what can be done that has no row yet, those given one,
// and what the page is laid by; spare: the row of its room kept for the ways on (OnwardRows), or none.
interface Laying { four: Choice[]; put: Choice[]; on: Choice[]; own: Choice[]; room: number; spare: number;
  golden: readonly Choice[]; stays: readonly Choice[]; danger: ReadonlySet<string>; came: Choice | undefined }

// Someone here who means the company harm is met where they stand (Attending.opener): their likeness opens no page and
// no talk, so everything that can be done about them has its place on the first page or on the page one counted row
// there turns to, within its four rows (DR-267; OR-10935: in the ossuary under Valerun the man with the black candle
// could be asked who he is, and fought by nothing on the page, the rest of the question a lens away and no lens drawn
// in the dark). Attack first of them; one act takes a row of its own.
export class DangerRows {
  static readonly id = 'place:kind:danger';
  private static readonly heading = 'What can be done';
  // The question's pages, those its counted rows turn to right after the four, each kind of them a run of its own
  // (runs: what can be done about a danger here, the ways on), and how many pages each run has, the rest being a lens
  // away; in the pitch dark, where none is drawn, all of them one run, turned to by More….
  static paged(frame: Lit, pages: Page[], runs: Page[][], came: Choice | undefined): Paged {
    const [first, ...rest] = pages, on = runs.flat();
    if (!this.unlit(frame) || !first!.rows.some(r => r.command === this.more.command)) {
      return { pages: [first!, ...on, ...rest], counted: runs.map(r => r.length) };
    }
    const all = QuestionPages.recounted([...on, ...rest]);
    return { pages: [{ ...first!, rows: this.last(first!.rows, came) }, ...all], counted: [all.length] };
  }
  // More… after everything done here, before the way back alone.
  private static last(rows: Choice[], came: Choice | undefined): Choice[] {
    const more = rows.filter(r => r.id === this.more.id), back = more.length
      ? rows.filter(r => !!came && r.command === came.command) : [];
    return [...rows.filter(r => !more.includes(r) && !back.includes(r)), ...more, ...back];
  }
  // Whether no lens is drawn to hold what the first page has not room for: in the pitch dark (Surfaces.rail, OR-2321).
  private static unlit(frame: Lit): boolean {
    return !!frame.screen.dark && frame.leaf.glance?.rail?.lenses.length === 0;
  }
  // Whoever and whatever lives here and means the company harm: a charge laid to go off is a thing, disarmed or left.
  static here(subjects: readonly SceneSubject[]): SceneSubject[] {
    return subjects.filter(s => s.kind !== 'thing' && SceneModel.threat(s));
  }
  // on: the pages the counted row turns to, after the four. came: the way back, which has the page's last place whether
  // or not one of the four is it. A question to be asked of a danger is a row itself, so talking to them, and taking
  // leave of them, which open nothing here, stay with the rest.
  // held: the rows given them, which give their places to nothing.
  static laid(frame: Lit, menu: MenuNode, at: Laid, by: By): Laid & { on: Page[]; held: Choice[] } {
    const here = this.here(menu.scene.subjects);
    const danger = new Set(here.flatMap(x => Attending.all(x.choices)).map(c => c.id));
    const acts = [...at.bumped, ...at.kept].filter(c => danger.has(c.id) && !!c.command && !c.disabled
      && !Attending.talking(c) && !Attending.leaving(c)).map(c => ChoiceWords.called(c, c.alone ?? c.label));
    // In the dark the light led with comes before any danger (Promotion.tiers), and gives its place to none of it.
    const light = new Set(frame.leaf.glance?.acts.filter(a => a.why === 'dark').map(a => a.choice));
    const p: Laying = { four: [...at.four], put: [], own: [], room: by.room, spare: 0, danger, came: by.came,
      golden: by.golden,
      on: [...acts.filter(this.blow), ...acts.filter(c => !this.blow(c))],
      stays: at.four.filter(c => by.golden.includes(c) || danger.has(c.id) || light.has(c.id)
        || c.command === by.came?.command) };
    // An open way on not yet taken has its row too (OR-10864), so a danger's own rows leave it one.
    const ways = OnwardRows.missing(frame, menu, [...by.golden, ...by.came ? [by.came] : []]).length > 0;
    if (!acts.length && !(ways && this.fills(p))) {
      const laid = this.blind(frame, p, at, by.mine);
      return { ...laid, on: [], held: laid.four.filter(c => c === this.more) };
    }
    p.spare = Number(ways);
    this.filled(p);
    const head = p.four.findLastIndex(c => danger.has(c.id) || light.has(c.id)) + 1;
    const turn = p.on.length ? [this.turn(here)] : [], off = new Set([...acts, ...p.on].map(c => c.id));
    const same = at.four.findIndex((c, i) => p.four[i] !== c);
    const seated = { four: [...p.four.slice(0, head), ...p.own, ...turn, ...p.four.slice(head)],
      bumped: [...p.put, ...at.bumped].filter(c => !off.has(c.id)), kept: at.kept.filter(c => !off.has(c.id)),
      promoted: Math.min(at.promoted, head, same < 0 ? head : same) };
    // The danger's row turns on to the rest in the dark (paged); where it has none, More… does (OR-11679).
    const laid = turn.length ? seated
      : this.blind(frame, { ...p, four: [...seated.four], put: [], own: [], stays: [...p.stays, ...p.own] }, seated,
        by.mine);
    return { ...laid, on: QuestionPages.counted(p.on, this.heading),
      held: [...p.own, ...turn, ...laid.four.filter(c => c === this.more)] };
  }
  // In the pitch dark the rest is no lens away: where the page has not room for it all, a counted row, More…, turns to
  // it (doc/design/menu-items.md rule 2), last before the way back. The company's own are the person lens's, which is
  // drawn there. Where every row of it is one that stays, the last of several in the aim's gold gives its place, for
  // one leads on: an aim that two ways bore on had filled the page beside the light, and nothing turned to the rest
  // (OR-10850).
  private static blind(frame: Lit, p: Laying, at: Laid, mine: readonly Choice[]): Laid {
    const rest = [...at.bumped, ...at.kept].filter(c => !mine.includes(c));
    if (!this.unlit(frame) || p.four.length + rest.length <= p.room
      || !this.seats(p) && !this.gives(p) && !this.puts(p, p.golden.length > 1 ? p.golden : [])) { return at; }
    const back = p.four.findIndex(c => !!p.came && c.command === p.came.command), end = back < 0 ? p.four.length : back;
    return { ...at, four: this.last([...p.four, this.more], p.came), bumped: [...p.put, ...at.bumped],
      promoted: p.put.reduce((n, c) => Math.min(n, at.four.indexOf(c)), Math.min(at.promoted, end)) };
  }
  private static readonly more: Choice = { id: 'place:more', label: 'More…', tone: 'way', command: 'focus:page:1' };
  // Rows give their places until each act has one, or the page turned to has room for the rest and a blow stands here.
  // One blow at most among them, two being one intention twice (menu-items.md rule 5).
  private static filled(p: Laying): void {
    while (this.seats(p) < 1 && this.gives(p)) { /* a row put off for each one wanted */ }
    if (p.on.length <= this.seats(p) && [...p.four, ...p.on].filter(this.blow).length < 2) {
      p.own = [...p.own, ...p.on];
      p.on = [];
      return;
    }
    for (;;) {
      const struck = [...p.four, ...p.own].some(this.blow), wants = !struck && p.on.some(this.blow);
      const at = p.on.findIndex(c => !struck || !this.blow(c));
      if (!wants && p.on.length <= QuestionPages.acts || at < 0 || !(this.seats(p) > 1 || this.gives(p))) { break; }
      p.own.push(p.on.splice(at, 1)[0]!);
    }
    // None could: a danger's own act goes with the rest of what can be done about them, never the aim's gold for a way.
    while (this.seats(p) < 1) {
      const last = p.four.findLastIndex(c => p.danger.has(c.id)
        && (!p.golden.includes(c) || this.seats(p) + p.spare < 1));
      if (last < 0) { break; }
      p.on.unshift(p.four.splice(last, 1)[0]!);
    }
    p.on = [...p.on.filter(this.blow), ...p.on.filter(c => !this.blow(c))];
  }
  // Whether a danger's own rows hold the page, none of the rest giving its place, and two of them could be one.
  private static fills(p: Laying): boolean {
    return this.seats(p) < 1 && p.four.every(c => p.stays.includes(c))
      && p.four.filter(c => p.danger.has(c.id) && !p.golden.includes(c)).length > 1;
  }
  private static blow(this: void, c: Choice): boolean { return c.does === 'attack'; }
  private static seats(p: Laying): number { return p.room - p.spare - p.four.length - p.own.length; }
  // The last row that may give its place, put off the page.
  private static gives(p: Laying): boolean { return this.puts(p, p.four.filter(c => !p.stays.includes(c))); }
  private static puts(p: Laying, among: readonly Choice[]): boolean {
    const i = p.four.findLastIndex(c => among.includes(c));
    if (i >= 0) { p.put.unshift(p.four.splice(i, 1)[0]!); }
    return i >= 0;
  }
  private static turn(here: SceneSubject[]): Choice {
    return { id: this.id, label: `Face ${here.length > 1 ? 'those who mean you harm' : here[0]!.name}…`, tone: 'person',
      command: 'focus:page:1' };
  }
}
