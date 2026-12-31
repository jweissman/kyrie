import '../src/boot/preload';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { AsMeant } from '../test/support/as-meant';
import { HonestPlayer } from '../test/support/honest-player';
import { MapHad } from '../test/support/map-had';
import { ContinuityCensus } from './continuity-census';
import { DoableJourneys } from '../src/presentation/doable-journeys';
import { ScreenModel } from '../src/ui/screen-model';
import { Ratchets } from './ratchet-ledger';
import type { PlaySession } from '../src/session/play-session';
import type { Glance } from '../src/presentation/glance-types';

// Marked acts left out of a full four, over the census walks (test/one-menu-census reads each page of the same walks
// as it plays them: MarkedLeft.page; the walks played here for the ratchet's --update alone). The gold-follower's walk
// is played by the honest player, never by the runner, whose leaf is then none: it counts nothing here (OR-9564).
// Read two ways, each held by its own ratchet: as the four are ranked, an act led for what it is counting among the
// marked though it bears nothing (Promoted.weighs), which is what breaches has always counted, exploration having been
// borne by it and drawn by nothing; and as the page is seen, where such an act is plain (plain: OR-10746). What is said
// to somebody who waits for an answer leads for that, and is plain by its kind (a companion's favour, OR-11135; what
// they have just asked of the company, taken up: Undertakings.raised, OR-12186): it is not counted among the acts a
// mark should come before. Nor is a bed at night: it leads because the hour asks it (OR-13428), and its page would have
// it nowhere else among the four.
export interface MarkedOut { ranked?: string[]; plain: boolean }
export class MarkedLeft {
  static async measure(): Promise<ReturnType<typeof MarkedLeft.sum>> {
    const pages: (MarkedOut | undefined)[] = [];
    for (const walk of ContinuityCensus.walks) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', walk.as]));
      // Before the map is had, as test/one-menu-census reads them.
      MapHad.without(journey.session.campaign);
      const session = journey.session, runner = new Runner(session), honest = new HonestPlayer(session);
      const turns = walk.lines ? ContinuityCensus.lines(walk.lines) : Array.from({ length: walk.steps ?? 0 }, () => '');
      for (const line of turns) {
        const said = walk.lines ? await AsMeant.ask(runner, line) : undefined;
        if (!walk.lines && !await honest.step()) { break; }
        // A line refused turns no page: the one before it had been read again for each of thirteen (OR-14040).
        if (said && 'error' in said) { continue; }
        pages.push(MarkedLeft.page(session, runner.leaf?.glance));
      }
    }
    return MarkedLeft.sum(pages);
  }
  // A page's reading: the unmarked acts' reasons where a marked act is left under a lens while they lead, or none.
  static page(session: PlaySession, glance: Glance | undefined): MarkedOut | undefined {
    if (!glance || !session.campaign.running || session.focus.kind !== 'place' || glance.acts.length < 4) { return undefined; }
    const led = new Set(glance.acts.map(act => act.choice));
    const left = Object.values(glance.lenses).flatMap(lens => lens.promoted).filter(row => !led.has(row.choice));
    const bare = glance.acts.filter(act => !act.aspects.length
      && !(act.command?.startsWith('travel:') && DoableJourneys.unmapped(ScreenModel.build(session.campaign), act.command)));
    const last = bare.filter(act => !act.weighs && act.why !== 'night');
    const plain = bare.some(act => act.why !== 'answer' && act.why !== 'favour' && act.why !== 'night'
      && !(act.why === 'held' && act.weighs)) && left.some(row => row.aspects.length);
    const ranked = last.length > 0 && left.some(row => row.aspects.length || row.weighs);
    return ranked || plain ? { plain, ...ranked ? { ranked: last.map(act => act.why) } : {} } : undefined;
  }
  // The pages' readings summed: the breaches and the reasons by count.
  static sum(pages: readonly (MarkedOut | undefined)[]): { breaches: number; plain: number;
    by: Record<string, number> } {
    const by: Record<string, number> = {}, breaches = pages.filter(p => p?.ranked).length;
    for (const why of pages.flatMap(p => p?.ranked ?? [])) { by[why] = (by[why] ?? 0) + 1; }
    return { breaches, plain: pages.filter(p => p?.plain).length, by };
  }
}

if (import.meta.main) {
  const result = await MarkedLeft.measure();
  console.log('marked left out of a full four', result);
  if (process.argv.includes('--update')) {
    Ratchets.update({ 'marked-left.breaches': { direction: 'min', value: result.breaches },
      'marked-left.plain': { direction: 'min', value: result.plain } });
  }
}