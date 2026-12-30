import { TerminalColour } from './terminal-colour';
import { EngineHost } from '../../web/engine/engine-host';
import { CheckpointStore } from '../session/checkpoint-store';
import { PlaySession, type SessionCheckpoint } from '../session/play-session';
import { Campaign, type CampaignSave } from '../campaign/campaign';
import { Frontier } from '../world/frontier';
import { AwaitedStagings } from '../campaign/awaited-stagings';
import { FreshSeeds } from '../world/fresh-seeds';
import { FirstChoice } from '../creation/first-choice';
import { DrawnWorld } from '../composition/drawn-world';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import type { Kept } from '../creation/first-choice';
import { OpeningPages, type EnginePage, type PageAct } from '../creation/opening-pages';
import { TerminalCreation } from './terminal-creation';
import { TerminalMode } from './terminal-mode';
import { TerminalSlots } from './terminal-slots';
import { Terminal } from './terminal';
import { TerminalAhead } from './terminal-ahead';

// The terminal's title (bin/kyrie adventure with no world named): the engine's title page (OpeningPages.title,
// OR-382), its rows asked as numbered lines where there is more than one way in. Continue takes up the game kept in the
// terminal's slot while it is going; New Game asks how a new life begins and, where a country is kept, in which world
// (its own, by its seed, or one drawn from a fresh seed), Back there coming to the title again; Quit, the terminal's
// own way out (the browser's title has none: OR-4850), ends the game here, kept as it is. With nothing kept, a new life
// begins at once. A kept game that cannot be opened is said plainly,
// and not offered.
export class TerminalPlay {
  static async main(all: string[], say: (line: string) => void = console.log): Promise<number> {
    const { input, ...played } = TerminalMode.play(all), { session, kept } = TerminalPlay.kept();
    const page = TerminalPlay.page(OpeningPages.title(kept)), creation = new TerminalCreation(input, say);
    if (page.told) { say(page.told); }
    TerminalAhead.open(); TerminalAhead.countries();
    const host = new EngineHost(() => undefined);
    let begun: { rolled: boolean } | { campaign: string } | undefined;
    while (!begun) {
      const way = (await TerminalPlay.way(page, creation)).kind;
      if (way === 'quit') { input.close(); return 0; }
      if (way === 'continue' && session) {
        await Terminal.play(session, { input, ...played });
        return 0;
      }
      try {
        begun = await creation.begin(host, TerminalPlay.people(all), kept?.seed);
      } catch (error) {
        if (error instanceof Error && error.message === TerminalCreation.left) { input.close(); return 0; }
        throw error;
      }
      // Back, where the title was never asked (one way in): leaving, as Quit there would be.
      if (!begun && !TerminalPlay.asks(page)) { input.close(); return 0; }
    }
    TerminalPlay.waiting();
    if ('campaign' in begun) {
      await Terminal.playCampaign(await Campaign.load(begun.campaign, 'campaign', NodeBundleSource.shared), input);
      return 0;
    }
    await host.handle({ kind: 'set-out', ...begun.rolled ? { rolled: true } : {} });
    await Terminal.play(host.played!, { input, ...played });
    return 0;
  }
  // The engine's title as the terminal asks it: its rows, and the terminal's own way out after them, which a browser's
  // page has no use for (the owner, 30 November, night: Quit "makes little sense in a browser game").
  static page(title: EnginePage): EnginePage { return { ...title, rows: [...title.rows, TerminalPlay.quit] }; }
  static readonly quit: EnginePage['rows'][number] = { id: 'quit', label: 'Quit', said: 'Quit: put the game away, kept as it is',
    act: { kind: 'quit' } };
  // The seed of a new life in the country of the people asked (--people lizardfolk); none where none is asked.
  static people(all: string[]): string | undefined {
    const i = all.indexOf('--people'), people = i >= 0 ? all[i + 1] : undefined;
    return people ? FreshSeeds.seed(FirstChoice.seed, people) : undefined;
  }
  // While the world is made, the page that waits says so (OpeningPages.waiting, OR-2104): on standard error, as the
  // start's phases are, so that a pipe's output is only the game's.
  static waiting(say: (line: string) => void = console.error): void {
    const page = OpeningPages.waiting();
    // In the neutral dim ink, never the host's colour for standard error (the owner saw it red, 6 December).
    const ink = TerminalColour.depth(process.env, !!process.stderr.isTTY);
    if (page.waits) { say(TerminalColour.ink('dim', page.waits, ink)); }
  }
  // A way in, asked of the title's rows as the page draws them (OpeningPages.title, OR-382), with the terminal's Quit.
  // The title's rail (Options, the encyclopedia) is the page's, in a browser, and not asked here. A title of one way in
  // (nothing kept: New Game, beside Quit) is that way, as the page's first row is. What is taken is the row's act
  // (PageAct, OR-2410), never its id.
  static async way(page: EnginePage, creation: TerminalCreation): Promise<PageAct> {
    if (!TerminalPlay.asks(page)) { return page.rows.find(r => r.id === page.chosen)!.act; }
    return (await creation.row(page)).act;
  }
  static asks(page: EnginePage): boolean {
    return page.rows.filter(r => r.act.kind !== 'quit').length > 1;
  }
  // The game in the terminal's one slot, opened, and as the title knows it; none where there is none; where it cannot
  // be opened, refused, and why said on the title.
  static kept(store = TerminalSlots.store()): { session?: PlaySession; kept?: Kept } {
    if (!store.list().some(slot => slot.name === CheckpointStore.autosave)) { return {}; }
    try {
      const session = TerminalPlay.opened(store.read(CheckpointStore.autosave)), drawn = session.transcript.drawn;
      return { session, kept: { ended: !session.campaign.running, ...drawn ? { seed: session.seed } : {} } };
    } catch (error) {
      return { kept: { refused: error instanceof Error ? error.message : String(error) } };
    }
  }
  // A kept game or a save file taken up as the terminal plays it: a drawn country's frontier widening as it went.
  static opened(parsed: SessionCheckpoint | CampaignSave, path?: string): PlaySession {
    const session = 'transcript' in parsed ? PlaySession.resume(parsed) : PlaySession.fromSave(parsed, path);
    const drawn = session.transcript.drawn;
    if (drawn && Frontier.generated(session.scenario)) {
      session.extend(new Frontier(session.seed, NodeBundleSource.shared, DrawnWorld.options(drawn)));
    } else { session.extend(new AwaitedStagings(NodeBundleSource.shared)); }
    return session;
  }
}
