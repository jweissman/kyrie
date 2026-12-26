import type { CombatantRow, CombatScreen } from '../../../src/presentation/screen-types';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';

export class FightMoment {
  private static Portrait({ fighter }: { fighter: CombatantRow }) {
    return fighter.face ? <img className="moment-portrait" src={fighter.face.medium} alt=""
      style={fighter.face.at ? { objectPosition: `${fighter.face.at[0] * 100}% ${fighter.face.at[1] * 100}%` } : undefined} />
      : <span className="moment-monogram" aria-hidden="true">{fighter.name.slice(0, 1)}</span>;
  }
  static View({ combat }: { combat: CombatScreen }) {
    const clock = combat.time, actor = combat.allies.find(f => f.id === combat.actor) ?? combat.foes.find(f => f.acting);
    if (!clock || !actor) { return null; }
    const threat = combat.foes.find(f => f.id === clock.threat), order = combat.company?.order;
    return <section className="fight-moment" aria-label="The next exchange">
      <div className="moment-ready">
        <FightMoment.Portrait fighter={actor} />
        <div className="moment-copy"><span className="moment-kicker">{clock.running ? 'In motion' : 'Time held'}
          {' · '}Beat {clock.beat}</span>
          <h1>{Typography.curl(Words.upper(actor.told ?? actor.name))}</h1>
          <p><span className="moment-role">{actor.readiness?.role} · </span>
            {Typography.curl(clock.move)}{clock.mark && <> → {Typography.curl(clock.mark)}</>}</p>
        </div>
      </div>
      {threat ? <div className="moment-threat"><span className="moment-kicker">Next threat</span>
        <b>{Typography.curl(Words.upper(threat.told ?? threat.name))}</b>
        <p>{Typography.curl(threat.intent ?? '')}{threat.harm && <> · {threat.harm}</>}</p></div>
      : order && <div className="moment-threat"><span className="moment-kicker">Company order</span>
        <b>{order === 'hold' ? 'Hold' : 'Strike'}</b></div>}
    </section>;
  }
}
