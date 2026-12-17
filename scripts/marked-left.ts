import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { AsMeant } from '../test/support/as-meant';
import { HonestPlayer } from '../test/support/honest-player';
import { ContinuityCensus } from './continuity-census';
import { DoableJourneys } from '../src/presentation/doable-journeys';
import { ScreenModel } from '../src/ui/screen-model';
import { Ratchets } from './ratchet-ledger';
import type { PlaySession } from '../src/session/play-session';
import type { Glance } from '../src/presentation/glance-types';

// Marked acts left out of a full four, over the census walks (test/one-menu-census reads each page of the same walks
// as it plays them: MarkedLeft.page; the walks played here for the ratchet's --update alone). The gold-follower's walk
// is played by the honest player, never by the runner, whose leaf is then none: it counts nothing here (OR-9564).
export class MarkedLeft {
  static async measure(): Promise<{ breaches: number; by: Record<string, number> }> {
    const pages: (string[] | undefined)[] = [];
    for (const walk of ContinuityCensus.walks) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', walk.as]));
      const session = journey.session, runner = new Runner(session), honest = new HonestPlayer(session);
      const turns = walk.lines ? ContinuityCensus.lines(walk.lines) : Array.from({ length: walk.steps ?? 0 }, () => '');
      for (const line of turns) {
        if (walk.lines) { await AsMeant.ask(runner, line); } else if (!await honest.step()) { break; }
        pages.push(MarkedLeft.page(session, runner.leaf?.glance));
      }
    }
    return MarkedLeft.sum(pages);
  }
  // A page's reading: the unmarked acts' reasons where a marked act is left under a lens while they lead, or none.
  static page(session: PlaySession, glance: Glance | undefined): string[] | undefined {
    if (!glance || !session.campaign.running || session.focus.kind !== 'place' || glance.acts.length < 4) { return undefined; }
    const led = new Set(glance.acts.map(act => act.choice));
    const left = Object.values(glance.lenses).flatMap(lens => lens.promoted)
      .some(row => row.aspects.length && !led.has(row.choice));
    const bare = glance.acts.filter(act => !act.aspects.length
      && !(act.command?.startsWith('travel:') && DoableJourneys.unmapped(ScreenModel.build(session.campaign), act.command)));
    return left && bare.length ? bare.map(act => act.why) : undefined;
  }
  // The pages' readings summed: the breaches and the reasons by count.
  static sum(pages: readonly (string[] | undefined)[]): { breaches: number; by: Record<string, number> } {
    const by: Record<string, number> = {}, breaches = pages.filter(p => p).length;
    for (const why of pages.flatMap(p => p ?? [])) { by[why] = (by[why] ?? 0) + 1; }
    return { breaches, by };
  }
}

if (import.meta.main) {
  const result = await MarkedLeft.measure();
  console.log('marked left out of a full four', result);
  if (process.argv.includes('--update')) {
    Ratchets.update({ 'marked-left.breaches': { direction: 'min', value: result.breaches } });
  }
}