import { Pressable } from '../pressable';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CombatScreen } from '../../../src/presentation/screen-types';
import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';
import { FightLog } from '../fight-log';
import { Scrolled } from './scrolled';
import { PageFrame } from '../page-frame';
import { FightMoves, type Aiming } from './fight-moves';
import { FightPlay } from './fight-play';
import { FightAtThreshold } from './fight-at-threshold';
import { FightCard } from './fight-card';
import { FightWorn } from './fight-worn';
import { Act } from './act';
import { ChoiceRow } from './choice-row';
import { RoundsTold, type RoundLine } from '../../../src/ui/rounds-told';
import { FightTold, type FightPart } from '../../../src/frame/fight-told';
import { Counted } from '../../../src/counted';
import { Glyphs } from '../creation/glyphs';

// A fight. The company on one side and what it fights on the other, each with how hurt they are, what they are under
// and (for a foe) what it means to do; between them what has just happened, large, the latest last, the blows just
// before it quieter above; whose turn it is and who follows; and beneath, what the one whose turn it is can do, as
// cards. The whole fight so far is shown in place of what just happened, at a touch, and put away again (it had been
// a web page's fold: play 7). A word said in the middle of it never hides what happened. Once it has ended, the page
// stays: the last blows, how it ended and what it was worth, and how each side stands, until the player goes on.
export class FightStage {
  // The fight at its threshold (OR-10899), until it is engaged or one of the company acts; then its page, come across
  // from the right where it was engaged. One that plays itself has no threshold, and tells how it opened in its log.
  static View({ app }: { app: ReaderApp }) {
    const [engaged, engage] = useState(false), opens = FightMoves.hand(app).opens, fight = app.state.frame?.combat;
    return opens && !engaged ? <FightAtThreshold.View app={app} opens={opens} engage={() => { engage(true); }} />
      : <FightStage.Fought app={app} across={engaged || !!fight?.time && !fight.watched} />;
  }
  // The acts and the sides each say when more of them lies below (see Scrolled).
  static Fought({ app, across }: { app: ReaderApp; across: boolean }) {
    const [log, show] = useState(false), moves = useRef(null), sides = useRef(null),
      told = useRef(null), field = useRef(null);
    const [aiming, aim] = useState<Aiming | undefined>(), [panel, open] = useState<string | undefined>();
    const s = app.state, frame = s.frame!, asked = frame.combat!, mark = s.fight;
    // The round as it is played, blow by blow; then as it stands (FightPlay).
    const play = FightPlay.use(asked, mark), combat = play?.seen ?? asked, beat = play?.beat;
    // Aiming and an open kind are let go whenever the fight moves on, and with Escape.
    useEffect(() => { aim(undefined); open(undefined); }, [asked.round, asked.actorName, asked.exchanges.length]);
    // A level at a time, as Not now and Back are (OR-1561): out of aiming to the kind it was aimed from, then the hand.
    // Taken before the page's own keys (capture) and kept from them while there is something to put away: Escape had
    // put the aiming away and opened the game's own page of then over the fight as well (OR-4480's app.back, 2 December).
    useEffect(() => {
      const key = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' || !(aiming || panel)) { return; }
        e.stopImmediatePropagation();
        if (aiming) { aim(undefined); } else { open(undefined); }
      };
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    }, [aiming, panel]);
    const first = mark?.first ?? true;
    // Ended, the fight says how, once, above (the owner, 11 November late: "The fight is won" over "The fight is
    // over").
    const turn = Typography.curl(combat.whose ?? '');
    Scrolled.useCue(moves, asked); Scrolled.useCue(sides, asked); Scrolled.useCue(field, combat);
    Scrolled.useCue(told, combat); Scrolled.useCue(told, log);
    // The log at its newest: where the telling scrolls on its own (the field on a wide screen), each blow told and the
    // fight's end bring its foot into view (the owner's fight of 2 December, looked at to its end: the log had stayed
    // at round 1, the last blows and what the fight cost under its fold). Before the first blow it stands at its head,
    // where how the fight began and the reckoning are.
    useLayoutEffect(() => {
      const el = told.current as HTMLElement | null;
      // While a round is played its newest line is the one being shown: at its foot.
      if (el && !log && beat) { el.scrollTop = el.scrollHeight; return; }
      if (el && !log && combat.exchanges.length && el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY !== 'visible') {
        // Ended, as a turn is: from the newest blows' head, how it ended and what it cost under them in the taller log
        // an end has (fight.css, .ended). At its foot, the blow that ended it had been scrolled away over the end's own
        // lines, and the fight told only that someone fell (the owner's playtest, 13 December, OR-8422).
        // At its foot, but never past the newest line's head: what is coming, said under it, may run under the fold
        // (OR-7360: in the field's narrower column the coming lines had pushed the newest blow above the log's top).
        // The first drawn: on an upright screen the newest are Fresh's, not the log's (data-fresh). Clear of the sign that
        // more stands above it or below (Scrolled.signed), which covers whatever line it would cut.
        const newest = [...el.querySelectorAll<HTMLElement>('.told.latest')].filter(e => e.getClientRects().length), latest = newest[0];
        const top = el.getBoundingClientRect().top - el.scrollTop, clear = Scrolled.signed(el) + 2;
        const head = latest ? latest.getBoundingClientRect().top - top - clear : Infinity;
        // Before the company has first acted, the telling from as near its head as keeps the newest line whole in view:
        // the reckoning, its first line since OR-8024, had been cut at the top of the shorter log over the rows.
        const foot = latest && FightStage.unacted(combat) ? latest.getBoundingClientRect().bottom - top + clear - el.clientHeight : head;
        // Ended, on to what it cost, at the log's foot, but never past the blow that ended it: a long last round had left
        // the cost under the fold of a log the company stands over (OR-12537).
        const ending = combat.outcome ? newest.at(-1)?.getBoundingClientRect().top : undefined;
        el.scrollTop = ending === undefined ? Math.min(el.scrollHeight, head, Math.max(0, foot))
          : Math.max(head, Math.min(ending - top - clear, el.scrollHeight - el.clientHeight));
      }
    }, [combat.exchanges.length, combat.outcome, log, !beat]);
    // The field held in view over the hand to its last foe's foot, so that on a phone the hand never stands under a foe
    // cut at the field's fold (the owner, 2 December); the company stands under it, always in view.
    Scrolled.useHeld(sides, '.foes', asked);
    // A fight the page never had to ask about (one foregone, fought through by the company's own tactics: BP-01) is
    // told by its end, in a sentence or two, not shown as a fight page; one rehearsed has its own ways on, and is.
    if (asked.outcome && !asked.onward && (mark?.first ?? true)) { return <FightStage.Told app={app} log={log} show={show} />; }
    // A heavy blow taken shakes the field once (keyed by the blow, as the Spectrum's).
    const shake = FightStage.shaken(combat) ? ` shaken${(combat.exchanges.at(-1)?.n ?? 0) % 2 ? ' again' : ''}` : '';
    // The page in its regions (OR-8024, the owner, 8 December: the head had been "chaos", the round, the place, the
    // company's numbers, the reckoning and "The fight so far" in one line, the last related to nothing beside it): the
    // head one line, the round and the place, and under it who acts this round; the foes and the company, each by the
    // one card (FightCard); the telling under its own heading, which holds the way to the whole fight; whose
    // turn; the rows.
    return (
      <PageFrame.View kind="fight" className={`fight${asked.time ? ' active-time' : ''}${across ? ' across' : ''}${aiming ? ' aiming' : ''}${combat.stage ? ` ${combat.stage}` : ''} layout-field${log ? ' reading' : ''}${asked.outcome ? ' ended' : ''}${beat ? ' playing' : ''}`}
        header={<div className="status">
          <p className="head-line"><FightStage.Head combat={combat} /><span className="sep" aria-hidden="true"> · </span>
            <span data-id="place">{Typography.curl(frame.screen.place.name)}</span></p>
          <FightStage.Order order={FightTold.order({ ...combat, ...asked.time ? { time: asked.time } : {} })} /></div>}
        narrative={<>{(combat.laws ?? []).map(l => <p key={l.name} className="law"><b>{l.name}.</b> {l.text}</p>)}
        <div className="sides" ref={sides}>
          {/* The field of cards: the foes', and beside it the company's, by the one card (FightCard). */}
          <div className={`field${shake}`} ref={field}>
            <FightCard.Side fighters={combat.foes} foe dark={!!frame.screen.dark} next={FightTold.threat(asked)} {...{ beat, app, aiming }} />
          </div>
        </div>
        <FightCard.Side fighters={combat.allies} {...{ beat, app, aiming }} />
        {/* The telling under its own heading, which turns it to the whole fight and back: the toggle on what it toggles
            (it had stood at the head's far end, over nothing it opened). On a wide screen it stands over the rows, cause
            over answer; on a phone its heading stands over the newest lines (Fresh), the log before it a scroll away. */}
        <div className="telling" data-region="telling">
          <FightStage.TellingHead log={log} show={show} />
          <div className="beat" aria-live="polite" ref={told}>{log ? <FightLog.Memo exchanges={combat.exchanges} began={s.frame!.opening} />
            : <FightStage.Field app={app} combat={combat} first={first} across={across} />}</div>
        </div>
        {/* Fresh's newest lines not while the whole fight is read: they are the log's own, and said twice beside it
            they had read as a blow told again in a round that had none (impatient-presser-v3-1, P17, OR-10180). */}
        <div className="turn"><FightWorn.Said fighters={[...combat.allies, ...combat.foes]} />
          <FightStage.Fresh app={app} combat={combat} playing={!!beat} reading={log} across={across} /><p className="now">{turn}
          {s.pending && <span className="working"> · {Typography.curl(Words.lastSaid(s.pending.said))}…</span>}</p>
          {/* The fight's turn (see FightTurn: OR-1971), over the rows that answer it, the way out beside the blow, while
              it holds: in the beat it had been under the round's blows, out of view on a desk and on a phone. */}
          {combat.ours && !combat.outcome && combat.grind && <p className="grind" data-region="grind">
            {Typography.curl(combat.grind)}</p>}</div></>}
        menu={<div className="moves" ref={moves}>
          <FightMoves.View app={app} aiming={aiming} aim={aim} panel={panel} open={open} />
        </div>} />
    );
  }
  // Who acts this round, in turn, the next first (the engine's order: initiative is drawn again each round, so it is
  // said as this round's, never the fight's). Its line is kept when there is none to say (one left, the fight over),
  // so that nothing under the head moves.
  // One line, however narrow the page: those who would wrap onto a second are not drawn, and the last drawn says more
  // follow (on a phone a band of three had wrapped the line, and everything under it moved down a line's height).
  static Order({ order }: { order?: FightPart }) {
    const list = useRef<HTMLOListElement>(null), names = order?.text;
    useLayoutEffect(() => {
      const ol = list.current;
      if (!ol?.parentElement) { return undefined; }
      const fit = FightStage.fit.bind(FightStage, ol), seen = new ResizeObserver(fit);
      fit(); seen.observe(ol.parentElement);
      return seen.disconnect.bind(seen);
    }, [names]);
    return <p className="order-line" data-region="order">{order && <>
      <span className="order-label">{order.label}</span>
      <ol className="order" ref={list} aria-label="Who acts this round, in turn">{order.names!.map((n, i) => <li key={`${i}:${n}`}
        className={i ? undefined : 'next'}>{Typography.curl(n)}</li>)}</ol></>}</p>;
  }
  // The order cut to its first line: from its end, each name on a later line hidden, the last left marked (then).
  static fit(ol: HTMLElement) {
    const items = [...ol.children] as HTMLElement[];
    for (const li of items) { li.hidden = false; li.classList.remove('then'); }
    for (let n = items.length; n > 1 && items[n - 1]!.offsetTop > items[0]!.offsetTop; n--) {
      items[n - 1]!.hidden = true;
      for (const li of items) { li.classList.remove('then'); }
      items[n - 2]!.classList.add('then');
    }
  }
  // The telling's heading, and on it the way to the whole fight, blow by blow with its dice, and back to now.
  static TellingHead({ log, show }: { log: boolean; show: (on: boolean) => void }) {
    return <div className="telling-head"><span className="telling-title">The fight</span>
      <FightStage.LogMark log={log} show={show} words={log ? 'Back to now' : 'Whole fight'} /></div>;
  }
  // A foregone fight's end, as one act's telling (the blind playtest of 13 November, BP-01: six rounds of a fight the
  // game had called easily won, "clerical work"): who fell, in a sentence; what it gained (the engine's words); what
  // it cost; and the way on. Over the place's painting, where the column stands, its geometry the column's. The blows
  // and their dice are behind a deliberate look, never told with it (BP-03).
  static Told({ app, log, show }: { app: ReaderApp; log: boolean; show: (on: boolean) => void }) {
    const combat = app.state.frame!.combat!;
    const onward = app.menu.sections?.find(x => x.id === 'onward')?.choices[0] ?? app.menu.choices.find(c => c.id === 'onward');
    const down = combat.foes.filter(f => f.hp <= 0 || f.down).map(f => ({ name: f.name.replace(/^The /, 'the ') }));
    // Several of one kind once, in the plural ("The rats are down."), as the telling has them (AlikeLines).
    const fell = Counted.together(down).map(({ item: { name }, count }) => count > 1 ? Counted.plural(name) : name);
    const draw = Act.draw(app);
    // The one frame's page (OR-2540, DR-531): the telling its narrative, the way on and the blows' quiet word its
    // menu, in the column the sheet places.
    return <PageFrame.View kind="fight-told" className="fight-told" attrs={{ 'data-region': 'fight-told' }}
      column="fight-told-col"
      narrative={<>
        {fell.length > 0 && <p className="told-end">{Typography.curl(Words.upper(
          `${Words.listed(fell)} ${down.length > 1 ? 'are' : 'is'} down.`))}</p>}
        {(combat.after ?? []).map(l => <p key={l} className="after">{Typography.curl(l)}</p>)}
        <FightStage.Aftermath app={app} />
        {log && <FightLog.Memo exchanges={combat.exchanges} began={app.state.frame!.opening} />}
      </>}
      menu={<p className="fight-told-foot">
        {onward && <ChoiceRow.Act choice={onward} draw={draw} label={Typography.curl(onward.label)} />}
        <FightStage.LogMark log={log} show={show} words={log ? 'Put it away' : 'The fight, blow by blow'} />
      </p>} />;
  }
  // What the fight cost the company, each by how they stood as it began, and what is still to do (the product-design
  // review's PD-13: an end that told what was won, never what it cost or what remained).
  // fresh: drawn again in Fresh on a phone, so the log's own copy is not drawn there (data-fresh: fight.css).
  static Aftermath({ app, fresh }: { app: ReaderApp; fresh?: boolean }) {
    const frame = app.state.frame!, end = FightTold.end(frame.combat!, frame.screen, app.state.fight?.aim);
    // Each label a word apart from what it labels, as the text is read (a screen reader, the blind harness): set off
    // by a margin alone it read "What it costGytha unhurt" (careful-reader-v3-4, OR-10162).
    return <div className="aftermath" data-region="aftermath" data-fresh={fresh || undefined}>
      {end.map(p => <p key={p.kind}><span className="label">{p.label}</span>{' '}{Typography.curl(p.text)}</p>)}
    </div>;
  }
  // The telling in the field: how the fight began, the reckoning whole (never a box cut short), what the company's lore
  // tells, then the rounds as one log in the Spectrum's grammar (RoundsTold: each round said where it begins, what
  // came since the company last acted bright), what is coming, and how it stands. How a blow fell, its dice, is in the
  // fight so far (its log, blow by blow), as the Spectrum tells none in the field.
  // What Fresh says again on a phone is marked (data-fresh) and not drawn in the log there (fight.css, OR-8004: with
  // one foe the log stood in view beside Fresh, and the newest lines and the end were read twice).
  // across: the reckoning, the moment and the lore, read at the threshold it was engaged from (FightAtThreshold), are
  // not said again.
  static Field({ app, combat = app.state.frame!.combat!, first, across }: { app: ReaderApp; combat?: CombatScreen;
    first: boolean; across?: boolean }) {
    const frame = app.state.frame!, over = !!combat.outcome;
    const parts = FightTold.parts({ screen: frame.screen, combat, opening: frame.opening }, { read: !!across })
      .filter(p => first || p.kind !== 'known');
    const fresh = FightStage.fresh(parts.filter((p): p is RoundLine & FightPart => /^(round|blow|latest)$/.test(p.kind)));
    let round = 0;
    return <>
      {parts.map((p, i) => <FightStage.Part key={i} part={p} combat={combat}
        fresh={/^(round|blow|latest)$/.test(p.kind) && fresh.has(round++)} />)}
      {over && <FightStage.Aftermath app={app} fresh />}
    </>;
  }
  // A part of the telling (FightTold) as the field's log draws it. The reckoning is its first line (OR-8024: it had
  // been the head's, and hidden on a phone); until the company first acts Fresh says it too on a phone, and the log's
  // copy is marked so that it is read there once. Who stands there is the threshold's page's (FightAtThreshold), the
  // laws and who acts next the head's, the turn the rows', what it cost Aftermath's.
  private static Part({ part: { kind, text, danger }, combat, fresh }: { part: FightPart; combat: CombatScreen;
    fresh: boolean }) {
    const said = Typography.curl(text);
    switch (kind) {
      case 'reckoning': return <p className={`began reckoning ${danger!}`} data-region="reckoning"
        data-fresh={FightStage.unacted(combat) || undefined}>{said}</p>;
      case 'began': return <p className="began" data-fresh={FightTold.beginning(combat) || undefined}>{said}</p>;
      case 'moment': case 'known': case 'coming': return <p className={kind}>{said}</p>;
      case 'round': case 'blow': case 'latest': return <p className={`told ${kind}`} data-fresh={fresh || undefined}>{said}</p>;
      case 'halted': return <p className="moment halted" data-region="halted">{said}</p>;
      case 'after': return <p className="after" data-fresh={!!combat.outcome || undefined}>{said}</p>;
      case 'against': case 'weight': case 'law': case 'order': case 'grind': case 'cost': case 'still':
        return null;
    }
  }
  // What just happened, where a phone's eye is (OR-7160; the owner's sheet of 2 December: on a phone the telling stood
  // under the foes in the one scrolling field, so the bars moved and the blows that moved them were never read, the end
  // included): between the foes and whose turn, what is new of the engine's own telling (RoundsTold.fresh: the
  // company's last act and all that answered it), and once the fight is over, how it ended and what it cost, before the
  // way on. Not a control and nothing new said: the same lines as the log's, which stays whole a scroll away. Drawn
  // only on a phone or an upright screen (fight.css: not on a wide screen, where the log stands in its own column at
  // its newest), and there the log's own copies of these lines are not drawn (data-fresh, OR-8004), so each is told
  // once: the log the fight before, this its newest, read (and said to a reader) here.
  // playing: a round being played (FightPlay), read at its newest line, the one being shown.
  static Fresh({ app, combat = app.state.frame!.combat!, playing, reading, across }: { app: ReaderApp;
    combat?: CombatScreen; playing?: boolean; reading?: boolean; across?: boolean }) {
    const ours = new Set(combat.allies.map(a => a.id));
    const lines = RoundsTold.lines(combat.exchanges, ours);
    const latest = reading ? [] : [...FightStage.fresh(lines)].map(i => lines[i]!);
    const reckoning = !across && FightStage.unacted(combat) ? combat.standing : undefined;
    // How the fight began (the foe come on in its own words), until the company first acts: the log is a touch away on
    // a phone, and its onset had been told only there (OR-8772: The Long Man's thing in the floor at 390 by 844).
    const began = FightTold.beginning(combat) ? app.state.frame!.opening.filter(Boolean) : [];
    // Within the turn's fixed region, from the company's own act, what answers it going on under a fade at its foot
    // (OR-10872); before it has acted, and once the fight is over, at its newest, what came before under a fade at its
    // head (fight.css).
    const at = FightStage.useRead(`${combat.exchanges.length}:${combat.outcome ?? ''}`,
      !playing && !combat.outcome && !FightTold.beginning(combat));
    if (!latest.length && !combat.outcome && !reckoning && !began.length) { return null; }
    return <div className="fresh" aria-live="polite" data-region="fresh" ref={at}>
      {/* Its first sentence, as the head had said it: the rest is the log's, at its head (the whole fight). */}
      {reckoning && <p className={`reckoning ${reckoning.danger}`}>{Typography.curl(reckoning.text.split(/(?<=\.) /)[0]!)}</p>}
      {began.map((l, i) => <p key={`b${i}`} className="began">{Typography.curl(l)}</p>)}
      {latest.map((l, i) => <p key={`f${i}`} className={`told ${l.kind}`}>{Typography.curl(l.text)}</p>)}
      {combat.outcome && (combat.after ?? []).map(l => <p key={l} className="after">{Typography.curl(l)}</p>)}
      {combat.outcome && <FightStage.Aftermath app={app} />}
    </div>;
  }
  // Where the fresh lines are read from as each comes: their head (the act answered), or their foot (the newest).
  private static useRead(key: string, head: boolean) {
    const from = useRef<HTMLDivElement>(null), to = useRef<HTMLDivElement>(null);
    Scrolled.useCue(from, `${key}:${head}`);
    Scrolled.useEnd(to, `${key}:${head}`);
    useLayoutEffect(() => { from.current?.scrollTo({ top: 0 }); }, [from, key, head]);
    return head ? from : to;
  }
  // Before the company has first acted, the fight standing: the reckoning is Fresh's on a phone (OR-8024, never hidden
  // there), and the log's copy is not drawn beside it.
  static unacted(combat: { exchanges: readonly { actor?: string }[]; allies: readonly { id: string }[]; outcome: string | null;
    standing?: unknown }): boolean {
    return !!combat.standing && FightTold.beginning(combat);
  }
  // Which of the telling's lines Fresh says again on a phone: what came since the company last acted, its act first,
  // and a round's head between them (RoundsTold.fresh).
  static fresh(lines: readonly RoundLine[]): Set<number> { return RoundsTold.fresh(lines); }
  // A heavy blow the company took in the last exchange, as the engine says it (struck, heavy): its key, to shake once.
  static shaken(combat: { exchanges: { n: number; struck?: { id: string; heavy?: boolean }[] }[];
    allies: { id: string }[]; turn: number }): string | undefined {
    const last = combat.exchanges.at(-1), ours = new Set(combat.allies.map(a => a.id));
    return last?.struck?.some(x => x.heavy && ours.has(x.id)) ? `shake:${combat.turn}:${last.n}` : undefined;
  }
  // The fight's head as the engine names it (CombatScreen.head): a sword and the round in words, "Round one" (the
  // owner's play, 4 December: "A Fight" beside an inscrutable red square). Neutral ink: the Atlas's colours are its
  // rows' indicators alone.
  static Head({ combat }: { combat: CombatScreen }) {
    const head = combat.head;
    if (!head) { return null; }
    return <span className="fight-head" data-region="round">
      <Glyphs.View id={head.emblem} className="head-glyph" />{head.title}</span>;
  }
  // The fight's own book, its log, opened and put away from its head or its end: an instrument like the book's (OR-94's
  // allowed set), which reads what happened and does nothing in the world.
  static LogMark({ log, show, words }: { log: boolean; show: (on: boolean) => void; words: string }) {
    return <Pressable.View form="word" className="fight-log-toggle" data-action="fight-log" aria-pressed={log}
      onClick={() => show(!log)}>{words}</Pressable.View>;
  }
}
