// The golden walk's first lines played by a life whose country is kept (CountryCache, OR-7774): drawn whole with no
// keeping, or begun into the country kept on disk in a directory (--dir), as the terminal's play begins a life; each
// line's answer and the game's digest after it, as JSON (test/country-snapshot compares them, each run a process).
//   bun test/support/country-walk.ts <lines> [--dir <dir>] [--as race/calling/Name]
import '../../src/boot/preload';
import { Costs } from '../../src/costs';
import { Projection } from '../../src/campaign/projection';
import { CountryCache } from '../../src/campaign/country-cache';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { Digest } from '../../src/session/digest';
import { AsMeant } from './as-meant';
import { GoldenWalk } from './golden-walk';
import { SnapshotWalk } from './snapshot-walk';

export class CountryWalk {
  static async walked(lines: number, dir?: string, as = GoldenWalk.as)
    : Promise<{ composed: number; installs: number; kits: number; drawn: number;
      said: string[]; projected: { missing: string[]; extra: string[]; same: boolean } }> {
    const countries = dir ? new CountryCache(StartSnapshotFiles.open(process.cwd(), dir)) : undefined;
    PlayTool.countries = countries;
    const mark = Costs.mark(), o = PlayTool.parse(GoldenWalk.args(as)), { journey } = await PlayTool.start(o);
    const c = Costs.since(mark), campaign = journey.session.campaign, tick = campaign.tickState;
    // Every actor projected afresh against the world as it stands (OR-8417, the kept projection's oracle).
    const projected = Projection.against(campaign.world, tick.definition.actors, tick.creatures);
    await countries?.written();
    const r = new Runner(journey.session), said = [JSON.stringify(r.said())];
    for (const line of GoldenWalk.lines().slice(0, lines)) {
      said.push(`${line} -> ${JSON.stringify(await AsMeant.ask(r, line))} @ ${Digest.of(journey.session.campaign)}`);
    }
    // kits: how many times kits were placed (Composition.expand: RegionHeld's, the campaign's); drawn, the country.
    return { composed: Math.round(c.campaign?.ms ?? 0), installs: c.install?.n ?? 0, kits: c.kits?.n ?? 0,
      drawn: c.drawing?.n ?? 0, said, projected };
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2);
  console.log(JSON.stringify(await CountryWalk.walked(Number(args[0] ?? 12), SnapshotWalk.flag(args, '--dir'),
    SnapshotWalk.flag(args, '--as'))));
}
