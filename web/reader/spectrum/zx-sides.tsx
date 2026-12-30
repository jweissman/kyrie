import type { ReaderApp } from '../reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import type { CombatantRow, MemberRow } from '../../../src/presentation/screen-types';
import { ConditionMarks } from '../../../src/presentation/condition-marks';
import { Hurt, type Bodied } from '../../../src/presentation/hurt';
import { Words } from '../../../src/presentation/words';
import { Grave } from '../../../src/presentation/grave';
import type { ZxRow } from './zx-rows';
import type { Frame } from '../../../src/creation/protocol';
import { Notebook } from '../../../src/frame/notebook';
import { SheetTold } from '../../../src/frame/sheet-told';
import { SheetFacts } from '../../../src/frame/sheet-facts';
import { StoryTold, type StoryKind, type StoryPart } from '../../../src/frame/story-told';
import { ZxScreen, type ZxGauge, type ZxLine } from './zx-screen';
import type { ZxOurs } from './zx-company';
import { ZxField, type ZxFieldParts, type ZxFoe } from './zx-field';
import { ZxTree } from './zx-tree';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';
import { ZxPainting } from './zx-painting';
import { FightHand } from '../../../src/frame/fight-hand';
import { HandWalk } from '../../../src/frame/hand-walk';
import { FightPlay } from '../stage/fight-play';
import { RoundsTold } from '../../../src/ui/rounds-told';
import { CarriedFlame } from '../../../src/ui/carried-flame';
import { FightTold, type FightKind, type FightPart } from '../../../src/frame/fight-told';

