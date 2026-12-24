import { writeFileSync } from 'node:fs';
import { OpeningPages, type BallFrom, type EnginePage, type OptionsAt, type PageRow } from '../creation/opening-pages';
import { Oracle, type OracleAct } from '../presentation/oracle';
import { BuildStamp } from '../session/build-stamp';
import { ScreenModel } from '../ui/screen-model';
import type { PlaySession } from '../session/play-session';
import type { Asking } from './terminal-input';
import { TerminalSlots } from './terminal-slots';

// The terminal's way out of play (OpeningPages.game, OR-4480) and its crystal ball (OR-1151, OpeningPages.ball): the
// engine's own pages, as numbered lines, typed `game` (or `ball`, the ball at once). Options turns to its parts as the
// page does (OR-8546); its settings are the page's, in a browser, and a press on one says so; the crystal ball, among
// its saves and reports, prints the oracle's report and saves the game's record (the transcript the replay tools
// read) as a file here. Nothing leaves the machine.
export class TerminalGame {
  static readonly words = new Set(['game', 'ball']);
  // The page taken, and what the terminal is to do after: 'q' to quit, else nothing.
  static async asked(session: PlaySession, answer: string, input: Asking, last?: OracleAct)
    : Promise<string | undefined> {
    let page: EnginePage = answer === 'ball' ? this.ball(session, last) : OpeningPages.game(session.campaign.running);
    for (;;) {
      const row = await this.row(page, input);
      if (!row) { return undefined; }
      switch (row.act.kind) {
        case 'play': return undefined;
        // Save and quit: kept in the engine's one slot, as `save` keeps it, and the input closed, which ends play;
        // where it could not be kept, said, and play goes on (OR-5262).
        case 'quit':
          if (!TerminalSlots.keep(session)) { return undefined; }
          input.close();
          return 'q';
        case 'new': console.log('A new life: quit (q), and begin it from the title (bin/kyrie adventure).'); return undefined;
        case 'options': page = this.options(row.act.at); break;
        case 'set': console.log('That is the page\'s, in a browser; here the terminal reads as it stands.'); break;
        case 'export': if (TerminalSlots.keep(session)) { console.log('Kept, as save keeps it.'); } break;
        case 'file': console.log('A save file is opened on the page, in a browser.'); break;
        case 'ball': page = this.ball(session, last, 'options'); break;
        case 'copy': console.log('The report is above, to copy as it stands.'); break;
        case 'record': console.log(`Saved the game's record: ${this.record(session)}`); break;
        case 'game': page = OpeningPages.game(session.campaign.running); break;
        default: return undefined;
      }
    }
  }
  static ball(session: PlaySession, last?: OracleAct, from: BallFrom = 'game'): EnginePage {
    const report = Oracle.text(Oracle.of(BuildStamp.about, session, ScreenModel.build(session.campaign), last));
    return OpeningPages.ball(['client terminal', ...report.split('\n')], true, undefined, from);
  }
  // The record written beside where the terminal was begun, by its seed and turn.
  static record(session: PlaySession): string {
    const t = session.transcript, path = `kyrie-${t.seed.replace(/[^\w-]/g, '')}-${t.steps.length}.transcript.json`;
    writeFileSync(path, Oracle.record(session));
    return path;
  }
  static options(at?: OptionsAt): EnginePage {
    return OpeningPages.options({ size: 'usual', rolls: 'shown' }, { paused: true, ...at ? { at } : {} });
  }
  private static async row(page: EnginePage, input: Asking): Promise<PageRow | undefined> {
    console.log(`\n${page.ask}`);
    for (const line of page.report ?? []) { console.log(`  ${line}`); }
    page.rows.forEach((r, i) => { console.log(`${i + 1}. ${[r.label, r.aside ?? r.say].filter(Boolean).join(' · ')}`); });
    const answer = await input.ask('> ');
    if (answer === null) { return undefined; }
    return page.rows[Number(answer) - 1]
      ?? page.rows.find(r => r.id === answer || r.label.toLowerCase() === answer.toLowerCase());
  }
}
