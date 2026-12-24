import type { ReaderApp } from '../reader-app';
import type { CombatantRow, MemberRow } from '../../../src/presentation/screen-types';
import { Words } from '../../../src/presentation/words';
import type { Frame } from '../../../src/creation/protocol';
import { ZxScreen, type ZxGauge, type ZxLine } from './zx-screen';
import type { ZxFieldParts, ZxFoe } from './zx-field';
import { ZxTree } from './zx-tree';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';
import { ZxPainting } from './zx-painting';
import { RoundsTold } from '../../../src/ui/rounds-told';

// The fight and the book in the Spectrum's templates (OR-2222). The fight, broken apart into three regions on whole
// cells (the owner, 29 November: "enemies at top left, actions at top right, history at wide log along the bottom";
// ZxField): the place's painting behind them; the round and where in the status line, with the company's state (each
// of them and their hurt). The foes at the top left, each a name and its numbers over its bar and its conditions, the
// one acting marked, the one the lit row is aimed at lit, and under them what is coming. The actions at the top right:
// whose turn, then what the one whose turn it is can do, the kinds and whom to aim at walked one level at a time
// (ZxTree), a grave one said first and taken when chosen again, the act just done held to be done again, as the
// engine asks. The log the whole width along the foot: how the fight began, each exchange in order, the newest last,
// each round said where it begins and what came since the company last acted bright (RoundsTold, one grammar),
// how the fight stands where the engine says it, and how it ended.
// The book: the character as a Spectrum's screen, a statbox in the 8×8 face (who and what they are; their hurt, their
// level and how far to the next; each quality as a bar and a score; what they know), the purse in the status line,
// and the sheet's and the pack's acts as rows; Options and the way back as rows of their own, as the painted Book has
// them.
export class ZxSides {
  static Fight({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, combat = frame.combat!, [path, go] = ZxTree.usePath(frame);
    // A fight ended has no turn to name (its outcome is the winning side's id, "fighters", never words to show: the
    // painted page names none either); the log says how it ended.
    const turn = combat.outcome ? '' : combat.ours ? `${combat.actorName}'s turn` : `${combat.actorName} acts`;
    const rows = s.pending ? [] : ZxTree.rows(app, app.menu.sections, { path, go });
    return <ZxScreen.View parts={{ kind: 'fight', id: `fight:${combat.turn}:${combat.exchanges.length}:${path.join('/')}`,
      // The engine's head first (CombatScreen.head, OR-7457): its sword in a cell of the machine's graphics and the
      // round in words, as the painted page has it; on a phone the head is clipped from its end.
      ...ZxSides.head(combat, frame.screen.place.name),
      status: combat.allies.map(a => `${ZxPages.plain(Words.short(a.name)).toUpperCase()} ${a.down ? 'DOWN' : `${a.hp}/${a.maxHp}`}`).join('  '),
      ...ZxPlay.picture(frame), diamond: ZxPlay.head(app, frame).diamond, ...turn ? { title: ZxPages.plain(turn) } : {},
      lines: [], rows, lit: 0, field: ZxSides.field(frame), ...ZxSides.shake(frame),
      ...path.length ? { back: () => go(path.slice(0, -1)) } : {},
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
  // The fight's head as the engine names it (RoundsTold.head): its emblem a UDG, its title the words, the place after.
  static head(combat: { round: number; head?: { emblem: string; title: string } }, place: string)
    : { head: string[]; emblem?: string } {
    const head = combat.head ?? RoundsTold.head(combat.round);
    return { head: [ZxPages.plain(head.title), ZxPages.plain(place)], emblem: head.emblem };
  }
  // The foes and the telling, from the engine's rows: each foe as the fight's own row of it, and under them what the
  // other side means to do (while the company's turn waits); how the fight began, each exchange as the company saw it,
  // in order, then how it stands now (it barely bites, it was handed back, it is more than you can take), and what
  // came of its end.
  static field(frame: Frame): ZxFieldParts {
    const combat = frame.combat!, told = (kind: string) => (t: string) => ({ text: ZxPages.plain(t), kind });
    const stands = [combat.reckoned, combat.grind, combat.halted].filter((t): t is string => !!t);
    // The last exchange's blows, as the engine says whom they struck (OR-3052): each struck foe drawn struck, once.
    const last = combat.exchanges.at(-1), struck = new Map((last?.struck ?? []).map(s => [s.id, s.amount]));
    return { foes: combat.foes.map(f => ZxSides.foe(f, struck.has(f.id)
      ? { amount: struck.get(f.id)!, key: `struck:${combat.turn}:${last!.n}:${f.id}` } : undefined)),
      coming: combat.ours && !combat.outcome ? (combat.coming ?? []).map(told('coming')) : [],
      log: [...frame.opening.filter(Boolean).map(told('began')),
        ...RoundsTold.lines(combat.exchanges, new Set(combat.allies.map(a => a.id))).map(l => told(l.kind)(l.text)),
        ...stands.map(told('stands')), ...(combat.after ?? []).map(told('after'))] };
  }
  // A heavy blow the company took in the last exchange, as the engine says it (struck, heavy): the painting shaken once.
  static shake(frame: Frame): { shake?: string } {
    const combat = frame.combat!, last = combat.exchanges.at(-1), ours = new Set(combat.allies.map(a => a.id));
    return last?.struck?.some(s => s.heavy && ours.has(s.id)) ? { shake: `shake:${combat.turn}:${last.n}` } : {};
  }
  static foe(f: CombatantRow, struck?: ZxFoe['struck']): ZxFoe {
    const down = f.down || f.hp <= 0, sprite = f.face?.medium;
    return { id: f.id, name: ZxPages.plain(Words.upper(f.name)), bar: down ? 0 : f.hp / Math.max(1, f.maxHp),
      value: down ? 'down' : `${f.hp}/${f.maxHp}`, marks: [...new Set([...f.statuses, ...f.boons ?? []])]
        .map(m => ZxPages.plain(m).toLowerCase()), ...down ? { down } : {}, ...f.acting ? { acting: true } : {},
      ...sprite ? { sprite } : {}, ...struck ? { struck } : {} };
  }
  static Book({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, [path, go] = ZxTree.usePath(`${s.view}:${s.member}:${frame.screen.elapsed}`);
    const m = frame.screen.party.find(x => x.id === s.member) ?? frame.screen.party[0], p = frame.screen.purse;
    const rows = [...ZxTree.rows(app, app.menu.sections, { path, go }),
      ...path.length ? [] : [{ id: 'zx-options', label: 'Options', go: () => app.setState({ phase: 'options', optionsAt: undefined }) },
        { id: 'zx-scene', label: 'Back to the scene', go: () => app.setState({ view: 'here', cursor: 0 }) }]];
    return <ZxScreen.View parts={{ kind: 'book', id: `book:${s.view}:${s.member}:${path.join('/')}:${frame.screen.elapsed}`,
      head: ['YOUR CHARACTER'], status: `${p.coin} ${(p.currency ?? 'coin').toUpperCase()}  ${p.rations} ${p.rations === 1 ? 'RATION' : 'RATIONS'}`,
      ...m?.portrait ? { picture: ZxPainting.sitter(m.portrait.large, m.portrait) }
        : m?.face ? { picture: ZxPainting.faced(m.face) } : ZxPlay.picture(frame),
      diamond: ZxPlay.head(app, frame).diamond, title: ZxPages.plain(m?.name ?? ''), lines: m ? [...ZxSides.who(m), ...ZxSides.bonds(frame.screen)] : [],
      gauges: m ? ZxSides.stats(m) : [], rows, lit: 0,
      back: path.length ? () => go(path.slice(0, -1)) : app.back, ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
  // Who they are, in the statbox's words: what they are, their level and how far to the next, how they are; the skills
  // each with its check and the difficulty their spells are resisted at, as the sheet says them (OR-6304, slice 2); what
  // they carry against what they can (slice 4).
  static who(m: MemberRow): ZxLine[] {
    const sheet = m.sheet;
    return [{ text: ZxPages.plain(m.line), kind: 'who' },
      ...m.progress ? [{ text: ZxPages.plain(m.progress), kind: 'line' }] : [],
      ...m.conditions.length ? [{ text: ZxPages.plain(m.conditions.join(', ')) }] : [],
      ...sheet?.skills.some(k => !k.means) ? [{ text: ZxPages.plain(`Knows ${sheet.skills.filter(k => !k.means)
        .map(k => `${k.name.toLowerCase()}${k.check === undefined ? '' : ` ${k.check >= 0 ? '+' : '−'}${Math.abs(k.check)}`}`)
        .join(', ')}.`), kind: 'line' }] : [],
      ...sheet?.spellcasting?.dc !== undefined ? [{ text: ZxPages.plain(`Spells resisted at DC ${sheet.spellcasting.dc}.`),
        kind: 'line' }] : [],
      ...sheet?.burden ? [{ text: ZxPages.plain(`${sheet.burden.said}.`), kind: 'line' }] : []];
  }
  // The book's fifth tier, bonds: one line of whom the company holds a bond with (the engine's rows: BondsShown).
  static bonds(screen: { bonds?: { line: string }[] }): ZxLine[] {
    return (screen.bonds ?? []).length ? [{ text: ZxPages.plain(`Bonds: ${screen.bonds!.map(b => b.line).join('; ')}.`),
      kind: 'line' }] : [];
  }
  // The statbox: hurt and spells as bars, then each quality as a bar (out of twenty) and what the engine's sheet says of
  // it: its modifier, then its word as the modifier's caption ("+3 SPRY": the sheet's form, OR-8189 reversing OR-7410).
  static stats(m: MemberRow): ZxGauge[] {
    return [{ id: 'hurt', name: 'HEALTH', bar: m.hp / Math.max(1, m.maxHp), value: `${m.hp}/${m.maxHp}` },
      ...m.maxMana ? [{ id: 'mana', name: 'MANA', bar: m.mana / m.maxMana, value: `${m.mana}/${m.maxMana}` }] : [],
      { id: 'level', name: 'LEVEL', value: String(m.level),
        ...m.toward ? { bar: Math.min(1, m.toward.have / Math.max(1, m.toward.need)) } : {} },
      ...(m.sheet?.qualities ?? []).map(q => ({ id: q.id, name: q.name.toUpperCase(), short: q.short, bar: q.score / 20,
        value: `${q.mod >= 0 ? '+' : '−'}${Math.abs(q.mod)} ${q.said.toUpperCase()}` }))];
  }
}
