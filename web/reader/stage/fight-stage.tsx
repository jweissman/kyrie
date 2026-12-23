import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Choice } from '../../../src/presentation/choice-list';
import type { CombatantRow, CombatScreen } from '../../../src/presentation/screen-types';
import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';
import { Followed } from '../followed';
import { FightLog } from '../fight-log';
import { Scrolled } from './scrolled';
import { PageFrame } from '../page-frame';
import { FightMoves, type Aiming } from './fight-moves';
import { Act } from './act';
import { ChoiceRow } from './choice-row';
import { RoundsTold, type RoundLine } from '../../../src/ui/rounds-told';
import { Glyphs } from '../creation/glyphs';

// A fight. The company on one side and what it fights on the other, each with how hurt they are, what they are under
// and (for a foe) what it means to do; between them what has just happened, large, the latest last, the blows just
// before it quieter above; whose turn it is and who follows; and beneath, what the one whose turn it is can do, as
// cards. The whole fight so far is shown in place of what just happened, at a touch, and put away again (it had been
// a web page's fold: play 7). A word said in the middle of it never hides what happened. Once it has ended, the page
// stays: the last blows, how it ended and what it was worth, and how each side stands, until the player goes on.
export class FightStage {
  // Decided: every foe standing is at half its strength or less, and every one of the company above half.
  static decided(c: { foes: { hp: number; maxHp: number }[]; allies: { hp: number; maxHp: number }[] }): boolean {
    const standing = c.foes.filter(f => f.hp > 0);
    return standing.length > 0 && standing.every(f => f.hp <= f.maxHp / 2) && c.allies.every(f => f.hp > f.maxHp / 2);
  }
  // The acts and the sides each say when more of them lies below (see Scrolled).
  static View({ app }: { app: ReaderApp }) {
    const [log, show] = useState(false), moves = useRef(null), sides = useRef(null),
      told = useRef(null), field = useRef(null);
    const [aiming, aim] = useState<Aiming | undefined>(), [panel, open] = useState<string | undefined>();
    const s = app.state, frame = s.frame!, combat = frame.combat!, mark = s.fight;
    // Aiming and an open kind are let go whenever the fight moves on, and with Escape.
    useEffect(() => { aim(undefined); open(undefined); }, [combat.round, combat.actorName, combat.exchanges.length]);
    // A level at a time, as Not now and Back are (OR-1561): out of aiming to the kind it was aimed from, then the hand.
    // Taken before the page's own keys (capture) and kept from them while there is something to put away: Escape had
    // put the aiming away and opened the game's own page over the fight as well (OR-4480's app.back, 2 December).
    useEffect(() => {
      const key = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' || !(aiming || panel)) { return; }
        e.stopImmediatePropagation();
        if (aiming) { aim(undefined); } else { open(undefined); }
      };
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    }, [aiming, panel]);
    const seen = mark?.seen ?? 0, recent = combat.exchanges.filter(e => e.n >= seen);
    // The blows before, quieter, above the last: the middle of the page had been white under one line (Mission 17).
    const earlier = combat.exchanges.filter(e => e.n < seen).slice(-FightStage.kept);
    const first = mark?.first ?? true, after = combat.after ?? [];
    // Ended, the fight says how, once, above (the owner, 11 November late: "The fight is won" over "The fight is
    // over").
    const turn = combat.outcome ? '' : combat.ours ? `${combat.actorName}’s turn` : `${combat.actorName} acts`;
    Scrolled.useCue(moves, combat); Scrolled.useCue(sides, combat); Scrolled.useCue(told, combat); Scrolled.useCue(field, combat);
    // The log at its newest: where the telling scrolls on its own (the field on a wide screen), each blow told and the
    // fight's end bring its foot into view (the owner's fight of 2 December, looked at to its end: the log had stayed
    // at round 1, the last blows and what the fight cost under its fold). Before the first blow it stands at its head,
    // where how the fight began and the reckoning are.
    useLayoutEffect(() => {
      const el = told.current as HTMLElement | null;
      if (el && !log && combat.exchanges.length && el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY !== 'visible') {
        // Ended, as a turn is: from the newest blows' head, how it ended and what it cost under them in the taller log
        // an end has (fight.css, .ended). At its foot, the blow that ended it had been scrolled away over the end's own
        // lines, and the fight told only that someone fell (the owner's playtest, 13 December, OR-8422).
        // At its foot, but never past the newest line's head: what is coming, said under it, may run under the fold
        // (OR-7360: in the field's narrower column the coming lines had pushed the newest blow above the log's top).
        // The first drawn: on an upright screen the newest are Fresh's, not the log's (data-fresh).
        const latest = [...el.querySelectorAll<HTMLElement>('.told.latest')].find(e => e.getClientRects().length);
        const top = el.getBoundingClientRect().top - el.scrollTop;
        const head = latest ? latest.getBoundingClientRect().top - top - 8 : Infinity;
        // Before the company has first acted, the telling from as near its head as keeps the newest line whole in view:
        // the reckoning, its first line since OR-8024, had been cut at the top of the shorter log over the rows.
        const foot = latest && FightStage.unacted(combat) ? latest.getBoundingClientRect().bottom - top + 8 - el.clientHeight : head;
        el.scrollTop = Math.min(el.scrollHeight, head, Math.max(0, foot));
      }
    }, [combat.exchanges.length, combat.outcome, log]);
    // The field held in view over the hand to the company's foot (the company the field's last: under the foes in the
    // field, OR-8024), so that on a phone the hand never stands under a foe cut at the field's fold (the owner, 2
    // December).
    Scrolled.useHeld(sides, '.ours', combat);
    // A fight the page never had to ask about (one foregone, fought through by the company's own tactics: BP-01) is
    // told by its end, in a sentence or two, not shown as a fight page.
    if (combat.outcome && (mark?.first ?? true)) { return <FightStage.Told app={app} log={log} show={show} />; }
    // The engine's field (CombatScreen.layout, the Spectrum's composition): the company in the head, the foes as rows,
    // the telling one log, no queue; a heavy blow taken shakes the field once (keyed by the blow, as the Spectrum's).
    const asField = combat.layout === 'field', shake = asField ? FightStage.shaken(combat) : undefined;
    // The page in its regions (OR-8024, the owner, 8 December: the head had been "chaos", the round, the place, the
    // company's numbers, the reckoning and "The fight so far" in one line, the last related to nothing beside it): the
    // head one line, the round and the place, and under it who acts this round; the foes, and the company under them,
    // each with a face and a bar; the telling under its own heading, which holds the way to the whole fight; whose
    // turn; the rows.
    return (
      <PageFrame.View kind="fight" className={`fight${aiming ? ' aiming' : ''}${combat.stage ? ` ${combat.stage}` : ''}${asField ? ' layout-field' : ''}${log ? ' reading' : ''}${combat.outcome ? ' ended' : ''}`}
        header={<div className="status">
          <p className="head-line"><FightStage.Head combat={combat} /><span className="sep" aria-hidden="true"> · </span>
            <span data-id="place">{Typography.curl(frame.screen.place.name)}</span></p>
          <FightStage.Order order={combat.outcome ? [] : combat.order} /></div>}
        narrative={<>{(combat.laws ?? []).map(l => <p key={l.name} className="law"><b>{l.name}.</b> {l.text}</p>)}
        <div className="sides" ref={sides}>
          {/* The field of cards: the foes, and under them the company (in the field each by face, numbers and bar; else
              as cards over the foes, as they were). */}
          <div className={`field${shake ? ' shaken' : ''}`} ref={field} key={shake ?? 'field'}>
            {!asField && <ul className="side ours" aria-label="The company">{combat.allies.map(f => <FightStage.Card key={`${f.id}:${f.hp}`} fighter={f}
              took={mark ? (mark.hp[f.id] ?? f.hp) - f.hp : 0} app={app} target={aiming?.targets.get(f.id)} />)}</ul>}
            <ul className="side foes" aria-label="Against you">{combat.foes.map(f => <FightStage.Card key={`${f.id}:${f.hp}`} fighter={f}
              took={mark ? (mark.hp[f.id] ?? f.hp) - f.hp : 0} foe dark={!!frame.screen.dark} app={app}
              target={aiming?.targets.get(f.id)} />)}</ul>
            {asField && <FightStage.Company allies={combat.allies} />}
          </div>
        </div>
        {/* The telling under its own heading, which turns it to the whole fight and back: the toggle on what it toggles
            (it had stood at the head's far end, over nothing it opened). On a wide screen it stands over the rows, cause
            over answer; on a phone its heading stands over the newest lines (Fresh), the log before it a scroll away. */}
        <div className="telling" data-region="telling">
          <FightStage.TellingHead log={log} show={show} />
          <div className="beat" aria-live="polite" ref={told}>{log ? <FightLog.Memo exchanges={combat.exchanges} />
            : asField ? <FightStage.Field app={app} first={first} /> : <>
            {first && frame.opening.filter(Boolean).map((l, i) => <p key={`o${i}`} className="began">{Typography.curl(l)}</p>)}
            {/* At the start, how the fight stands, in the beat where the eye is: its middle had stood empty, the
                reckoning in small italics at the corner (Mission 21's critique, finding 5). */}
            {first && !recent.length && !frame.opening.some(Boolean) && combat.standing && <p
              className={`began reckoning ${combat.standing.danger}`} data-region="reckoning">{Typography.curl(combat.standing.text)}</p>}
            {combat.moment && <p className="moment">{Typography.curl([combat.reckoned ?? '', combat.moment === 'seen'
              ? 'It has not reached you yet.' : 'It is on you, but not yet round you.'].filter(Boolean).join(' '))}</p>}
            {/* What the company's skills tell of the kinds it faces, at the fight's start (OR-1432). */}
            {first && combat.known?.map((l, i) => <p key={`k${i}`} className="known">{Typography.curl(l)}</p>)}
            {earlier.map(e => <div key={e.n} className="what earlier"><FightLog.Line exchange={e} /></div>)}
            {/* What just happened in prose; how it fell (the rolls) is the fight's log's, blow by blow, never a fold of
                the page's own (OR-2081). */}
            {recent.map(e => <div key={e.n} className="what"><FightLog.Line exchange={e} /></div>)}
            {/* What is coming, said where the eye is, before the player answers it (see FoeIntents). */}
            {combat.ours && !combat.outcome && (combat.coming ?? []).map(l => <p key={l} className="coming">
              {Typography.curl(l)}</p>)}
            {/* Pressed on, and handed back: why, under what brought it to it (see PressOn); the fight's turn is said
                over the rows instead (below). */}
            {combat.halted && combat.halted !== combat.grind && !combat.outcome && <p className="moment halted" data-region="halted">
              {Typography.curl(combat.halted)}</p>}
            {after.map(l => <p key={l} className="after">{Typography.curl(l)}</p>)}
            {combat.outcome && <FightStage.Aftermath app={app} />}
            {!recent.length && !first && !after.length && <p className="quiet">Nothing has changed.</p>}
          </>}</div>
        </div>
        {/* Fresh's newest lines not while the whole fight is read: they are the log's own, and said twice beside it
            they had read as a blow told again in a round that had none (impatient-presser-v3-1, P17, OR-10180). */}
        <div className="turn">{asField && <FightStage.Fresh app={app} reading={log} />}<p className="now">{turn}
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
  static Order({ order }: { order: readonly string[] }) {
    const list = useRef<HTMLOListElement>(null), names = order.join('\n');
    useLayoutEffect(() => {
      const ol = list.current;
      if (!ol?.parentElement) { return undefined; }
      const fit = FightStage.fit.bind(FightStage, ol), seen = new ResizeObserver(fit);
      fit(); seen.observe(ol.parentElement);
      return seen.disconnect.bind(seen);
    }, [names]);
    return <p className="order-line" data-region="order">{order.length > 1 && <>
      <span className="order-label">This round</span>
      <ol className="order" ref={list} aria-label="Who acts this round, in turn">{order.map((n, i) => <li key={`${i}:${n}`}
        className={i ? undefined : 'next'}>{Typography.curl(Words.upper(n))}</li>)}</ol></>}</p>;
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
    const fell = combat.foes.filter(f => f.hp <= 0 || f.down).map(f => f.name.replace(/^The /, 'the '));
    const draw = Act.draw(app);
    return (
      <div className="fight-told" id="page" data-region="fight-told">
        <div className="fight-told-col">
          {fell.length > 0 && <p className="told-end">{Typography.curl(Words.upper(
            `${Words.listed(fell)} ${fell.length > 1 ? 'are' : 'is'} down.`))}</p>}
          {(combat.after ?? []).map(l => <p key={l} className="after">{Typography.curl(l)}</p>)}
          <FightStage.Aftermath app={app} />
          {log && <FightLog.Memo exchanges={combat.exchanges} />}
          <p className="fight-told-foot">
            {onward && <ChoiceRow.Act choice={onward} draw={draw} label={Typography.curl(onward.label)} />}
            <FightStage.LogMark log={log} show={show} words={log ? 'Put it away' : 'The fight, blow by blow'} />
          </p>
        </div>
      </div>
    );
  }
  // What the fight cost the company, each by how they stood as it began, and what is still to do (the product-design
  // review's PD-13: an end that told what was won, never what it cost or what remained).
  // fresh: drawn again in Fresh on a phone, so the log's own copy is not drawn there (data-fresh: fight.css).
  static Aftermath({ app, fresh }: { app: ReaderApp; fresh?: boolean }) {
    const frame = app.state.frame!, combat = frame.combat!;
    // The engine's words, from the fight's own record (FightChange): hurt and healed in it said so (a warrior brought
    // to 6 of 16 by the goblin chief, his second wind taken, had been "unhurt": Mission 20's first cold round), never
    // from the page's memory of how each stood as it first drew the fight (OR-10181: "Tam 5 of 16, 1 lost" of a fight
    // he had come into at 6, been mended to 16 in, and left at 5).
    const cost = combat.cost ?? [];
    // Still to do only as it stood when the fight began: an aim come of what followed the fight (the half of the
    // toll-silver counted out, untold until Go on) is told with its cause on the page after, never here before it
    // ("You have the 50 coin you owe Myriil" over a purse of 21: careful-reader-v3-3, P75, OR-10122).
    const now = Followed.of(frame.screen), aim = now === app.state.fight?.aim ? now : undefined;
    // Each label a word apart from what it labels, as the text is read (a screen reader, the blind harness): set off
    // by a margin alone it read "What it costGytha unhurt" (careful-reader-v3-4, OR-10162).
    return <div className="aftermath" data-region="aftermath" data-fresh={fresh || undefined}>
      <p><span className="label">What it cost</span>{' '}{Typography.curl(cost.join(' · '))}</p>
      {aim && <p><span className="label">Still to do</span>{' '}{Typography.curl(aim)}</p>}
    </div>;
  }
  // The company, a block of its own under the foes (OR-8024: it had been a line of numbers in the head): each by a
  // small face, name and numbers over a bar, the one acting marked by a tick at its side (it had been underlined), one
  // down said so.
  static Company({ allies }: { allies: CombatantRow[] }) {
    return <ul className="side ours company" aria-label="The company" data-region="company">{allies.map(a => {
      const down = a.down || a.hp <= 0 || !!a.yielded;
      return <li key={a.id} className={`member${a.acting ? ' acting' : ''}${down ? ' down' : ''}`} data-fighter={a.id}
        aria-current={a.acting || undefined}>
        <FightStage.Face fighter={a} />
        <span className="who"><b>{Typography.curl(Words.short(a.name))}</b>
          <span className="of">{a.yielded ? 'yields' : down ? 'down' : `${a.hp}/${a.maxHp}`}</span></span>
        <span className="hp" aria-hidden="true"><i style={{ width: `${down || !a.maxHp ? 0 : (a.hp / a.maxHp) * 100}%` }} /></span>
      </li>;
    })}</ul>;
  }
  // The telling in the field: how the fight began, the reckoning whole (never a box cut short), what the company's lore
  // tells, then the rounds as one log in the Spectrum's grammar (RoundsTold: each round said where it begins, what
  // came since the company last acted bright), what is coming, and how it stands. How a blow fell, its dice, is in the
  // fight so far (its log, blow by blow), as the Spectrum tells none in the field.
  // What Fresh says again on a phone is marked (data-fresh) and not drawn in the log there (fight.css, OR-8004: with
  // one foe the log stood in view beside Fresh, and the newest lines and the end were read twice).
  static Field({ app, first }: { app: ReaderApp; first: boolean }) {
    const frame = app.state.frame!, combat = frame.combat!, ours = new Set(combat.allies.map(a => a.id));
    const lines = RoundsTold.lines(combat.exchanges, ours), fresh = FightStage.fresh(lines), over = !!combat.outcome;
    // The reckoning the telling's first line (OR-8024: it had been the head's, and hidden on a phone); until the
    // company first acts Fresh says it too on a phone, and the log's copy is marked so that it is read there once.
    return <>
      {combat.standing && <p className={`began reckoning ${combat.standing.danger}`} data-region="reckoning"
        data-fresh={FightStage.unacted(combat) || undefined}>{Typography.curl(combat.standing.text)}</p>}
      {frame.opening.filter(Boolean).map((l, i) => <p key={`o${i}`} className="began"
        data-fresh={FightStage.beginning(combat) || undefined}>{Typography.curl(l)}</p>)}
      {combat.moment && <p className="moment">{Typography.curl([combat.reckoned ?? '', combat.moment === 'seen'
        ? 'It has not reached you yet.' : 'It is on you, but not yet round you.'].filter(Boolean).join(' '))}</p>}
      {first && combat.known?.map((l, i) => <p key={`k${i}`} className="known">{Typography.curl(l)}</p>)}
      {lines.map((l, i) => <p key={`r${i}`} className={`told ${l.kind}`} data-fresh={fresh.has(i) || undefined}>
        {Typography.curl(l.text)}</p>)}
      {combat.ours && !combat.outcome && (combat.coming ?? []).map(l => <p key={l} className="coming">{Typography.curl(l)}</p>)}
      {combat.halted && combat.halted !== combat.grind && !combat.outcome && <p className="moment halted"
        data-region="halted">{Typography.curl(combat.halted)}</p>}
      {(combat.after ?? []).map(l => <p key={l} className="after" data-fresh={over || undefined}>{Typography.curl(l)}</p>)}
      {over && <FightStage.Aftermath app={app} fresh />}
    </>;
  }
  // What just happened, where a phone's eye is (OR-7160; the owner's sheet of 2 December: on a phone the telling stood
  // under the foes in the one scrolling field, so the bars moved and the blows that moved them were never read, the end
  // included): between the foes and whose turn, what is new of the engine's own telling (RoundsTold.fresh: the
  // company's last act and all that answered it), and once the fight is over, how it ended and what it cost, before the
  // way on. Not a control and nothing new said: the same lines as the log's, which stays whole a scroll away. Drawn
  // only on a phone or an upright screen (fight.css: not on a wide screen, where the log stands in its own column at
  // its newest), and there the log's own copies of these lines are not drawn (data-fresh, OR-8004), so each is told
  // once: the log the fight before, this its newest, read (and said to a reader) here.
  static Fresh({ app, reading }: { app: ReaderApp; reading?: boolean }) {
    const combat = app.state.frame!.combat!, ours = new Set(combat.allies.map(a => a.id));
    const lines = RoundsTold.lines(combat.exchanges, ours);
    const latest = reading ? [] : [...FightStage.fresh(lines)].map(i => lines[i]!);
    const reckoning = FightStage.unacted(combat) ? combat.standing : undefined;
    // How the fight began (the foe come on in its own words), until the company first acts: the log is a touch away on
    // a phone, and its onset had been told only there (OR-8772: The Long Man's thing in the floor at 390 by 844).
    const began = FightStage.beginning(combat) ? app.state.frame!.opening.filter(Boolean) : [];
    // Within the turn's fixed region, from the company's own act, what answers it going on under a fade at its foot
    // (OR-10872); before it has acted, and once the fight is over, at its newest, what came before under a fade at its
    // head (fight.css).
    const at = FightStage.useRead(`${combat.exchanges.length}:${combat.outcome ?? ''}`,
      !combat.outcome && !FightStage.beginning(combat));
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
  // Before the company has first acted, the fight not over: its onset is Fresh's on a phone, as the reckoning is.
  static beginning(combat: { exchanges: readonly { actor?: string }[]; allies: readonly { id: string }[];
    outcome: string | null }): boolean {
    const ours = new Set(combat.allies.map(a => a.id));
    return !combat.outcome && !combat.exchanges.some(e => e.actor && ours.has(e.actor));
  }
  static unacted(combat: { exchanges: readonly { actor?: string }[]; allies: readonly { id: string }[]; outcome: string | null;
    standing?: unknown }): boolean {
    return !!combat.standing && FightStage.beginning(combat);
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
  // How many blows before the last are kept on the page, quieter.
  static readonly kept = 4;
  // What a foe means to do this round, at whom first: "→ Ama · strike with the javelin".
  static Intent({ intent }: { intent: string }) {
    const [what, at] = intent.split(' → ');
    return <p className="intent">{at && <span className="at">→ {Typography.curl(at)}</span>}
      <span className="what">{at ? ' · ' : ''}{Typography.curl(what!.toLowerCase())}</span></p>;
  }
  // A foe by how it looks, never its hit points (the owner, 7 November: what one can see, not what one counts): its
  // hurt in words and a bar of four bands; in the dark only whether it stands.
  // Aimed at, the card is the choice: lit, with how likely it is, chosen by clicking it (see FightMoves).
  // The fight's head as the engine names it (CombatScreen.head): a sword and the round in words, "Round one" (the
  // owner's play, 4 December: "A Fight" beside an inscrutable red square). Neutral ink: the Atlas's colours are its
  // rows' indicators alone.
  static Head({ combat }: { combat: CombatScreen }) {
    const head = combat.head;
    if (!head) { return null; }
    return <span className="fight-head" data-region="round">
      <Glyphs.View id={head.emblem} className="head-glyph" />{head.title}</span>;
  }
  static Card({ fighter: f, took, foe, dark, app, target }: { fighter: CombatantRow; took: number; foe?: boolean;
    dark?: boolean; app?: ReaderApp; target?: Choice }) {
    // Beaten in a bout, it yields: said so, and drawn as one beaten, never as merely hurt (OR-8422).
    const hurt = f.yielded ? 'yields' : foe && dark ? (f.hp > 0 ? 'standing' : 'down') : Words.hurt(f.hp, f.maxHp);
    const band = foe ? FightStage.band(f, dark) : f.maxHp ? (f.hp / f.maxHp) * 100 : 0;
    // A face panel for one of the company, and for a foe that has a painting (a den's wolves, the rats).
    const marks = [!foe || f.face ? ' faced' : '', f.down || f.yielded ? ' down' : '', f.acting ? ' acting' : '', took > 0 ? ' struck' : '',
      target ? ' target' : ''];
    return (
      <li className={`fighter${marks.join('')}`} data-fighter={f.id}>
        {(!foe || f.face) && <FightStage.Face fighter={f} />}
        {/* How hurt, on the name's own line at its right (OR-1133: read at a glance, before the card is read). */}
        {/* Called by its kind ("The beetle"); told apart ("Beetle 2") only while whom to strike is asked (the owner, 4
            December), as the hand's targets are. */}
        <p className="n"><b>{Typography.curl(Words.upper(target && f.told ? f.told : f.name))}</b>
          {took > 0 && !foe && <span className="took" key={`${f.hp}`}>−{took}</span>}
          <span className={`hurt ${hurt.replace(' ', '-')}`} data-region="hurt">{hurt}</span>
          {/* Said as what it is, a blow's chance of landing (OR-1133's cold reading: "3 in 5" alone had to be guessed),
              a word of the name's line: never pinned over the plate or the card's words (OR-7360). */}
          {target && FightStage.chance(target) && <span className="chance">Hits {FightStage.chance(target)}</span>}</p>
        <span className="hp" aria-hidden="true"><i style={{ width: `${band}%` }} /></span>
        {!foe && <p className="of">{f.hp} of {f.maxHp}</p>}
        <p className="tags"><span className="parts">{FightStage.parts(f).map(([key, part]) =>
          <span key={key} className="part" data-part={key}>
            <span className="sep" aria-hidden="true"> · </span>{part}</span>)}</span></p>
        {/* A foe's intent keeps its line when it has none (after it has acted, or fallen): the card had shrunk under the
            hand as it struck (CN-06: no reflow). */}
        {foe && (!f.down && f.intent ? <FightStage.Intent intent={f.intent} />
          : <p className="intent-held" aria-hidden="true">{'\u00a0'}</p>)}
        {/* What a foe shrugs off or fears is said against each blow aimed at it, in the row that chooses it (resists,
            vulnerable), and by the company's lore at the fight's start: not on its card, whose size is the company's
            (OR-4282; a list of resistances had made a card a line or two taller than the rest). */}
        {/* The reticle over the card: the act's own target, drawn as every choice is (OR-94). */}
        {target && app && <Act.View choice={target} draw={Act.draw(app)} quiet variant="glyph" className="pick"
          said={Typography.curl(target.label)}><></></Act.View>}
      </li>
    );
  }
  // The fight's own book, its log, opened and put away from its head or its end: an instrument like the book's (OR-94's
  // allowed set), which reads what happened and does nothing in the world.
  static LogMark({ log, show, words }: { log: boolean; show: (on: boolean) => void; words: string }) {
    return <button type="button" className="quiet-word fight-log-toggle" data-action="fight-log" aria-pressed={log}
      onClick={() => show(!log)}>{words}</button>;
  }
  // A target's chance of being struck, as its note leads with it ("3 in 5", "almost always"), else none.
  static chance(target: Choice): string | undefined {
    const first = target.note?.split(' · ')[0] ?? '';
    return /\bin \d+$|^almost /.test(first) ? Typography.curl(first) : undefined;
  }
  // How full a foe's bar is drawn: by its hurt, not its count.
  static band(f: CombatantRow, dark?: boolean): number {
    if (f.hp <= 0) { return 0; }
    if (dark) { return 100; }
    return ({ unhurt: 100, hurt: 75, 'badly hurt': 45, 'near death': 15 } as Record<string, number>)[Words.hurt(f.hp, f.maxHp)] ?? 100;
  }
  // What they are and are under, each part whole (see fight.css): "elf ranger", "prone, frightened".
  static parts(f: CombatantRow): [string, ReactNode][] {
    const [statuses, boons] = [f.statuses, f.boons ?? []].map(all => (f.down ? '' : [...new Set(all)].join(', ')));
    // How hurt is said on the name's line (see Card), never twice.
    return ([['line', f.line], ['statuses', statuses], ['boons', boons]] as [string, ReactNode][]).filter(([, p]) => p);
  }
  // One of the company by their portrait (see CompanyPortraits), the card's left panel, the whole height of it, the
  // name, the bar and what they are under to its right (the owner, 2026-10-30: not a little square), held about where
  // its face sits across it and by its top, so that a panel wider than tall cuts the shoulders and never the crown (a
  // foe's painting, with no such square, as the stylesheet says). One no portrait fits, or whose portrait does not
  // come, by the first letter of their name in the same panel.
  static Face({ fighter: f }: { fighter: CombatantRow }) {
    const [failed, fail] = useState(false), painted = f.face && !failed, at = f.face?.at;
    // A beast's or a monster's plate is the whole creature on its parchment, shown whole, never cut to the panel (the
    // owner, 8 November: the dog's and the rat's had been cropped); a person's portrait fills it, held by the face.
    const whole = painted && /(^|\/)(animals|monsters)\//.test(f.face!.medium);
    return <span className={`face${painted ? whole ? ' whole' : '' : ' plate'}`} aria-hidden="true">
      {painted ? <img src={f.face!.medium} alt="" decoding="async" onError={() => fail(true)}
        style={at && !whole ? { objectPosition: `${Math.round(at[0] * 100)}% 0%` } : undefined} />
        : f.name.replace(/^(the|an?) /i, '').charAt(0).toUpperCase()}</span>;
  }
}
