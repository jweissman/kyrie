import type { Frame } from '../../src/creation/protocol';
import { PlanTold } from '../../src/frame/plan-told';
import { Typography } from '../../src/presentation/typography';
import { PlanDrawn } from './plan-drawn';
import type { ReaderApp } from './reader-app';

// Inside somewhere (a site, its levels), the Map is the plan of where you are, not the country (the navigation
// review's NVR-15 and NVR-16: the screen built a plan of each level that nothing drew, and the map showed the first
// town): the floor the company is on, laid out flat, as far as they know it (FloorSheet, OR-13871), its rooms and
// stairs pressed as the page's rows are.
export class PlanView {
  static View({ app, frame }: { app: ReaderApp; frame: Frame }) {
    const { screen } = frame, levels = screen.chart?.levels ?? [];
    return (
      <section className="plan" data-region="plan" aria-label="The plan">
        <h1 className="place">{Typography.curl(PlanTold.level(screen))}</h1>
        {levels.length > 1 && <ol className="levels" aria-label="The levels you have been on">
          {levels.map(l => <li key={l.name} {...l.here ? { 'aria-current': 'location' as const } : {}}>
            {Typography.curl(l.name)}</li>)}</ol>}
        <PlanDrawn.View app={app} frame={frame} />
      </section>
    );
  }
}
