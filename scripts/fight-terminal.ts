import '../src/boot/preload';
import type { TerminalInput } from '../src/cli/terminal-input';
import { Terminal } from '../src/cli/terminal';
import { TerminalFight } from '../src/cli/terminal-fight';
import { PlayTool } from '../src/cli/play-tool';
import { FightStudy } from './fight-study';
import { NoviceFights } from './novice-fights';
import { FirstHourBands } from './first-hour-bands';
import { Environment } from '../src/campaign/environment';

// One of the reference dungeon's fights as the terminal tells it, turn by turn (the combat study's third client: doc/
// design/direction-2026-11-29-combat.md): what came of each exchange since the company's last turn, what the foes mean
// to do, the table of who stands and the moves, by the terminal's own code (Terminal.act's controller), the plain
// blow at the first foe typed each turn. Printed as the terminal prints it.
//   bun scripts/fight-terminal.ts [--seed s0] [--as human/warrior/Wenna] [--band <name fragment>]
export class FightTerminal {
  static first(): Promise<string> { return Promise.resolve('1'); }
  static async main(args: string[]): Promise<void> {
    const seed = FightStudy.option(args, 'seed', 's0'), as = FightStudy.option(args, 'as', 'human/warrior/Wenna');
    const like = FightStudy.option(args, 'band', 'spirit');
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', as, '--opening', 'none',
      '--origin', 'wanderer']));
    const c = journey.session.campaign, creatures = c.readout.creatures;
    const band = FightStudy.bands(c, 'region__s1_ud').find(b => b.name.includes(like))!;
    const company = c.readout.partyIds.map(id => creatures.find(k => k.id === id)!).map(k => FirstHourBands.whole(k));
    const foes = band.members.map(id => creatures.find(k => k.id === id)!).filter(Boolean);
    const battle = NoviceFights.battle({ seed: `terminal:${band.id}`, catalog: c.catalog, company, foes,
      lead: company[0]!.id, prisoners: false, place: Environment.encounter(c.world, c.playerActor!,
        company.map(k => k.id), band.id) }, `terminal:${band.id}`);
    console.log(`# ${band.name} (${band.where})`);
    const told = new Map([[battle, 0]]), rounds = new Map<typeof battle, number>();
    // The first move, at the first target: the plain blow, every turn.
    const input = { ask: FightTerminal.first } as unknown as TerminalInput;
    for (let turn = 0; !battle.state.outcome && turn < 120; turn++) {
      if (!battle.playerControls(battle.state.actor)) { battle.step(battle.chosen()); continue; }
      TerminalFight.told(battle, { told, rounds });
      battle.step((await Terminal.command(battle.state, battle.legalCommands(), input))!);
    }
    TerminalFight.told(battle, { told, rounds });
    console.log(`# ${battle.state.outcome}`);
  }
}

if (import.meta.main) { await FightTerminal.main(process.argv.slice(2)); }
