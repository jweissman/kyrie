import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import { RoundsTold } from '../../../src/ui/rounds-told';
import { PageFrame } from '../page-frame';
import { FightCard } from './fight-card';
import { FightMoves } from './fight-moves';
import { FightStage } from './fight-stage';
import { FightWorn } from './fight-worn';

// A fight's threshold (OR-10899, DR-378): the place's own composition, the place's name at the left, what is told over
// the rows at the right. Told: who stands against the company in a sentence, how it came to this (and any blow struck
// before one of them could act), how it is reckoned and what their skills tell. Under the place's name, the company as
// the fight shows them. The rows are the engine's two. Engaged, the page goes to the left and the fight comes in from
// the right (fight.css, .across).
export class FightAtThreshold {
  // The keys at a threshold: its own rows and no other of the fight's, which are not drawn yet. A digit presses the row
  // it counts to, the arrows go along them, Enter or Space shows where the keys are and then presses it, and T (the
  // fight gone on with) engages, striking nothing unseen. Undefined for any other key, or away from a threshold.
  static key(key: string): boolean | undefined {
    const rows = [...document.querySelectorAll<HTMLElement>('.fight.threshold .hand-menu > button')];
    if (!rows.length) { return undefined; }
    const at = rows.indexOf(document.activeElement as HTMLElement), n = rows.length;
    if (/^[1-9]$/.test(key)) { rows[Number(key) - 1]?.click(); return Number(key) <= n; }
    if (key === 'ArrowDown') { rows[(at + 1) % n]!.focus(); return true; }
    if (key === 'ArrowUp') { rows[at > 0 ? at - 1 : n - 1]!.focus(); return true; }
    if (key === 'Enter' || key === ' ') { if (at < 0) { rows[0]!.focus(); } else { rows[at]!.click(); } return true; }
    if (key.toLowerCase() === 't') { rows[0]!.click(); return true; }
    return undefined;
  }
  static View({ app, opens, engage }: { app: ReaderApp; opens?: string; engage: () => void }) {
    const frame = app.state.frame!, combat = frame.combat!, ours = new Set(combat.allies.map(a => a.id));
    const struck = RoundsTold.lines(combat.exchanges, ours).filter(l => l.kind !== 'round');
    const reckoned = combat.standing?.text ?? [combat.reckoned, FightStage.moment(combat)].filter(Boolean).join(' ');
    return <PageFrame.View kind="fight" className="fight layout-field threshold"
      header={<div className="status"><p className="head-line">
        <span data-id="place">{Typography.curl(frame.screen.place.name)}</span></p></div>}
      narrative={<><div className="before" data-region="threshold">
        <h1 className="against">{Typography.curl(combat.threshold!.against)}</h1>
        {frame.opening.filter(Boolean).map((l, i) => <p key={`o${i}`} className="began">{Typography.curl(l)}</p>)}
        {struck.map((l, i) => <p key={`s${i}`} className="began">{Typography.curl(l.text)}</p>)}
        {reckoned && <p className="reckoning" data-region="reckoning">{Typography.curl(reckoned)}</p>}
        {(combat.known ?? []).map((l, i) => <p key={`k${i}`} className="known">{Typography.curl(l)}</p>)}
      </div>
      <FightCard.Side fighters={combat.allies} />
      {combat.allies.some(a => a.statuses.length) && <div className="worn-room"><FightWorn.Said fighters={combat.allies} /></div>}</>}
      menu={<div className="moves"><FightMoves.View app={app} aim={() => undefined} panel={opens}
        open={node => { if (!node) { engage(); } }} /></div>} />;
  }
}
