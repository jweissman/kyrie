import type { ReaderApp } from '../reader-app';
import type { CombatantRow, MemberRow } from '../../../src/ui/screen-types';
import { Words } from '../../../src/presentation/words';
import { ZxScreen, type ZxGauge, type ZxLine } from './zx-screen';
import { ZxTree } from './zx-tree';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';

// The fight and the book in the Spectrum's templates (OR-2222). The fight: the place's painting behind it; the round
// and where in the status line, with the company's state (each of them and their hurt); whose turn; each foe a line of
// its own with its hurt as a bar and as numbers (down said so); how the fight stands where the engine says it (it
// barely bites, it was handed back, it is more than you can take); the last blows told and what is coming; and what
// the one whose turn it is can do, the kinds and whom to aim at walked one level at a time (ZxTree), a grave one said
// first and taken when chosen again, as the engine asks. The book: the character as a Spectrum's screen, a statbox in
// the 8×8 face (who and what they are; their hurt, their level and how far to the next; each quality as a bar and a
// score; what they know), the purse in the status line, and the sheet's and the pack's acts as rows; Options and the
// way back as rows of their own, as the painted Book has them.
export class ZxSides {
  static readonly told = 3;
  static Fight({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, combat = frame.combat!, [path, go] = ZxTree.usePath(frame);
    const turn = combat.outcome ? Words.upper(combat.outcome) : combat.ours ? `${combat.actorName}'s turn`
      : `${combat.actorName} acts`;
    const stands = [combat.reckoned, combat.grind, combat.halted].filter((t): t is string => !!t)
      .map(t => ({ text: ZxPages.plain(t), kind: 'stands' }));
    const lines: ZxLine[] = [...stands,
      ...(combat.exchanges.length ? combat.exchanges.slice(-ZxSides.told).map(e => ({ text: ZxPages.plain(e.text), kind: 'blow' }))
        : frame.opening.filter(Boolean).map(t => ({ text: ZxPages.plain(t), kind: 'began' }))),
      ...combat.ours && !combat.outcome ? (combat.coming ?? []).map(t => ({ text: ZxPages.plain(t), kind: 'coming' })) : [],
      ...(combat.after ?? []).map(t => ({ text: ZxPages.plain(t), kind: 'after' }))];
    const rows = s.pending ? [] : ZxTree.rows(app, app.menu.sections, { path, go });
    return <ZxScreen.View parts={{ kind: 'fight', id: `fight:${combat.turn}:${combat.exchanges.length}:${path.join('/')}`,
      // The round first: the border's red already says a fight, and on a phone the head is clipped from its end.
      head: [`ROUND ${Math.max(1, combat.round)}`, ZxPages.plain(frame.screen.place.name)],
      status: combat.allies.map(a => `${ZxPages.plain(Words.short(a.name)).toUpperCase()} ${a.down ? 'DOWN' : `${a.hp}/${a.maxHp}`}`).join('  '),
      ...ZxPlay.picture(frame), diamond: ZxPlay.head(app, frame).diamond, title: ZxPages.plain(turn),
      gauges: combat.foes.map(f => ZxSides.fighter(f)), lines, rows, lit: 0,
      ...path.length ? { back: () => go(path.slice(0, -1)) } : {},
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
  static fighter(f: CombatantRow): ZxGauge {
    const down = f.down || f.hp <= 0;
    return { id: f.id, name: ZxPages.plain(Words.upper(f.name)), bar: down ? 0 : f.hp / Math.max(1, f.maxHp),
      value: down ? 'down' : `${f.hp}/${f.maxHp}`, kind: down ? 'down' : f.acting ? 'acting' : 'foe' };
  }
  static Book({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, [path, go] = ZxTree.usePath(`${s.view}:${s.member}:${frame.screen.elapsed}`);
    const m = frame.screen.party.find(x => x.id === s.member) ?? frame.screen.party[0], p = frame.screen.purse;
    const rows = [...ZxTree.rows(app, app.menu.sections, { path, go }),
      ...path.length ? [] : [{ id: 'zx-options', label: 'Options', go: () => app.setState({ phase: 'options' }) },
        { id: 'zx-scene', label: 'Back to the scene', go: () => app.setState({ view: 'here', cursor: 0 }) }]];
    return <ZxScreen.View parts={{ kind: 'book', id: `book:${s.view}:${s.member}:${path.join('/')}:${frame.screen.elapsed}`,
      head: ['YOUR CHARACTER'], status: `${p.coin} ${(p.currency ?? 'coin').toUpperCase()}  ${p.rations} ${p.rations === 1 ? 'RATION' : 'RATIONS'}`,
      ...m?.portrait ? { picture: { src: m.portrait.large, focus: m.portrait.focus } } : ZxPlay.picture(frame),
      diamond: ZxPlay.head(app, frame).diamond, title: ZxPages.plain(m?.name ?? ''), lines: m ? ZxSides.who(m) : [],
      gauges: m ? ZxSides.stats(m) : [], rows, lit: 0,
      back: path.length ? () => go(path.slice(0, -1)) : app.back, ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
  // Who they are, in the statbox's words: what they are, their level and how far to the next, how they are.
  static who(m: MemberRow): ZxLine[] {
    const sheet = m.sheet;
    return [{ text: ZxPages.plain(m.line), kind: 'who' },
      ...m.progress ? [{ text: ZxPages.plain(m.progress), kind: 'line' }] : [],
      ...m.conditions.length ? [{ text: ZxPages.plain(m.conditions.join(', ')) }] : [],
      ...sheet?.skills.some(k => !k.means) ? [{ text: ZxPages.plain(`Knows ${sheet.skills.filter(k => !k.means)
        .map(k => k.name.toLowerCase()).join(', ')}.`), kind: 'line' }] : []];
  }
  // The statbox: hurt and spells as bars, then each quality as a bar (out of twenty), its word and its score (the owner's
  // chancery ratings).
  static stats(m: MemberRow): ZxGauge[] {
    return [{ id: 'hurt', name: 'HEALTH', bar: m.hp / Math.max(1, m.maxHp), value: `${m.hp}/${m.maxHp}` },
      ...m.maxMana ? [{ id: 'mana', name: 'MANA', bar: m.mana / m.maxMana, value: `${m.mana}/${m.maxMana}` }] : [],
      { id: 'level', name: 'LEVEL', value: String(m.level),
        ...m.toward ? { bar: Math.min(1, m.toward.have / Math.max(1, m.toward.need)) } : {} },
      ...(m.sheet?.qualities ?? []).map(q => ({ id: q.id, name: q.name.toUpperCase(), bar: q.score / 20, value: `${q.word.toUpperCase()} ${q.score}` }))];
  }
}
