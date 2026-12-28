import { useRef } from 'react';
import type { ReaderApp } from '../reader-app';
import type { CombatantRow } from '../../../src/presentation/screen-types';
import { Typography } from '../../../src/presentation/typography';
import { FightTold, type FightKind } from '../../../src/frame/fight-told';
import { PageFrame } from '../page-frame';
import { Together } from '../together';
import { FightCard } from './fight-card';
import { FightMoves } from './fight-moves';
import { FightWorn } from './fight-worn';
import { Scrolled } from './scrolled';

// A fight's threshold (OR-10899, DR-378): the place's own composition, the place's name at the left, what is told over
// the rows at the right. Told: who stands against the company in a sentence, how it is reckoned and what they have and
// do, which Engage or Flee turns on, how it came to this (and any blow struck before one of them could act) and what their skills tell. Under the place's name, the company as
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
  // Who is met, pictured (OR-12541): each kind of them once, by the likeness the fight draws them with; none in the dark.
  static Met({ foes }: { foes: readonly CombatantRow[] }) {
    const kinds = foes.filter((f, i) => f.face && foes.findIndex(x => x.face?.medium === f.face!.medium) === i).slice(0, 4);
    return kinds.length ? <ul className="met" aria-hidden="true">
      {kinds.map(f => <li key={f.id}><Together.Face name={f.name} face={f.face} /></li>)}</ul> : null;
  }
  static View({ app, opens, engage }: { app: ReaderApp; opens?: string; engage: () => void }) {
    const frame = app.state.frame!, combat = frame.combat!, parts = FightTold.parts(frame), told = useRef<HTMLDivElement>(null);
    Scrolled.useCue(told, combat);
    const of = (...kinds: FightKind[]) => parts.filter(p => kinds.includes(p.kind)).map(p => Typography.curl(p.text));
    return <PageFrame.View kind="fight" className="fight layout-field threshold"
      header={<div className="status"><p className="head-line">
        <span data-id="place">{Typography.curl(frame.screen.place.name)}</span></p></div>}
      narrative={<><div className="before" data-region="threshold" ref={told}>
        <div className="meeting"><FightAtThreshold.Met foes={combat.foes} />
          <h1 className="against">{of('against')}</h1></div>
        {of('reckoning', 'moment', 'weight').map((l, i) => <p key={`m${i}`} className="reckoning" data-region="reckoning">{l}</p>)}
        {of('began', 'blow', 'latest').map((l, i) => <p key={`o${i}`} className="began">{l}</p>)}
        {of('known').map((l, i) => <p key={`k${i}`} className="known">{l}</p>)}
      </div>
      <FightCard.Side fighters={combat.allies} />
      {combat.allies.some(a => a.statuses.length) && <div className="worn-room"><FightWorn.Said fighters={combat.allies} /></div>}</>}
      menu={<div className="moves"><FightMoves.View app={app} aim={() => undefined} panel={opens}
        open={node => { if (!node) { engage(); } }} /></div>} />;
  }
}