// The fight and the book in the Spectrum's templates (OR-2222). The fight, broken apart into three regions on whole
// cells (the owner, 29 November: "enemies at top left, actions at top right, history at wide log along the bottom";
// ZxField): the place's painting behind them; the round and where in the status line, with the company's state (each
// of them and their hurt). The foes at the top left, each a name and how hurt it is under its bar and its conditions, the
// one acting marked, the one the lit row is aimed at lit. The actions at the top right:
// whose turn, then what the one whose turn it is can do, the kinds and whom to aim at walked one page at a time
// (ZxTree), each left by the console line's cross, a grave one said first and taken when chosen again, the act just done held to be done again, as the
// engine asks. The log the whole width along the foot: how the fight began, each exchange in order, the newest last,
// each round said where it begins and what came since the company last acted bright (RoundsTold, one grammar),
// how the fight stands where the engine says it, and how it ended.
// The book: the character as a Spectrum's screen, a statbox in the 8×8 face (who and what they are; their hurt, their
// level and how far to the next; each quality as a bar and a score; what they know), the purse in the status line,
// and the engine's page of its menu as rows, as the painted Book has them.
// hand: over the rows, not in the log.
type ZxPlace = 'told' | 'stands' | 'end' | 'hand';
export class ZxSides {
  static Fight({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, combat = frame.combat!, [path, go] = ZxTree.usePath(frame);
    // A fight ended has no turn to name (its outcome is the winning side's id, "fighters", never words to show: the
    // painted page names none either), and the log says how it ended; nor has its threshold.
    const turn = combat.threshold && !path.length ? '' : combat.whose ?? '';
    const hand = FightHand.asked(frame, app.menu.sections), rows = s.pending ? [] : ZxTree.hand(app, hand, { path, go });
    // Past the threshold, what was reckoned and known there is not told again: it had filled the log round after round.
    const read = !!combat.time || path.length > 0;
    return <ZxScreen.View parts={{ kind: 'fight', id: FightPlay.page(combat) ?? `fight:${combat.turn}:${combat.exchanges.length}:${HandWalk.key(path)}`,
      // The engine's head first (CombatScreen.head, OR-7457): its sword in a cell of the machine's graphics and the
      // round in words, as the painted page has it; on a phone the head is clipped from its end.
      ...ZxSides.head(combat, frame.screen.place.name),
      ...ZxPlay.picture(frame), diamond: ZxPlay.diamond(app, frame), ...turn ? { title: ZxPages.plain(turn) } : {},
      lines: ZxSides.over(frame), rows, lit: 0, field: ZxSides.field(frame, { read, ...s.fight?.aim ? { aim: s.fight.aim } : {} }), ...ZxSides.shake(frame),
      ...ZxTree.away(hand, { path, go }), ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
  // What of the fight's telling stands over its rows: why it was handed back, pressed on.
  private static over(frame: Frame): ZxLine[] {
    return FightTold.parts(frame).filter(p => ZxSides.places[p.kind].at === 'hand')
      .map(p => ({ text: ZxPages.plain(FightTold.line(p)), kind: ZxSides.places[p.kind].as }));
  }
  // The fight's head as the engine names it (RoundsTold.head): its emblem a UDG, its title the words, the place after,
  // without its article, for a phone's one line ("Round one · the bone-ho…").
  static head(combat: { round: number; head?: { emblem: string; title: string } }, place: string)
    : { head: string[]; emblem?: string } {
    const head = combat.head ?? RoundsTold.head(combat.round);
    return { head: [ZxPages.plain(head.title), ZxPages.plain(place.replace(/^the /i, ''))], emblem: head.emblem };
  }
  // The foes and the telling, from the engine's rows: each foe as the fight's own row of it; and the log, which
  // stands at its foot: how the fight began, each exchange as the company saw it, in order, and what the other side
  // means to do while the company's turn waits; then how it stands now and who acts next; what the company is under;
  // and what came of its end. What is told and in what words is the engine's (FightTold); where, is here. seen: what
  // the threshold told, already read; and the aim followed as the fight began.
  static field(frame: Frame, seen: { read?: boolean; aim?: string } = {}): ZxFieldParts {
    const combat = frame.combat!, parts = FightTold.parts(frame, seen);
    // At the threshold the log is who stands there, how it came to this and how it is reckoned, in view together: who acts
    // next, and what each foe means to do, are for the fight.
    const threshold = !!combat.threshold && !seen.read, later = (p: FightPart) => threshold && (p.kind === 'order' || p.kind === 'coming');
    const at = (place: ZxPlace) => parts.filter(p => ZxSides.places[p.kind].at === place && !later(p))
      .map(p => ({ text: ZxPages.plain(FightTold.line(p)), kind: ZxSides.places[p.kind].as }));
    // The last exchange's blows, as the engine says whom they struck (OR-3052): each struck foe drawn struck, once.
    const last = combat.exchanges.at(-1), struck = new Map((last?.struck ?? []).map(s => [s.id, s.amount]));
    // Whose blow falls next, in active time, on that foe's row: as a line of its own under the log it had pushed what
    // the last blows did out of sight.
    const next = FightTold.threat(combat);
    // What they are, once of those alike: three grave-robbers, "human thief" under each, had pushed what they mean to
    // do out of the region's foot.
    const first = (f: CombatantRow) => combat.foes.find(x => x.line === f.line && !FightTold.out(x)) === f;
    return { foes: combat.foes.map(f => ZxSides.foe(f, { kind: first(f), next: f.id === next, dark: !!frame.screen.dark,
      ...ZxSides.hit(struck.get(f.id), `${combat.turn}:${last?.n}:${f.id}`) })),
      company: combat.allies.map(a => ({ ...ZxSides.ours(a), ...ZxSides.hit(struck.get(a.id), `${combat.turn}:${last?.n}:${a.id}`) })),
      log: threshold ? ZxSides.first([...at('told'), ...at('stands'), ...at('end')]) : [...at('told'), ...at('stands'),
        ...ZxSides.under(combat.allies).map(t => ({ text: ZxPages.plain(t), kind: 'worn' })), ...at('end')] };
  }
  private static hit(amount: number | undefined, key: string): Pick<ZxFoe, 'struck'> {
    return amount === undefined ? {} : { struck: { amount, key: `struck:${key}` } };
  }
  // One of the company: the sitter who is them, else the portrait they have; and what is left of them.
  private static ours(a: CombatantRow): ZxOurs {
    const steps = a.statuses.find(s => s.steps)?.steps;
    return { ...a.down ? ZxSides.stands(a, 'down') : ZxSides.stands(a, ZxSides.before(a), a), ...steps ? { steps } : {}, ...a.down ? { down: true } : {},
      ...a.acting ? { acting: true } : {} };
  }
  private static stands({ id, name, face }: Pick<MemberRow, 'id' | 'name' | 'face'>, value: string, of?: Bodied): ZxOurs {
    const left = of && Hurt.left(of);
    return { id, name: ZxPages.plain(Words.short(name)), value, ...left === undefined ? {} : { bar: left / 100, hurt: Hurt.word(of!)! },
      ...face?.figure ? { figure: face.figure } : face ? { portrait: { src: face.medium, at: face.at ?? [.5, .3] } } : {} };
  }
  // At the threshold, who stands there and how it is reckoned before how it came to this: whether to engage turns on the
  // reckoning, which a phone's log had under its fold.
  private static first(lines: ZxFieldParts['log']): ZxFieldParts['log'] {
    return [...lines.filter(l => l.kind === 'stands'), ...lines.filter(l => l.kind !== 'stands')];
  }
  // Where each part of a fight's telling stands, and its ink's kind: every kind the engine tells, by name, so that none
  // it comes to tell is left out here unsaid (OR-11900).
  private static readonly places: Record<FightKind, { at: ZxPlace; as: string }> = {
    against: { at: 'told', as: 'stands' }, weight: { at: 'stands', as: 'stands' }, began: { at: 'told', as: 'began' }, known: { at: 'told', as: 'began' },
    law: { at: 'told', as: 'began' }, round: { at: 'told', as: 'round' }, blow: { at: 'told', as: 'blow' },
    latest: { at: 'told', as: 'latest' }, coming: { at: 'told', as: 'coming' }, reckoning: { at: 'stands', as: 'stands' },
    moment: { at: 'stands', as: 'stands' }, grind: { at: 'stands', as: 'stands' }, halted: { at: 'hand', as: 'stands' },
    order: { at: 'stands', as: 'worn' }, after: { at: 'end', as: 'after' }, cost: { at: 'end', as: 'after' },
    still: { at: 'end', as: 'worn' } };
  // A heavy blow the company took in the last exchange, as the engine says it (struck, heavy): the painting shaken
  // once.
  static shake(frame: Frame): { shake?: string } {
    const combat = frame.combat!, last = combat.exchanges.at(-1), ours = new Set(combat.allies.map(a => a.id));
    return last?.struck?.some(s => s.heavy && ours.has(s.id)) ? { shake: `shake:${combat.turn}:${last.n}` } : {};
  }
  // What stands before someone's health, to be spent first (CombatantRow.barrier, .temporary): "+5".
  private static before({ barrier = 0, temporary = 0 }: CombatantRow): string {
    return barrier + temporary ? `+${barrier + temporary}` : '';
  }
  // What they are under, as the machine writes it: each by its name and how many of their turns it has left.
  private static worn(f: CombatantRow): string[] {
    return f.statuses.map(s => ZxPages.plain(ConditionMarks.brief(s)).toLowerCase());
  }
  // The company's own, in a line after how the fight stands, where they are in view however many the foes are: their
  // hurt is the status line's, which has no room for more. But never whose the candle is ("Isot candlelit." had closed
  // a fight won without a wound: OR-13462), nor a dance, whose figure stands under the dancer's name (ZxOurs.steps).
  private static under(company: readonly CombatantRow[]): string[] {
    const under = company.map(a => ({ ...a, statuses: a.statuses.filter(s => !(s.id in CarriedFlame.kinds) && !s.steps) }))
      .filter(a => a.statuses.length).map(a => `${Words.short(a.name)} ${ZxField.marks(ZxSides.worn(a))}`);
    return under.length ? [`${under.join('; ')}.`] : [];
  }
  // A beast's or a monster's plate, on its parchment; any other likeness is a person's portrait.
  private static readonly plate = /(^|\/)(animals|monsters)\//;
  // kind: whether what it is is said on its row; next: its blow is the next to fall; dark: it cannot be seen.
  static foe(f: CombatantRow, { struck, dark, kind, next }: { struck?: ZxFoe['struck']; dark: boolean; kind: boolean;
    next: boolean }): ZxFoe {
    // One who yields is out of the fight and not down (FightTold.out): it had read as merely hurt (OR-11902).
    const out = FightTold.out(f), down = !!out, sprite = f.face?.medium, ready = f.readiness, meant = FightTold.meant(f);
    const unseen = FightTold.unseen(f, dark), seen = Hurt.seen(f), line = kind && f.line !== f.name && f.line;
    return { id: f.id, name: ZxPages.plain(FightTold.called(f)), ...unseen || down || seen === undefined ? {} : { bar: seen / 100 },
      value: out ?? unseen ?? [Hurt.word(f), ZxSides.before(f)].filter(Boolean).join(' '), marks: [...f.barrier && !down ? [`guard ${f.barrier}`] : [], ...ZxSides.worn(f)],
      ...line && !down ? { line: ZxPages.plain(line) } : {}, ...meant?.at && !down ? { at: ZxPages.plain(meant.at) } : {},
      ...meant?.harm && !down ? { harm: ZxPages.plain(meant.harm) } : {}, ...next && !down ? { next } : {},
      ...down ? { down } : {}, ...f.acting ? { acting: true } : {}, ...f.great ? { great: f.great } : {},
      ...sprite ? { sprite } : {}, ...f.face?.mirrored ? { mirrored: true, ...f.face.figure ? { figure: f.face.figure } : {} } : {},
      ...sprite && !ZxSides.plate.test(sprite) ? { face: f.face!.at ?? [.5, .3] } : {},
      ...ready ? { ready: Math.min(8, Math.floor(8 * ready.points / ready.full)) } : {}, ...struck ? { struck } : {} };
  }
  // A sheet read over the scene, its rows the page of its menu the engine gives (SheetMenu, OR-8545), the same the
  // painted page draws: the character's first page over the statbox, any other page of it, a note's among them, under
  // what the engine says of it; a list the engine hints turned by the frame, what is beside it under every page. The
  // rest of the company, whose page it is chosen there, in the console line (the page's rail).
  static Book({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, page = app.menu.page, first = !page?.id && s.view === 'company';
    const m = frame.screen.party.find(x => x.id === s.member) ?? frame.screen.party[0], p = frame.screen.purse;
    const rows = (page?.rows ?? []).map(c => ZxSides.row(app, c)), fixed = page?.list ? rows.length - page.list : 0;
    const rail = (page?.rail ?? []).filter(c => c.id !== m?.id).map(c => ({ id: `member:${c.id}`, label: ZxPages.plain(Words.short(c.label)),
      said: `${c.label}, ${c.note ?? ''}`, go: () => app.choose(c) }));
    return <ZxScreen.View parts={{ kind: 'book', id: `book:${s.view}:${s.member}:${page?.id ?? ''}:${frame.screen.elapsed}`,
      head: [page?.rehearsal ? 'REHEARSAL' : page?.inventory ? 'INVENTORY' : page?.study?.toUpperCase() ?? ZxSides.named[s.view] ?? 'YOUR CHARACTER'], status: `${p.coin} ${(p.currency ?? 'coin').toUpperCase()}  ${p.rations} ${p.rations === 1 ? 'RATION' : 'RATIONS'}`,
      ...page?.rehearsal ? { company: frame.screen.party.map(x => ZxSides.stands(x, '', x)) }
        : m?.portrait ? { picture: ZxPainting.sitter(m.portrait.large, m.portrait) } : m?.face ? { picture: ZxPainting.faced(m.face) } : ZxPlay.picture(frame),
      diamond: ZxPlay.diamond(app, frame), title: ZxPages.plain(page?.ask ?? m?.name ?? ''),
      lines: [...first && m ? [...ZxSides.who(m), ...ZxSides.read(app, undefined), ...ZxSides.bonds(frame.screen)]
        : ZxSides.read(app, s.view === 'company' ? m : undefined), ...ZxSides.done(app)],
      gauges: first && m ? ZxSides.stats(m) : [], rows, ...fixed ? { fixed } : {}, lit: 0, ...rail.length ? { rail } : {},
      ...s.view === 'story' ? { newest: true as const } : {}, ...ZxPlay.asked(frame), back: app.back,
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
  private static readonly named: Record<string, string> = { journal: 'YOUR NOTES', story: 'THE LOG' };
  // The log whole (StoryTold), its newest at the foot where it is read from (ZxParts.newest); what the company did and
  // where in the words' own order, none cut to the last few (OR-11917).
  static log(app: ReaderApp): ZxLine[] {
    const s = app.state, all = StoryTold.entries(StoryTold.whole(s.story, s.frame!.entries)).flatMap(e => e.parts);
    const none: StoryPart = { kind: 'told', text: StoryTold.none };
    return (all.length ? all : [none]).map(p => ({ text: ZxPages.plain(p.text), kind: ZxSides.logged[p.kind] }));
  }
  // Each part of the log in the ink its like has in play.
  private static readonly logged: Record<StoryKind, string> = { heading: 'goal', you: 'you', told: 'told', again: 'how', note: 'line' };
  // What a page of a sheet says: the engine's words of it.
  private static read(app: ReaderApp, m: MemberRow | undefined): ZxLine[] {
    if (app.state.view === 'story') { return ZxSides.log(app); }
    const { says = [], asked = [], floors = [], ended = [] } = app.menu.page ?? {};
    const lines = (kind: string, said: string[]) => said.map(text => ({ text: ZxPages.plain(text), kind }));
    return [...lines('line', says), ...lines('goal', asked.length ? [Notebook.titles.asked] : []), ...lines('line', asked),
      ...lines('goal', floors.length ? [Notebook.titles.floor] : []), ...lines('line', [...floors, ...ended]),
      ...m && app.menu.page?.inventory && !app.menu.page.inventory.item ? ZxSides.load(m) : [], ...m ? ZxSides.known(m, app.menu.page?.of) : []];
  }
  // What an act done from it came to, as the engine tells it there (SheetTold), last and never out of sight.
  private static done(app: ReaderApp): ZxLine[] {
    return app.state.view === 'company' ? SheetTold.lines(app.state.frame!.leaf, { pack: !!app.menu.page?.inventory })
      .map(text => ({ text: ZxPages.plain(text), kind: 'event', now: true as const })) : [];
  }
  // A row of a sheet's menu as the machine draws it: its words, what is said of it in the line under the rows (what a
  // development would change, which the painted page lists beside it: OR-11909).
  private static row(app: ReaderApp, c: Choice): ZxRow {
    const note = [c.note, c.about].filter(s => !!s).map(s => ZxPages.plain(s!)).join('. ') || undefined, asks = !!Grave.armed(c, app.state.frame?.question);
    return { id: c.id, label: ZxPages.plain(c.label), go: () => app.choose(c),
      ...asks ? { say: ZxPlay.again, ...note ? { kept: note } : {} } : note ? { say: note } : {},
      ...c.disabled ? { shut: ZxPages.plain(c.disabled) } : {} };
  }
  // Who they are, in the statbox's words: what they are and how they are, and how far to the next level. Their first
  // page holds this, whom they are bound to and every quality, whole at a desk (OR-9801: at 1280 by 800 a fifth line
  // here had pushed Wisdom and Charisma under the box's foot); what else the sheet says stands on the page it is of.
  static who(m: MemberRow): ZxLine[] {
    return [{ text: ZxPages.plain(SheetFacts.stands(m)), kind: 'who' },
      ...m.progress ? [{ text: ZxPages.plain(m.progress), kind: 'line' as const }] : []];
  }
  // Who they are and all the sheet says of them (SheetFacts, OR-11909), over the acts and the qualities to be read; and
  // on the page of one act, its figures.
  static known(m: MemberRow, of?: string): ZxLine[] {
    const act = m.sheet?.does.find(d => of === `act:${d.id}`), does = act && SheetFacts.act(act, m.sheet!.spellcasting?.dc);
    return (of === 'read' ? SheetFacts.read(m).map(f => SheetFacts.line(f)) : does ? [`${Words.upper(does)}.`] : [])
      .map(text => ({ text: ZxPages.plain(text), kind: 'line' }));
  }
  // What they carry against what they can (slice 4), over the things carried.
  static load(m: MemberRow): ZxLine[] {
    return m.sheet?.burden ? [{ text: ZxPages.plain(`${m.sheet.burden.said}.`), kind: 'line' }] : [];
  }
  // The book's fifth tier, bonds: one line of whom the company holds a bond with (the engine's rows: BondsShown).
  static bonds(screen: { bonds?: { line: string }[] }): ZxLine[] {
    return (screen.bonds ?? []).length ? [{ text: ZxPages.plain(`Bonds: ${screen.bonds!.map(b => b.line).join('; ')}.`),
      kind: 'line' }] : [];
  }
  // The statbox: health, of the hurt a bar of what is left (how hurt is in the words over it), and spells as bars, then each quality as a bar (out of twenty) and what the engine's sheet says
  // of it: its modifier, then its word as the modifier's caption ("+3 SPRY": the sheet's form, OR-8189 reversing
  // OR-7410).
  static stats(m: MemberRow): ZxGauge[] {
    return [{ id: 'hurt', name: 'HEALTH', ...m.hp < m.maxHp ? { bar: Hurt.left(m)! / 100 } : {}, value: `${m.maxHp}` },
      ...m.maxMana ? [{ id: 'mana', name: 'MANA', bar: m.mana / m.maxMana, value: `${m.mana}/${m.maxMana}` }] : [],
      { id: 'level', name: 'LEVEL', value: String(m.level),
        ...m.toward ? { bar: Math.min(1, m.toward.have / Math.max(1, m.toward.need)) } : {} },
      ...(m.sheet?.qualities ?? []).map(q => ({ id: q.id, name: q.name.toUpperCase(), short: q.short, bar: q.score / 20,
        value: `${q.mod >= 0 ? '+' : '−'}${Math.abs(q.mod)} ${q.said.toUpperCase()}` }))];
  }
}
