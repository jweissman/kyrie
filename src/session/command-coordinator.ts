import { InertAct, ToldPlaces, type CampaignEvent } from '../record';
import type { Campaign } from '../campaign/campaign';
import { CompanyFight } from '../company-fight';
import type { Battle } from '../battle';
import type { Command } from '../model';
import { Costs } from '../costs';
import type { WorldDelta } from 'kyr-lang';
import { PlayerView } from '../presentation/player-view';
import { PlayerFrame } from '../presentation/player-frame';
import { Telling, type Voiced } from '../narrative/telling';
import { Barks } from '../narrative/barks'; import { RuleWords } from '../narrative/rule-words';
import { CombatTelling } from '../ui/combat-telling';
import { Digest } from './digest';
import { Pursuit } from './pursuit';
import type { OpenCommand, Receipt } from './open-command';
import type { Ahead } from './session-focus';
import { CommandProjection } from './command-projection';
import type { Before, CommandTelling } from './command-telling';

// How a command is carried (Crossing's ExecutionContext, OR-9503): 'local' (the default), an act of the scene, which
// goes into no other hex; { leg: to }, a leg of a journey set out on from the map toward `to`, the one way into another
// hex, its act the way's (a leg is no hand's press: the repeat guard and the talk's follow-on are not its); 'kept', a
// step of a kept transcript played again as it was played (a way into the next hex kept was a journey's leg).
export type Movement = 'local' | 'kept' | { leg: string };
// A command as a client gives it (OR-8696, with OR-8695): its key, the row's id the page and the kept transcript know
// it by, and, where the client has it, the grounded act itself (every row carries it: row.action.id), done as it is;
// and how it is carried (Movement). quiet: a client that tells nothing of it (an automated player, a replay, a spec):
// nothing is perceived before it, and it has no telling. unsealed: one that reads its frame, if at all, before its next
// command (see CommandProjection): nothing is worked out for it unasked.
// at: the revision of the game the row was offered at (PlaySession.revision, Frame.revision), where the client says it:
// an offer of a frame the game has moved on from is refused (StaleOffer), though the act be still a legal
// one (OR-10374).
export interface Given { key: string; act?: string; at?: number; movement?: Movement; quiet?: true; unsealed?: true }
// digest: what the game was after it (see Digest).
export interface TranscriptStep { command: string; combat?: Command[]; digest?: string }
// A command done: what it meant (the event), its receipt, its step in the transcript, and the projection after it,
// worked out once, when a client first asks for it and never before (one projection per command: OR-8695's carrier).
// And what the client tells of it (CommandTelling: what was perceived before and after it, whether the company moved,
// and its feedback), worked out with the projection, once (OR-9503: no client reads them from the campaign itself).
// delta: what the command changed in the world, as values (OR-9505), the one its result's history text was written
// from (EventDelta): what everyone after the command reads of what it did.
export interface Commanded {
  result: CampaignEvent; delta: WorldDelta; receipt: Receipt | undefined; step?: TranscriptStep;
  projection: () => PlayerFrame; telling: () => CommandTelling; seal: () => void }
// What a Commanded is made of beyond its result: its receipt and step, what was perceived before it (none, quiet), and,
// unsealed, whether the session still stands where it left it.
export interface Made { receipt?: Receipt; step?: TranscriptStep; before?: Before; still?: () => boolean }
// What the session keeps that a command's transaction works with, given to it rather than reached for (the reframe of
// 19 December): what the company attends to, before and after the act; the player's own choice in a fight; what
// comes of a command beyond the world's act (the country beyond drawn); and how many steps the transcript holds.
export interface Hands {
  attending: { ahead(campaign: Campaign, id: string): Ahead;
    after(campaign: Campaign, act: { command: string; event: CampaignEvent; ahead: Ahead; fought: boolean }): void };
  fight(battle: Battle): Promise<Command>;
  expander?: { expand(campaign: Campaign): Promise<unknown> };
  steps: number; kept?: boolean;
}
// The command resolved: its act, the aims held before it, and the question it puts (see PlaySession.resolving).
export interface Resolved { id: string; aims: string[]; asked?: string }
interface Fought { resolved: Resolved; barked: Voiced[]; combat: Command[] }

