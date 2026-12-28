import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import type { Choice } from '../../../src/presentation/choice-list';
import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';
import { Act } from './act';
import { ChoiceRow } from './choice-row';
import { FightHand, type Hand, type HandPage } from '../../../src/frame/fight-hand';
import { FightStakes } from '../../../src/presentation/fight-stakes';
import { RehearsalRows } from '../../../src/presentation/rehearsal-view';

// What the one whose turn it is can do, as a few things to do and not every act the rules allow (the owner, 9
// November: "something like eighteen action buttons"; Attack had opened a list of names). Across the foot: Attack, and
// beside it the kinds of other thing there are (Abilities, Spells, Items) and Other (defend, wait, withdraw, another
// way of striking). Attack, or anything else done to someone, is aimed by choosing whom on the field: those it can
// reach are lit on their own cards, with how likely it is, and the rest are not; one alone is struck at once.
export interface Aiming { choice: Choice; targets: Map<string, Choice> }
export class FightMoves {
  static readonly kinds = FightHand.kinds;
  // One composition for the hand (CN-06, the owner, 14 November): the menu a column that never becomes a row, and
  // beside it a details region of the same height that holds what the moment needs: the kind opened, whom to choose,
  // or what the move under the hand does. Nothing is put into a row once drawn, and nothing changes the hand's size:
  // opening a kind, aiming and changing target change what the details region holds, never its box.
  // Every level of it the engine's (FightHand, OR-8098 rule 9): the hand's first rows, a kind opened and whom, each at
  // most four, its More… and Back counted; the page plays the level it is on (panel: the node a row turned to) and
  // composes none of them.
  // leafAt: the page of the level opened to begin on (the page census's, which draws every page of every level).
  static View({ app, aiming, aim, panel, open, leafAt = 0 }: { app: ReaderApp; aiming?: Aiming;
    aim: (a?: Aiming) => void; panel?: string; open: (p?: string) => void; leafAt?: number }) {
    const sections = app.menu.sections, hand = FightMoves.hand(app), [gone, hover] = useState<{ move: Choice; turn: string }>();
    const fight = app.state.frame?.combat, whose = `${fight?.round ?? 0}:${fight?.actorName ?? ''}`;
    const under = FightHand.noted(gone, whose);
    // The page of a level opened, held here so that aiming from it and putting the aim aside comes back to the same
    // page.
    const [leaf, turn] = useState(leafAt), [whom, turnWhom] = useState(0);
    const at = panel === FightHand.threshold ? panel : FightHand.top;
    const first = FightHand.page(hand, at, 0), onward = sections.find(s => s.id === 'onward')?.choices;
    if (onward?.length) {
      return <div className="hand ended"><div className="hand-menu" role="toolbar" aria-label="What you can do">
        {onward.map((c, i) => <ChoiceRow.Act key={c.id} choice={c} draw={Act.draw(app)} className={i ? 'move' : 'move main'}
          label={Typography.curl(c.alone || Words.shown(c.label))} />)}</div></div>;
    }
    const take = (c: Choice) => { turnWhom(0); FightMoves.take(app, c, aim, open); };
    // The move under the hand said until the hand goes to another (the owner, 2 December, OR-7182: the note "should
    // not flicker in and out because the pointer briefly leaves an element"; src/presentation/attention's leave), or
    // the turn passes (FightHand.noted).
    const note = (c: Choice) => {
      const to = () => hover({ move: c, turn: whose });
      return { onMouseEnter: to, onFocus: to };
    };
    const said = <p className="hand-note">{under?.note ? Typography.curl(`${Words.shown(under.label)}: ${under.note}`) : ''}</p>;
    // Whom, asked in place of the hand's rows (the owner's playtest, 26 November, OR-1296: the targets had extended a
    // copy of the menu beneath it): the rows come back once one is chosen, or the aim put aside; a move aimed from a
    // kind opened comes back to that kind, at its page (OR-1561: Not now had dropped it for the hand's first rows).
    const room = first?.rows.length ?? 1;
    if (aiming) {
      return <div className="hand aiming"><FightMoves.Whom aiming={aiming} app={app}
        aim={a => { turnWhom(0); aim(a); }} room={room} page={whom} turn={turnWhom} /></div>;
    }
    const go = (node?: string) => { aim(); turn(0); open(node === FightHand.top ? undefined : node); };
    const level = panel && panel !== at ? FightHand.page(hand, panel, leaf) : undefined;
    if (panel && level) {
      return <div className="hand opened"><FightMoves.Kind key={panel} level={level} take={take} note={note}
        go={go} more={() => turn(leaf + 1)} room={room} said={said} /></div>;
    }
    const strike = sections.find(s => s.id === 'strike')?.choices[0];
    const words = new Set(['away', 'hurt', 'words', 'orders'].flatMap(id => sections.find(s => s.id === id)?.choices ?? []).map(c => c.id));
    return <div className="hand">
      <div className="hand-menu" role="toolbar" aria-label="What you can do">
        {(first?.rows ?? []).map(c => {
          const to = first!.to[c.id];
          // Engage begins the fight: a blow's mark, as an attack's row has (OR-10899).
          if (c.id === FightHand.engage) {
            return <ChoiceRow.Button key={c.id} className="move main" data={{ action: 'engage', choice: c.id }}
              onClick={() => c.command ? app.choose(c) : go(to)} plain="blow" label={c.label} aside={c.note} />;
          }
          if (to) { return <FightMoves.KindRow key={c.id} row={c} to={to} go={go} />; }
          if (c.id === strike?.id) {
            return <ChoiceRow.Button key={c.id} className="move main" data={{ action: 'attack', choice: c.id }} act={c.id}
              onClick={() => take(c)} plain="blow" label={FightMoves.attack(c)} {...FightMoves.stake(c)} />;
          }
          // Words (a call to yield: ChoiceList's words), and the way out where the fight is reckoned grave or deadly
          // (OR-1391), rows of the hand's own beside the blow, never in a kind.
          // And what answers a heavy blow gathered, risen for the turn, with what it does to it (FightStakes).
          if (c.stake || words.has(c.id) || at === FightHand.threshold) {
            return <ChoiceRow.Button key={c.id} className="move" data={{ action: 'words', choice: c.id }} act={c.id}
              onClick={() => take(c)} events={note(c)} label={Typography.curl(Words.shown(c.label))}
              {...(at === FightHand.threshold || sections.find(s => s.id === 'orders')?.choices.includes(c)) && c.note ? { aside: Typography.curl(c.note) } : FightMoves.stake(c)} />;
          }
          // The fight's pace, the contract's own acts (FightPace.of): the fight fought on, a row beside the blow that
          // says what stops it; one turn left to its fighter's tactics, quieter, at the menu's foot. And a rehearsal's own.
          if (c.command === 'fight:through' || RehearsalRows.move(c.command) !== undefined) {
            return <ChoiceRow.Act key={c.id} choice={c} draw={Act.draw(app)} className="move"
              label={Typography.curl(c.label)} {...c.note ? { aside: Typography.curl(c.note) } : {}} />;
          }
          return <ChoiceRow.Act key={c.id} choice={c} draw={Act.draw(app)} className="move quiet-row"
            label={Typography.curl(Words.shown(c.label))} {...c.id === 'fight:auto' ? { extra: <kbd className="row-key">T</kbd> } : {}} />;
        })}
      </div>
      <div className="hand-detail" aria-live="polite">
        {/* What the move under the hand does, in the one place it is said: never inside its row. */}
        {said}
      </div>
    </div>;
  }
  static hand(app: ReaderApp): Hand { return FightHand.asked(app.state.frame, app.menu.sections); }
  // Whom to aim at, asked in place of the hand's rows (OR-1296; OR-116's targets beside the act had become a second
  // menu under the first): each the act's own target, with how likely it is, as well as the reticle on its card. The
  // hand's own composition, as a kind opened is: the targets in the menu's place, where the hand's rows stood, and the
  // question and Not now beside them in the details region (OR-1563: drawn as one block in the hand's first column, the
  // targets had stood at the page's left on a wide screen, away from the menu column the hand's rows stand in). room:
  // how many rows the hand has, which the targets' menu keeps a row's room for each of, so that the hand holds still
  // (fight.css: not on a phone, where the question stands under them). At most four with Not now (rule 9): where
  // there are more than three, two at a time and More… (FightHand.whom).
  static Whom({ aiming, app, aim, room = 1, page = 0, turn }: { aiming: Aiming; app: ReaderApp; aim: (a?: Aiming) => void;
    room?: number; page?: number; turn?: (page: number) => void }) {
    const paged = FightHand.whom((aiming.choice.children ?? []).filter(t => t.command), page);
    return <>
      <div className="hand-menu whom" role="toolbar" aria-label="Whom"
        style={{ gridTemplateRows: `repeat(${room}, var(--choice-h))` }}>
        {paged.shown.map(t => <ChoiceRow.Button key={t.id} className="move whom-row"
          data={{ action: 'whom', choice: t.id }} act={t.id} onClick={() => app.choose(t)}
          label={Typography.curl(Words.upper(FightMoves.whom(t)))} aside={Typography.curl(t.stake ?? (FightMoves.ahead(t) || t.note?.split(' · ')[0] || ''))} />)}
      </div>
      <div className="hand-detail" aria-live="polite" data-empty={room - paged.shown.length}>
        {/* No question said over the targets (the owner's playtest, 5 December: "who do you strike?" is implicit from
            the structure of the form, and pushed the rows down): Not now alone, in the region kept for it. */}
        <div className="aiming" role="status" aria-label={`${Words.upper(FightMoves.verb(aiming.choice))}: whom?`}>
          {paged.pages > 1 && <FightMoves.More row={{ id: FightHand.more, label: 'More…', tone: 'creature',
            note: `${paged.at + 1} of ${paged.pages}` }} go={() => turn?.(paged.at + 1)} />}
          <FightMoves.Quiet action="unaim" go={() => aim()} label="Not now" />
        </div>
      </div>
    </>;
  }
  // A target's name, from its own label ("Strike the first rat" → "the first rat").
  private static whom(t: Choice): string { return t.alone || Words.shown(t.label); }
  // A kind opened (the owner's ruling 2: attending replaces the foreground, more than four are paged, never unfolded),
  // or the hand's More…: the engine's page of it (FightHand), its moves in place of the hand's, in their order (what
  // cannot be done now among them, saying why), and More… and Back beside them, where aiming's Not now is, with what
  // the move under the hand does; at most four in all (rule 9). A kind within the hand's More… opens in its place.
  static Kind({ level, take, note, go, more, room, said }: { level: HandPage; take: (c: Choice) => void;
    go: (node?: string) => void; more: () => void;
    note: (c: Choice) => Pick<ButtonHTMLAttributes<HTMLButtonElement>, 'onMouseEnter' | 'onMouseLeave' | 'onFocus'>;
    room: number; said: ReactNode }) {
    const moves = level.rows.filter(c => c.id !== FightHand.more && c.id !== FightHand.back);
    const turning = level.rows.find(c => c.id === FightHand.more), back = level.to[FightHand.back];
    return <>
      {/* A row's room for each of the hand's rows, as whom's (a kind of four moves had lifted the field and the rows under
          it by the fifth row's height as it opened: test/fight-geometry-browser). */}
      <div className="hand-menu kind-menu" role="toolbar" aria-label={level.title}
        style={{ gridTemplateRows: `repeat(${Math.max(room, moves.length)}, var(--choice-h))` }}>
        {moves.map(c => level.to[c.id] ? <FightMoves.KindRow key={c.id} row={c} to={level.to[c.id]!} go={go} />
          : <ChoiceRow.Button key={c.id} className={`move${c.disabled ? ' unusable' : ''}`}
            data={{ action: 'move', choice: c.id, disabled: c.disabled ? 'true' : undefined }} act={c.disabled ? undefined : c.id}
            onClick={() => take(c)} label={Typography.curl(Words.shown(c.label))} glyph={c.emblem}
            {...c.disabled ? { aside: Typography.curl(c.disabled) } : FightMoves.stake(c)} events={note(c)} />)}
      </div>
      <div className="hand-detail" aria-live="polite">
        <div className="aiming kind-ways">
          {turning && <FightMoves.More row={turning} go={more} />}
          <FightMoves.Quiet action="panel-back" row={FightHand.back} go={() => go(back)} label="Back" />
        </div>
        {said}
      </div>
    </>;
  }
  // A row of the hand that opens a level of it (a kind of move, More…), the engine's (FightHand), in place of the rows.
  static KindRow({ row, to, go }: { row: Choice; to: string; go: (node: string) => void }) {
    return <ChoiceRow.Button className="move kind" data={{ action: 'panel', panel: to, choice: row.id }}
      onClick={() => go(to)} label={Typography.curl(row.label)} />;
  }
  // The next page of a level of the hand (a kind's moves, whom), the engine's More… (rule 9: counted among the four).
  static More({ row, go }: { row: Choice; go: () => void }) {
    return <ChoiceRow.Button className="move quiet" data={{ action: 'more-moves', choice: row.id }} onClick={go}
      plain="neutral" label={row.label} aside={row.note ?? ''} />;
  }
  // Out of aiming, or of a kind opened, a level at a time (Escape does the same): a row of the one menu, quiet beside
  // the moves (OR-05), never a button of the page's own (OR-94).
  static Quiet({ action, go, label, row }: { action: string; go: () => void; label: string; row?: string }) {
    return <ChoiceRow.Button className="move quiet" data={{ action, choice: row }} onClick={go} plain="neutral"
      label={label}
      extra={<kbd className="row-key">Esc</kbd>} />;
  }
  // The blow as the engine names it ("Shoot with the dart"), as the Spectrum's first row says it: "Attack" had said
  // nothing of what was in hand (the owner, 30 November: the zx fight more satisfying). Said "Attack" where the engine
  // names it nothing; no blow is named "Attack…" (OR-5201: the page had matched it, a name no rule nor catalog gives).
  private static attack(c: Choice): string {
    return Words.shown(c.label).replace(/^Strike/, 'Attack') || 'Attack';
  }
  // What a row says of itself at its right: what it does to a heavy blow gathered; else, aimed at one alone, how likely
  // it lands and what it then costs them (OR-11182), in few words where there is no room for both.
  private static stake(c: Choice): { aside?: string; brief?: string } {
    if (c.stake) { return { aside: Typography.curl(c.stake), ...c.stakeBrief ? { brief: c.stakeBrief } : {} }; }
    const said = FightMoves.ahead(c);
    return said ? { aside: Typography.curl(said), ...c.odds && c.harm ? { brief: `for ${c.harm}` } : {} } : {};
  }
  private static ahead(c: Choice): string { return FightStakes.noted(c).filter(Boolean).join(', '); }
  private static verb(c: Choice): string { return Words.shown(c.label).replace(/^Strike/, 'Attack').toLowerCase(); }
  // Something to do: at once when it is done to nobody or to one alone, the kind it was chosen from put away; else
  // aimed on the field, the kind kept open beneath the aim, for Not now to come back to (OR-1561).
  // What cannot be done now (a spell with no slot left) is never aimed: it had opened "choose whom, on the field" with
  // no one to choose and nothing saying why (the second blind playtest, BL-02: Ander's Charm Person, its one slot
  // spent). Its row says why, and touching it does nothing more.
  static take(app: ReaderApp, c: Choice, aim: (a?: Aiming) => void, open: (p?: string) => void) {
    if (c.disabled) { return; }
    if (c.command && !c.children) { open(); app.choose(c); return; }
    // Each picked out on its card, those the rows say the same of besides (Choice.alike: OR-12810).
    const rows = (c.children ?? []).flatMap(t => [t, ...t.alike ?? []]);
    const targets = new Map(rows.flatMap(t => {
      const id = t.id.split('/').pop();
      return id && t.command ? [[id, t] as [string, Choice]] : [];
    }));
    if (targets.size === 1) { open(); app.choose([...targets.values()][0]!); return; }
    aim({ choice: c, targets });
  }
}
