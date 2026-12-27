import { memo, useLayoutEffect, useRef } from 'react';
import type { CombatScreen } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';

// The fight so far, round by round, newest last: shown in place of what just happened when asked for. It scrolls on
// its own, so reading back never moves the foes or the choices. Each blow with how it fell, its dice, as the engine
// keeps them (the exchange's detail): the fight's log is where they are looked at, never a fold beside the telling
// (OR-2081). began: how it began, in the engine's words, at its head: opened before the first blow it had said that
// nothing had happened, the foe's coming on told beside it.
export class FightLog {
  static View({ exchanges, began = [] }: { exchanges: CombatScreen['exchanges']; began?: readonly string[] }) {
    const list = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [exchanges.length]);
    const rounds = [...new Set(exchanges.map(e => e.round))], first = began.filter(Boolean);
    return (
      <div className="fight-log" ref={list} aria-label="The fight so far">
        {first.map((l, i) => <p key={`b${i}`} className="began">{Typography.curl(l)}</p>)}
        {rounds.map(r => (
          <section key={r} className="round">
            <h2>Round {r}</h2>
            {exchanges.filter(e => e.round === r).map(e => <FightLog.Line key={e.n} exchange={e} dice />)}
          </section>
        ))}
        {!exchanges.length && !first.length && <p className="none">Nothing has happened yet.</p>}
      </div>
    );
  }
  static readonly Memo = memo(FightLog.View);
  // One exchange as one line of its actor's (the combat experiment's legibility, OR-1352): what they did, then what
  // came of it, a breath apart; what anyone said of it a quiet line of its own, never run into the blow. An exchange
  // the engine told as one sentence is that sentence.
  // dice: how it fell under it, in the fight's log.
  static Line({ exchange: e, dice }: { exchange: CombatScreen['exchanges'][number]; dice?: boolean }) {
    const fell = dice && e.detail ? <p className="dice">{Typography.curl(e.detail)}</p> : null;
    if (!e.cause && !e.effect) { return <><p>{Typography.curl(e.text)}</p>{fell}</>; }
    return <>
      <p className="exchange">{e.cause && <span className="cause">{Typography.curl(e.cause)}</span>}
        {e.cause && e.effect ? ' ' : ''}{e.effect && <span className="effect">{Typography.curl(e.effect)}</span>}</p>
      {e.bark && <p className="bark">{Typography.curl(e.bark)}</p>}
      {fell}
    </>;
  }
}
