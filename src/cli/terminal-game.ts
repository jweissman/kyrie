import { writeFileSync } from 'node:fs';
import { OpeningPages, type EnginePage, type OptionsAt, type PageRow } from '../creation/opening-pages';
import { PartyAside } from '../creation/party-aside';
import type { Framed } from '../frame/rail-marks';
import { Oracle, type OracleAct } from '../presentation/oracle';
import { BuildStamp } from '../session/build-stamp';
import { ScreenModel } from '../ui/screen-model';
import type { PlaySession } from '../session/play-session';
import type { Asking } from './terminal-input';
import { TerminalSlots } from './terminal-slots';

// The party's aside as the terminal prints it (PartyAside, DR-382), typed `party` (or `game`): the hour, the company
// and how they are, what they go by, the aim, and its rows as numbered lines, the book, Yourself and the game's own
// (the way out of play, OR-4480); and the crystal ball (OR-1151, OpeningPages.ball), typed `ball`. Options turns
// to its parts as the page does (OR-8546); its settings are the page's, in a browser, and a press on one says so. The
// crystal ball prints the oracle's report and saves the game's record (the transcript the replay tools read) as a file
// here. Nothing leaves the machine.
// The page asked is the engine's, or the aside, whose rows of play are commands typed.
interface Typed { id: string; label: string; typed: string }
interface Asked { ask: EnginePage['ask']; report?: string[]; rows: (PageRow | Typed)[] }
export class TerminalGame {
  static readonly words = new Set(['party', 'game', 'ball']);
  // The page taken, and the command the row stands for (the book's `character`, Yourself's `you`), else none ('').
  static async asked(session: PlaySession, answer: string, input: Asking,
    { last, current }: { last?: OracleAct; current?: Framed } = {}): Promise<string> {
    let page: Asked = answer === 'ball' ? this.ball(session, last) : this.aside(session, current);
    for (;;) {
      const row = await this.row(page, input);
      if (!row) { return ''; }
      if ('typed' in row) { return row.typed; }
      switch (row.act.kind) {
        case 'play': return '';
        // Save and quit: kept in the engine's one slot, as `save` keeps it, and the input closed, which ends play;
        // where it could not be kept, said, and play goes on (OR-5262).
        case 'quit':
          if (!TerminalSlots.keep(session)) { return ''; }
          input.close();
          return '';
        case 'new': console.log('A new life: quit (q), and begin it from the title (bin/kyrie adventure).'); return '';
        case 'options': page = this.options(row.act.at); break;
        case 'set': console.log('That is the page\'s, in a browser; here the terminal reads as it stands.'); break;
        case 'export': if (TerminalSlots.keep(session)) { console.log('Kept, as save keeps it.'); } break;
        case 'file': console.log('A save file is opened on the page, in a browser.'); break;
        case 'ball': page = this.ball(session, last); break;
        case 'copy': console.log('The report is above, to copy as it stands.'); break;
        case 'record': console.log(`Saved the game's record: ${this.record(session)}`); break;
        default: return '';
      }
    }
  }
  // The aside as it stands now: its lines, then its rows.
  static aside(session: PlaySession, frame?: Framed): Asked {
    const shown = PartyAside.of(frame ?? { screen: ScreenModel.build(session.campaign), leaf: {} });
    return { ask: shown.name, report: PartyAside.lines(shown), rows: [...shown.rows.map(r => ({ id: r.choice.id,
      label: r.choice.label, typed: r.book ? 'character' : 'you' })), ...shown.foot] };
  }
  static ball(session: PlaySession, last?: OracleAct): EnginePage {
    const report = Oracle.text(Oracle.of(BuildStamp.about, session, ScreenModel.build(session.campaign), last));
    return OpeningPages.ball(['client terminal', ...report.split('\n')], true);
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
  private static async row(page: Asked, input: Asking): Promise<Asked['rows'][number] | undefined> {
    console.log(`\n${page.ask}`);
    for (const line of page.report ?? []) { console.log(`  ${line}`); }
    page.rows.forEach((r, i) => { console.log(`${i + 1}. ${[r.label, 'act' in r && (r.aside ?? r.say)].filter(Boolean).join(' · ')}`); });
    const answer = await input.ask('> ');
    if (answer === null) { return undefined; }
    return page.rows[Number(answer) - 1]
      ?? page.rows.find(r => r.id === answer || r.label.toLowerCase() === answer.toLowerCase());
  }
}
