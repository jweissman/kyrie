import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { AsMeant } from '../test/support/as-meant';
import { HonestPlayer } from '../test/support/honest-player';
import { ContinuityCensus } from './continuity-census';
import { DoableJourneys } from '../src/presentation/doable-journeys';
import { ScreenModel } from '../src/ui/screen-model';
import { Ratchets } from './ratchet-ledger';

export class MarkedLeft {
  static async measure(): Promise<{ breaches: number; by: Record<string, number> }> {
    const by: Record<string, number> = {};
    let breaches = 0;
    for (const walk of ContinuityCensus.walks) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', walk.as]));
      const session = journey.session, runner = new Runner(session), honest = new HonestPlayer(session);
      const turns = walk.lines ? ContinuityCensus.lines(walk.lines) : Array.from({ length: walk.steps ?? 0 }, () => '');
      for (const line of turns) {
        if (walk.lines) { await AsMeant.ask(runner, line); } else if (!await honest.step()) { break; }
        const glance = runner.leaf?.glance;
        if (!glance || !session.campaign.running || session.focus.kind !== 'place' || glance.acts.length < 4) { continue; }
        const led = new Set(glance.acts.map(act => act.choice));
        const left = Object.values(glance.lenses).flatMap(lens => lens.promoted)
          .some(row => row.aspects.length && !led.has(row.choice));
        const bare = glance.acts.filter(act => !act.aspects.length
          && !(act.command?.startsWith('travel:') && DoableJourneys.unmapped(ScreenModel.build(session.campaign), act.command)));
        if (!left || !bare.length) { continue; }
        breaches++;
        for (const act of bare) { by[act.why] = (by[act.why] ?? 0) + 1; }
      }
    }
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