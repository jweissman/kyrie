import '../src/boot/preload';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { EngineHost } from '../web/engine/engine-host';
import type { PlaySession } from '../src/session/play-session';
import { Environment } from '../src/campaign/environment';
import { FightAsks, type Turn } from './fight-asks';
import { NoviceFights, type Setup } from './novice-fights';
import { NoviceMeeting } from './novice-meeting';

// Whether each turn of the fights a first evening came to asked something (FightAsks' reading), of the company as it
// stood at the page each was begun from (fights-met.ts): every act the hand offers tried from the same moment.
//   bun scripts/fights-asked.ts [--trials=2] [--dice=8] <save.json>=<band> …
export class FightsAsked {
  static async read(save: string, band: string, how: { trials: number; dice: number }): Promise<Turn[]> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'resume', saved: readFileSync(save, 'utf8') });
    const { campaign } = (host as unknown as { session: PlaySession }).session;
    const { creatures, partyIds } = campaign.readout, met = campaign.actors.find(a => a.id === band);
    const company = partyIds.flatMap(id => creatures.filter(c => c.id === id));
    const foes = (met?.members ?? []).flatMap(id => creatures.filter(c => c.id === id && c.state.hp > 0));
    const at = campaign.world.one('at', band);
    if (!met || !at || !foes.length) { throw new Error(`no ${band} to fight in ${save}`); }
    const reading = NoviceMeeting.read(campaign, { id: band, name: band, members: met.members, place: at,
      where: at, installation: '', trouble: '', minutes: 0 }, company);
    const setup: Setup = { seed: `asks:${band}`, catalog: campaign.catalog, company, foes, lead: company[0]!.id,
      prisoners: false, place: Environment.encounter(campaign.world, at, company.map(c => c.id), band),
      ...reading.moment ? { moment: reading.moment } : {} };
    const who = basename(save, '.json'), said = NoviceFights.said(setup);
    return Array.from({ length: how.trials }, (_, t) =>
      FightAsks.fight({ setup, seed: `${setup.seed}:${t}`, dice: how.dice })
        .map(turn => ({ ...turn, who, band, said }))).flat();
  }
  private static option(args: string[], name: string, other: number): number {
    return Number(args.find(a => a.startsWith(`--${name}=`))?.split('=')[1] ?? other);
  }
  static async main(args: string[]): Promise<void> {
    const how = { trials: this.option(args, 'trials', 2), dice: this.option(args, 'dice', 8) }, all: Turn[] = [];
    for (const [save, band] of args.filter(a => !a.startsWith('--')).map(a => a.split('=') as [string, string])) {
      const turns = await this.read(save, band, how).catch((e: Error) => { console.log(e.message); return []; });
      all.push(...turns);
      if (!turns.length) { continue; }
      console.log(basename(save, '.json'), turns[0]!.said, JSON.stringify(FightAsks.summary(turns)),
        `of one act alone ${turns.filter(t => t.acts < 2).length}`);
    }
    console.log('all', JSON.stringify(FightAsks.summary(all)));
  }
}
if (import.meta.main) { await FightsAsked.main(process.argv.slice(2)); }
