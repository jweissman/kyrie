import type { ReaderApp } from '../reader-app';
import type { CombatantRow } from '../../../src/ui/screen-types';
import { Words } from '../../../src/presentation/words';
import { ZxScreen, type ZxLine } from './zx-screen';
import { ZxTree } from './zx-tree';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';

// The fight and the book in the Spectrum's templates (OR-2222). The fight: the round and whose turn, each side a line
// a fighter (their hurt as numbers, down said so), the last blows told, what is coming, and what the one whose turn it
// is can do, the kinds and whom to aim at walked one level at a time (ZxTree). The book: the character, in lines (who,
// what they are, their hurt, their level and how far to the next, the purse), and the sheet's and the pack's acts as
// rows; Options and the way back as rows of their own, as the painted Book has them.
export class ZxSides {
  static readonly told = 3;
  static Fight({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, combat = frame.combat!, [path, go] = ZxTree.usePath(frame);
    const turn = combat.outcome ? Words.upper(combat.outcome) : combat.ours ? `${combat.actorName}’s turn`
      : `${combat.actorName} acts`;
    const lines: ZxLine[] = [...combat.foes.map(f => ZxSides.fighter(f, 'foe')), ...combat.allies.map(f => ZxSides.fighter(f, 'ally')),
      ...(combat.exchanges.length ? combat.exchanges.slice(-ZxSides.told).map(e => ({ text: ZxPages.plain(e.text), kind: 'blow' }))
        : frame.opening.filter(Boolean).map(t => ({ text: ZxPages.plain(t), kind: 'began' }))),
      ...combat.ours && !combat.outcome ? (combat.coming ?? []).map(t => ({ text: ZxPages.plain(t), kind: 'coming' })) : [],
      ...(combat.after ?? []).map(t => ({ text: ZxPages.plain(t), kind: 'after' }))];
    const rows = s.pending ? [] : ZxTree.rows(app, app.menu.sections, { path, go });
    return <ZxScreen.View parts={{ kind: 'fight', id: `fight:${combat.turn}:${combat.exchanges.length}:${path.join('/')}`,
      head: ['A FIGHT', `ROUND ${Math.max(1, combat.round)}`, ZxPages.plain(frame.screen.place.name)], title: turn, lines,
      rows, lit: 0, ...path.length ? { back: () => go(path.slice(0, -1)) } : {},
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
  static fighter(f: CombatantRow, side: 'foe' | 'ally'): ZxLine {
    const hurt = f.down || f.hp <= 0 ? 'down' : `${f.hp}/${f.maxHp}`;
    return { text: `${side === 'foe' ? '†' : '☺'} ${ZxPages.plain(f.name)}  ${hurt}${f.statuses.length
      ? `  ${f.statuses.join(', ')}` : ''}`, kind: side };
  }
  static Book({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, [path, go] = ZxTree.usePath(`${s.view}:${s.member}:${frame.screen.elapsed}`);
    const m = frame.screen.party.find(x => x.id === s.member) ?? frame.screen.party[0], p = frame.screen.purse;
    const lines: ZxLine[] = m ? [{ text: ZxPages.plain(m.line), kind: 'who' },
      { text: `Hurt ${m.hp}/${m.maxHp}${m.maxMana ? `  Mana ${m.mana}/${m.maxMana}` : ''}  Level ${m.level}` },
      ...m.progress ? [{ text: ZxPages.plain(m.progress) }] : [],
      ...m.conditions.length ? [{ text: m.conditions.join(', ') }] : [],
      { text: `${p.coin} ${p.currency ?? 'coin'}, ${p.rations} ${p.rations === 1 ? 'ration' : 'rations'}` }] : [];
    const rows = [...ZxTree.rows(app, app.menu.sections, { path, go }),
      ...path.length ? [] : [{ id: 'zx-options', label: 'Options', go: () => app.setState({ phase: 'options' }) },
        { id: 'zx-scene', label: 'Back to the scene', go: () => app.setState({ view: 'here', cursor: 0 }) }]];
    return <ZxScreen.View parts={{ kind: 'book', id: `book:${s.view}:${s.member}:${path.join('/')}:${frame.screen.elapsed}`,
      head: ['YOUR CHARACTER'], title: ZxPages.plain(m?.name ?? ''), lines, rows, lit: 0,
      back: path.length ? () => go(path.slice(0, -1)) : app.back, ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} }} />;
  }
}
