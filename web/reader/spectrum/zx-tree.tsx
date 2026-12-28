import { useState } from 'react';
import type { ReaderApp } from '../reader-app';
import type { Choice, Section } from '../../../src/presentation/choice-list';
import { ChoiceIds } from '../../../src/presentation/choice-ids';
import { FightHand, type Hand } from '../../../src/frame/fight-hand';
import { ZxPages } from './zx-pages';
import type { ZxRow } from './zx-rows';
import { Grave } from '../../../src/presentation/grave';
import { Presses } from '../../../src/presentation/press';

// A menu the engine gives as sections of choices, some opening others (a fight's kinds and whom a blow is aimed at;
// the character's sheet and pack), walked one level at a time in the Spectrum's rows: a section of one choice is that
// choice, a section of more is a row that opens it, a choice with choices under it opens them (one under it alone is
// done at once), and every level past the first has Back. Which level is open is the Spectrum's to keep, as the
// painted page keeps its own (FightMoves' kind and aim, Folds): the engine asks the sheet as lists, not as a question
// with its own steps (OR-2414, a separation finding), and a fight as its hand (FightHand), level by level.
export type ZxPath = string[];
export class ZxTree {
  static usePath(screen: unknown): [ZxPath, (p: ZxPath) => void] {
    const [at, go] = useState<{ screen: unknown; path: ZxPath }>({ screen, path: [] });
    return [at.screen === screen ? at.path : [], (path: ZxPath) => go({ screen, path })];
  }
  static rows(app: ReaderApp, sections: Section[], walk: { path: ZxPath; go: (p: ZxPath) => void }): ZxRow[] {
    const { path, go } = walk;
    const top: Choice[] = sections.flatMap(s => s.choices.length === 1 || ['pace', 'clock', 'onward'].includes(s.id)
      ? s.choices : [{ id: `section:${s.id}`, label: s.title || s.id, tone: s.tone, children: s.choices } as Choice]);
    let level = top;
    for (const id of path) { level = ZxTree.flat(level.find(c => c.id === id)?.children ?? []); }
    const rows = level.map(c => ZxTree.row(app, c, { path, go }));
    return path.length ? [...rows, { id: 'zx-back', label: 'Back', go: () => go(path.slice(0, -1)) }] : rows;
  }
  // A fight's rows: the hand's level the path has turned to ("at:<node>:<page>"), or, past it, whom the move chosen in
  // it is aimed at. A row that turns to another level says so ("Abilities…"); Back and More… are the hand's own.
  static hand(app: ReaderApp, hand: Hand, walk: { path: ZxPath; go: (p: ZxPath) => void }): ZxRow[] {
    const { path, go } = walk, turned = path.findLast(p => p.startsWith('at:')) ?? ZxTree.at(hand.opens ?? FightHand.top);
    const [, node, leaf] = turned.split(':') as [string, string, string], level = FightHand.page(hand, node, Number(leaf));
    const aimed = path.at(-1) === turned || !path.length ? undefined : level?.rows.find(r => r.id === path.at(-1));
    if (aimed) {
      return [...ZxTree.flat(aimed.children ?? []).map(c => ZxTree.row(app, c, walk)),
        { id: 'zx-back', label: 'Back', go: () => go(path.slice(0, -1)) }];
    }
    return (level?.rows ?? []).map(c => {
      const to = c.id === FightHand.more && !level!.to[c.id] ? ZxTree.at(node, Number(leaf) + 1)
        : level!.to[c.id] && ZxTree.at(level!.to[c.id]!);
      // At the threshold what Engage means is said with it: one line stands under the rows, with room for two.
      const said = c.id === FightHand.engage && c.about ? { ...c, note: [c.note, c.about].filter(Boolean).join(': ') } : c;
      if (!to || c.command) { return ZxTree.row(app, said, { path: path.length ? path : [turned], go }); }
      const label = ZxPages.plain(c.label), whole = c.id === FightHand.back || label.endsWith('…');
      return { id: c.id, label: whole ? label : `${label}…`, go: () => go([to]),
        ...c.note ? { say: ZxPages.plain(c.note) } : {} };
    });
  }
  private static at(node: string, page = 0): string { return `at:${node}:${page}`; }
  // A fold of "more" under a kind is opened in place, not a level of its own.
  private static flat(choices: Choice[]): Choice[] {
    return choices.flatMap(c => ChoiceIds.folded(c) ? c.children ?? [] : [c]);
  }
  private static row(app: ReaderApp, c: Choice, walk: { path: ZxPath; go: (p: ZxPath) => void }): ZxRow {
    const under = (c.children ?? []).filter(k => k.command || k.children?.length);
    const go = !under.length ? () => app.choose(c) : under.length === 1 && under[0]!.command && !under[0]!.children?.length
      ? () => app.choose(under[0]!) : () => walk.go([...walk.path, c.id]);
    // A grave one is said first and done when chosen again, in the engine's words for it, which is chosen once the
    // session's (Question.armed, OR-2802).
    const asks = Grave.armed(c, app.state.frame?.question);
    // Whom it is aimed at, as the engine's row names it (the one under it where it is done at once).
    const aims = c.targets?.[0] ?? (under.length === 1 ? under[0]!.targets?.[0] : undefined);
    // The act just done, offered again: held to be done again, as the engine asks (Frame.repeat, OR-2226).
    const repeat = Presses.again(app.state.frame?.repeat, c.command);
    return { id: c.id, label: `${ZxPages.plain(c.label)}${under.length > 1 ? '…' : ''}`,
      go: repeat ? () => app.choose(c, true) : go, ...repeat ? { press: repeat.press } : {}, ...aims ? { aims } : {},
      ...c.disabled ? { shut: ZxPages.plain(c.disabled) } : {},
      ...asks ? { say: ZxPages.plain(asks) } : c.note ? { say: ZxPages.plain(c.note) } : {} };
  }
}
