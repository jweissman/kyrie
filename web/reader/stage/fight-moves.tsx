import { useEffect, useState } from 'react';
import type { Choice } from '../../../src/presentation/choice-list';
import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';
import { Act } from './act';
import { ChoiceRow, type RowParts } from './choice-row';
import { FightHand, type Hand } from '../../../src/frame/fight-hand';
import { HandWalk, type HandPath } from '../../../src/frame/hand-walk';
import { WayOut } from '../../../src/frame/way-out';
import { FightStakes } from '../../../src/presentation/fight-stakes';
import { RehearsalRows } from '../../../src/presentation/rehearsal-view';
import { PageAway } from './page-away';

// What the one whose turn it is can do, as a few things to do and not every act the rules allow (the owner, 9
// November: "something like eighteen action buttons"; Attack had opened a list of names). Attack, or anything else done
// to someone, is aimed by choosing whom, in the rows or on the field: those it can reach are lit on their own cards,
// with how likely it is, and the rest are not; one alone is struck at once.
export interface Aiming { choice: Choice; targets: Map<string, Choice> }
// Where the hand is walked: the pages turned to (HandWalk), and turning.
export interface HandWalked { path: HandPath; go: (path: HandPath) => void }
export class FightMoves {
  // One composition for the hand (CN-06, the owner, 14 November): the menu a column that never becomes a row, and by
  // it a details region that says what the move under the hand does. Nothing is put into a row once drawn, and nothing
  // changes the hand's size: opening a kind and aiming change what the menu holds, never its box.
  // Every page of it the engine's (FightHand, OR-8098 rule 9): the hand's first rows, a kind opened, whom, each at most
  // four rows, all of them in the one menu, in their order. What a page is gone back from by is no row of it, but the ×
  // in the page's corner and Escape, a page at a time, as a talk is left (WayOut.hand; the owner, 17 December: "it
  // should always be available in the play environment ('back', 'take your leave') without needing a menu item";
  // OR-13469): Not now and Back had stood in the details region, apart from the rows they were counted among.
  static View({ app, path, go }: { app: ReaderApp } & HandWalked) {
    const hand = FightMoves.hand(app), { page, aim } = HandWalk.at(hand, path), [gone, hover] = useState<{ move: Choice; turn: string }>();
    const fight = app.state.frame?.combat, whose = `${fight?.round ?? 0}:${fight?.actorName ?? ''}`;
    const onward = app.menu.sections.find(s => s.id === 'onward')?.choices;
    if (onward?.length) {
      return <div className="hand ended"><div className="hand-menu" role="toolbar" aria-label="What you can do">
        {onward.map((c, i) => <ChoiceRow.Act key={c.id} choice={c} draw={Act.draw(app)} className={i ? 'move' : 'move main'}
          label={Typography.curl(c.alone || Words.shown(c.label))} />)}</div></div>;
    }
    // The move under the hand said until the hand goes to another (the owner, 2 December, OR-7182: the note "should
    // not flicker in and out because the pointer briefly leaves an element"; src/presentation/attention's leave), or
    // the turn passes (FightHand.noted), or a page without it is turned to: that of the move aimed keeps it.
    const note = (c: Choice) => () => hover({ move: c, turn: whose });
    // A page turned to keeps a row's room for each of the hand's first rows, so that the hand holds still while it is
    // open (OR-1296, OR-1563).
    const rows = page?.rows ?? [], under = FightHand.noted(gone, whose, aim ? [aim] : rows), first = HandWalk.at(hand, path.slice(0, 1)).page?.rows.length ?? 0;
    const away = WayOut.hand(page);
    return <div className={`hand${aim ? ' aiming' : away ? ' opened' : ''}`}>
      {away && <FightMoves.Away away={away} go={() => go(HandWalk.back(path))} />}
      <div className={`hand-menu${aim ? ' whom' : ''}`} role="toolbar" aria-label={aim ? `${Words.upper(FightMoves.verb(aim))}: whom?`
        : page?.title || 'What you can do'}
        style={away && { gridTemplateRows: `repeat(${Math.max(first, rows.length)}, var(--choice-h))` }}>
        {rows.map(c => aim && c.command ? <FightMoves.Whom key={c.id} app={app} target={c} />
          : <FightMoves.Row key={c.id} app={app} row={c} at={{ path, go }} note={note(c)} />)}
      </div>
      <div className="hand-detail" aria-live="polite">
        {/* What the move under the hand does, in the one place it is said: never inside its row. */}
        <p className="hand-note">{under?.note ? Typography.curl(`${Words.shown(under.label)}: ${under.note}`) : ''}</p>
      </div>
    </div>;
  }
  static hand(app: ReaderApp): Hand { return FightHand.asked(app.state.frame, app.menu.sections); }
  // The way out of a page of the hand, and Escape with it, taken before the page's own keys (capture) and kept from them
  // while there is something to put away: Escape had put the aiming away and opened the game's own page of then over
  // the fight as well (OR-4480's app.back, 2 December).
  static Away({ away, go }: { away: Choice; go: () => void }) {
    useEffect(() => {
      const key = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' && e.key !== 'Backspace') { return; }
        e.stopImmediatePropagation(); go();
      };
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    });
    return <PageAway.Mark away={away} go={go} />;
  }
  // A row of the hand: what turns to another page of it (a kind of move, More…, Back where the page has nothing else to
  // press); the fight's pace, the contract's own acts; or a move, aimed or done.
  static Row({ app, row: c, at, note }: { app: ReaderApp; row: Choice; at: HandWalked; note: () => void }) {
    const hand = FightMoves.hand(app), { page } = HandWalk.at(hand, at.path), take = () => FightMoves.take(app, c, at);
    // Engage begins the fight: a blow's mark, as an attack's row has (OR-10899).
    if (c.id === FightHand.engage) {
      return <ChoiceRow.Button className="move main" data={{ action: 'engage', choice: c.id }} plain="blow"
        onClick={() => c.command ? app.choose(c) : take()} label={c.label} aside={c.note} />;
    }
    if (page?.to[c.id] || [FightHand.more, page?.back?.id].includes(c.id)) {
      return <ChoiceRow.Button className="move kind" data={{ action: 'panel', panel: page?.to[c.id], choice: c.id }} onClick={take}
        label={Typography.curl(c.label)} {...c.note ? { aside: c.note } : {}} />;
    }
    // The fight's pace (FightPace.of): the fight fought on, a row beside the blow that says what stops it; one turn left
    // to its fighter's tactics, quieter. And a rehearsal's own.
    // What a row of its comes to is said on it (a fight that goes on by itself, asking of a danger: OR-14114).
    const pace = app.menu.sections.some(s => ['pace', 'clock'].includes(s.id) && s.choices.includes(c));
    if (pace || RehearsalRows.move(c.command) !== undefined) {
      const quiet = pace && c.command !== 'fight:through' && !c.stakeBrief;
      return <ChoiceRow.Act choice={c} draw={Act.draw(app)} className={`move${quiet ? ' quiet-row' : ''}`}
        label={Typography.curl(quiet ? Words.shown(c.label) : c.label)} {...c.note && !quiet ? { aside: Typography.curl(c.note), brief: c.stakeBrief } : {}}
        {...c.id === 'fight:auto' ? { extra: <kbd className="row-key">T</kbd> } : {}} />;
    }
    if (!page?.back && app.menu.sections.find(s => s.id === 'strike')?.choices[0]?.id === c.id) {
      return <ChoiceRow.Button className="move main" data={{ action: 'attack', choice: c.id }} act={c.id} onClick={take}
        plain="blow" label={FightMoves.attack(c)} {...FightMoves.stake(c)} />;
    }
    return <ChoiceRow.Button className={`move${c.disabled ? ' unusable' : ''}`} act={c.disabled ? undefined : c.id}
      data={{ action: 'move', choice: c.id, disabled: c.disabled ? 'true' : undefined }} onClick={take} glyph={c.emblem}
      events={{ onMouseEnter: note, onFocus: note }} label={Typography.curl(Words.shown(c.label))} {...FightMoves.said(app, c)} />;
  }
  // What a move's row says of itself at its right: why it cannot be done now; what an order to the company, or a row of
  // the threshold, comes to; else what is at stake in it.
  private static said(app: ReaderApp, c: Choice): Pick<RowParts, 'aside' | 'brief'> {
    if (c.disabled) { return { aside: Typography.curl(c.disabled) }; }
    const told = !!app.state.frame?.combat?.threshold || app.menu.sections.find(s => s.id === 'orders')?.choices.includes(c);
    return told && c.note ? { aside: Typography.curl(c.note), ...c.stakeBrief ? { brief: c.stakeBrief } : {} } : FightMoves.stake(c);
  }
  // Whom to aim at, asked in place of the hand's rows, where they stood (the owner's playtest, 26 November, OR-1296: the
  // targets had extended a copy of the menu beneath it): each the act's own target, with how likely it is, as well as
  // the reticle on its card. No question is said over them (the owner's playtest, 5 December: "who do you strike?" is
  // implicit from the structure of the form, and pushed the rows down).
  static Whom({ app, target: t }: { app: ReaderApp; target: Choice }) {
    return <ChoiceRow.Button className="move whom-row" data={{ action: 'whom', choice: t.id }} act={t.id}
      onClick={() => app.choose(t)} label={Typography.curl(Words.upper(t.alone || Words.shown(t.label)))}
      aside={Typography.curl(t.stake ?? (FightMoves.ahead(t) || t.note?.split(' · ')[0] || ''))} />;
  }
  // The blow as the engine names it ("Shoot with the dart"), as the Spectrum's first row says it: "Attack" had said
  // nothing of what was in hand (the owner, 30 November: the zx fight more satisfying). Said "Attack" where the engine
  // names it nothing; no blow is named "Attack…" (OR-5201: the page had matched it, a name no rule nor catalog gives).
  private static attack(c: Choice): string {
    return Words.shown(c.label).replace(/^Strike/, 'Attack') || 'Attack';
  }
  // What it does to a heavy blow gathered; else, aimed at one alone, how likely it lands and what it then costs them
  // (OR-11182), in few words where there is no room for both.
  private static stake(c: Choice): Pick<RowParts, 'aside' | 'brief'> {
    if (c.stake) { return { aside: Typography.curl(c.stake), ...c.stakeBrief ? { brief: c.stakeBrief } : {} }; }
    const said = FightMoves.ahead(c);
    return said ? { aside: Typography.curl(said), ...c.odds && c.harm ? { brief: `for ${c.harm}` } : {} } : {};
  }
  private static ahead(c: Choice): string { return FightStakes.noted(c).filter(Boolean).join(', '); }
  private static verb(c: Choice): string { return Words.shown(c.label).replace(/^Strike/, 'Attack').toLowerCase(); }
  // Something to do: a page turned to; whom a move is aimed at, the page it was chosen on kept beneath the aim, to come
  // back to (OR-1561); or done at once, when it is done to nobody or to one alone, the pages put away (and at the
  // threshold, the fight gone into).
  // What cannot be done now (a spell with no slot left) is never aimed: it had opened "choose whom, on the field" with
  // no one to choose and nothing saying why (the second blind playtest, BL-02: Ander's Charm Person, its one slot
  // spent). Its row says why, and touching it does nothing more.
  static take(app: ReaderApp, c: Choice, { path, go }: HandWalked) {
    if (c.disabled) { return; }
    const to = HandWalk.turned(FightMoves.hand(app), path, c);
    if (to) { go(to); return; }
    go(path.slice(0, 1));
    app.choose(HandWalk.act(c));
  }
  // Whom the move aimed can be done to, each to be picked out on its own card, those the rows say the same of besides
  // (Choice.alike: OR-12810).
  static aiming(app: ReaderApp, path: HandPath): Aiming | undefined {
    const { aim } = HandWalk.at(FightMoves.hand(app), path);
    return aim && { choice: aim, targets: new Map(FightHand.whom(aim).flatMap(t => [t, ...t.alike ?? []])
      .flatMap(t => { const id = t.id.split('/').pop(); return id && t.command ? [[id, t] as const] : []; })) };
  }
}
