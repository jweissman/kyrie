import type { CombatantRow, CombatScreen } from '../../../src/presentation/screen-types';
import { Typography } from '../../../src/presentation/typography';
import { FightTold } from '../../../src/frame/fight-told';

export class FightMoment {
  private static Portrait({ fighter }: { fighter: CombatantRow }) {
    return fighter.face ? <img className="moment-portrait" src={fighter.face.medium} alt=""
      style={fighter.face.at ? { objectPosition: `${fighter.face.at[0] * 100}% ${fighter.face.at[1] * 100}%` } : undefined} />
      : <span className="moment-monogram" aria-hidden="true">{fighter.name.slice(0, 1)}</span>;
  }
  static View({ combat }: { combat: CombatScreen }) {
    const h = FightTold.held(combat);
    if (!h) { return null; }
    return <section className="fight-moment" aria-label="The next exchange">
      <div className="moment-ready">
        <FightMoment.Portrait fighter={h.fighter} />
        <div className="moment-copy"><span className="moment-kicker">{h.clock}</span>
          <h1>{Typography.curl(h.who)}</h1>
          <p>{h.role && <span className="moment-role">{h.role} · </span>}
            {Typography.curl(h.does)}{h.mark && <> → {Typography.curl(h.mark)}</>}</p>
        </div>
      </div>
      {h.threat ? <div className="moment-threat"><span className="moment-kicker">Next threat</span>
        <b>{Typography.curl(h.threat.who)}</b>
        <p>{Typography.curl(h.threat.does)}{h.threat.harm && <> · {h.threat.harm}</>}</p></div>
      : h.order && <div className="moment-threat"><span className="moment-kicker">Company order</span>
        <b>{h.order}</b></div>}
    </section>;
  }
}
