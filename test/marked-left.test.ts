import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { AsMeant } from './support/as-meant';
import { HonestPlayer } from './support/honest-player';
import { ContinuityCensus } from '../scripts/continuity-census';
import { DoableJourneys } from '../src/presentation/doable-journeys';
import { ScreenModel } from '../src/ui/screen-model';

// Marked acts preferred for the four as a general matter (the owner, 1 December): on every resting page of the census
// walks whose four are full, a marked act left under a lens while an unmarked one leads is counted, by the unmarked
// one's reason, and the count only falls. 19 on main before the company's needs were weighed with what is here to be
// done (15 of them a need, "Tend Gesk" for the mage's last twenty turns), 13 after: what is left is the talk had, the
// held aims, and needs beside marked ways the two-ways rule holds back (a column of ways is no choice). 4 once the
// four are read as a page draws them: an aim's journey across the hex with no map carried is on no page, and had
// counted for "Set out for Reedbridge" over the dues-receipt once it was said rather than gold (OR-7112: 14).
const kept = { breaches: 4 };
describe('marked acts left out of a full four', () => {
  it('fall, over the census walks', async () => {
    const by: Record<string, number> = {};
    let breaches = 0;
    for (const w of ContinuityCensus.walks) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', w.as]));
      const s = journey.session, r = new Runner(s), honest = new HonestPlayer(s);
      const turns = w.lines ? ContinuityCensus.lines(w.lines) : Array.from({ length: w.steps ?? 0 }, () => '');
      for (const line of turns) {
        if (w.lines) { await AsMeant.ask(r, line); } else if (!await honest.step()) { break; }
        const g = r.leaf?.glance;
        if (!g || !s.campaign.running || s.focus.kind !== 'place' || g.acts.length < 4) { continue; }
        const led = new Set(g.acts.map(a => a.choice));
        const left = Object.values(g.lenses).flatMap(l => l.promoted).some(p => p.aspects.length && !led.has(p.choice));
        // Not an act no client draws: an aim's journey across the hex while no map is carried, said and not gold
        // (OR-7112), stands plain among the glance's acts, as it had stood there gold before, and is on no page.
        const bare = g.acts.filter(a => !a.aspects.length
          && !(a.command?.startsWith('travel:') && DoableJourneys.unmapped(ScreenModel.build(s.campaign), a.command)));
        if (!left || !bare.length) { continue; }
        breaches++;
        for (const b of bare) { by[b.why] = (by[b.why] ?? 0) + 1; }
      }
    }
    console.log('marked left out of a full four', { breaches, by });
    expect(breaches).toBeLessThanOrEqual(kept.breaches);
  }, 600_000);
});