// Which act a command is, read against the legal actions (Campaign.offered) and not the presented frame: 97.7% of the
// rows' ids are an abbreviation of their act (maturity-status-2026-12-18.md, "A command's identity, read"), which only
// the frame turns back into it. Given the act, or a command that is an offered act's own id, nothing of the frame is
// built; a row's id (an older client's, a kept transcript's) is found through the frame as before (PlayerView.resolve,
// with ChoiceIds' positional fallback, which only the old transcripts still need).
// The command's transaction (transact, OR-8696): one act done in the world and everything that comes of it, kept
// whole or undone whole, returned as one Commanded, final before anyone sees it; the session keeps its step and
// receipt.
export class CommandCoordinator {
  static act(campaign: Campaign, command: string, act?: string): string {
    const offered = campaign.offered();
    if (act !== undefined && offered.some(a => a.id === act)) { return act; }
    if (offered.some(a => a.id === command)) { return command; }
    return PlayerView.resolve(campaign, command);
  }
  // The act a client's row for the command carries, as a client that holds the frame sends it (the page's host).
  static given(campaign: Campaign, command: string): { act: string } | undefined {
    const act = PlayerFrame.of(campaign).row(command)?.action.id;
    return act === undefined ? undefined : { act };
  }
  static done(campaign: Campaign, result: CampaignEvent, made: Made = {}): Commanded {
    const { receipt, step, before, still } = made, once = new CommandProjection(campaign, result, before, still);
    return { result, delta: campaign.changed(result), receipt, ...step ? { step } : {}, projection: once.of.bind(once),
      telling: once.told.bind(once), seal: once.seal.bind(once) };
  }
  // An act carried out between commands and taken back whole, for nothing but that its code has then been run: the
  // first step of a browser's first life took some 40 ms longer than the same step of its next, on what the browser
  // had never run (OR-13486). It is as a command that fails (Campaign.undo): nothing of it is kept or told, and a
  // fight that falls in it is not fought. No player's command: one of those is transacted (transact).
  static tried(campaign: Campaign, act: string): void {
    const mark = campaign.mark();
    try { campaign.execute(act, CommandCoordinator.unfought); } catch { /* the act's own to say, when it is done */ }
    finally { campaign.undo(mark); }
  }
  private static unfought(this: void): never { throw new Error('An act tried fights nobody'); }
  // Open from resolved to committed: no save, no frame meanwhile. The caller holds the command open (OpenCommand), for
  // whoever asks how far it went, and closes the campaign's command after.
  static async transact(campaign: Campaign, open: OpenCommand, resolved: Resolved, hands: Hands): Promise<Commanded> {
    const act = resolved.id, ahead = hands.attending.ahead(campaign, act);
    campaign.command = act;
    const combat: Command[] = [], barked: Voiced[] = [], fights: Battle[] = [];
    await open.timed('execute', () => campaign.executeAsync(act, async battle => {
      // What fighters said in the fights before is not said again in this one (see Barks).
      battle.heard(Barks.before([...campaign.history.flatMap(e => e.voiced ?? []), ...barked]));
      await CompanyFight.through(battle, hands.fight, hands.kept, combat);
      barked.push(...CombatTelling.barks(battle.events, battle.state)); fights.push(battle);
    }));
    open.reach('executed');
    const { step, event } = await CommandCoordinator.after(campaign, open, { resolved, barked, combat },
      hands.expander);
    hands.attending.after(campaign, { command: step.command, event, ahead, fought: fights.length > 0 });
    const receipt = open.receipt(hands.steps + 1, event.result, event.act);
    // An act offered and taken does something told, or says why it cannot (InertAct, OR-10200): one that did neither
    // is marked on its receipt, for every walk and the telling's contract to read.
    if (InertAct.of(event)) { receipt.inert = true; }
    const words = InertAct.words(event);
    if (words) { receipt.wordsOnly = words; }
    return CommandCoordinator.done(campaign, event, { receipt, step });
  }
  // Everything that comes of the command after the world's own act is one with it: what comes after (the country
  // beyond drawn and installed), what the company is told of it, its undertakings, its step in the transcript and the
  // words marked told. If any of them fails, the campaign is put back as it was before the command, and nothing of it
  // is kept (Mission 15's independent audit, F3; MT-24, the architectural review's Finding C: after the telling, a
  // failure had kept the world's change without its step).
  private static async after(campaign: Campaign, open: OpenCommand, done: Fought, expander?: Hands['expander']) {
    const { resolved: { aims, asked }, barked, combat } = done;
    try {
      if (expander) { await open.timed('expand', () => Costs.timed('expand', () => expander.expand(campaign))); }
      open.reach('expanded');
      // What the company is told of it, in the voice tables' words, kept with the command so it is not said again: the
      // last of its result, which is then final, and the record's (OR-10373).
      // And what the game is by it, for its step: the result's own, never read of the campaign after it.
      const result = campaign.result!;
      const digest = open.time('checkpoint', () => Costs.time('digest', () => Digest.of(campaign)));
      const event = open.time('narrate', () => Costs.time('tell',
        () => CommandCoordinator.told(campaign, barked, digest)));
      open.reach('told');
      open.time('settle', () => Costs.time('aims', () => Pursuit.after(campaign, aims, asked)));
      open.reach('settled');
      const step: TranscriptStep = { command: open.id, ...combat.length ? { combat } : {}, digest: result.digest };
      return { step, event };
    } catch (error) { campaign.undo(); throw error; }
  }
  // The command's result closed with its telling: the words said of it, those held back as told lately, and the places
  // they named.
  private static told(campaign: Campaign, barked: Voiced[], digest: string): CampaignEvent {
    const result = campaign.result!, event = result.kept, { told, unsaid } = RuleWords.tell(campaign, event);
    const voiced = [...barked, ...told, ...Telling.tell(campaign, event, unsaid)];
    const places = ToldPlaces.places(event, unsaid);
    return result.close({ ...places.length ? { places } : {}, ...voiced.length || unsaid.length ? { voiced } : {},
      ...unsaid.length ? { unsaid } : {} }, digest);
  }
}
