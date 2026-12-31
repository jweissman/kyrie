import type { CalendarStart } from '../time/calendar';
import type { Night } from '../time/fictional-time';
import type { CampaignDefinition } from './definition';
import type { Creature } from '../creature';
import type { CampaignEvent } from '../record/command-event';
import type { Fighter } from '../model';
import type { WorldState } from 'kyr-lang';
import type { PendingAction } from './campaign-tick';
import type { WrittenFacts } from './kept-facts';

// What a campaign is and leaves behind: its state and its save (the record of each command is src/record's).
export interface ModuleStatus {
  id: string; name: string; installedAt: number; deadline?: number;
  outcome: 'active' | 'success' | 'failure'; outcomes: Record<string, boolean>;
  developments: { id: string; elapsed: number }[];
}
// What a campaign's state takes from its manifest as it begins (see CanonInstall.dated).
export type Dated = Pick<CampaignState, 'calendar' | 'night' | 'canonless' | 'plainFaces'>;
export interface CampaignState {
  seed: string; world: WorldState; party: Fighter[]; creatures: Creature[];
  partyIds: string[]; inhabitants: Record<string, string[]>; elapsed: number; deadline: number;
  dreamLessons?: string[];
  // What this life's draws are keyed by where they are not the first in their world: the world is the same, and its
  // people's own numbers (HeadDrafts), but not the dice of whoever comes into it again (OR-12674).
  luck?: string;
  // Minutes spent since the last whole watch (less than ten): small actions take minutes, not watches.
  minutes?: number;
  // What rules with words for again the company has heard once (see RuleTelling.of).
  told?: string[];
  // The rules last told and holding since, each with the watch it last fired in (see RuleTelling.holds).
  standing?: Record<string, number>;
  // Who has joined the company, and which company: their own group is empty from then on.
  enlisted?: Record<string, string>;
  // Companions laid to rest, who have left the company for good.
  released?: string[];
  // What each who joined the company had of their own, put by until they leave it (see Membership.enlist).
  purses?: Record<string, number>;
  // The things each who joined brought with them, by id: what else they carry is the company's, and is left with it
  // when it parts with them (see Membership.settled).
  brought?: Record<string, string[]>;
  // The date the campaign began on, when its manifest gives one (see Calendar), and the hours its night keeps, when
  // they are its own (see FictionalTime.dark).
  calendar?: CalendarStart; night?: Night;
  // A world of its own setting, into which the canon (data/imbar) is never installed (its manifest's "canon": false).
  canonless?: true;
  // Whoever is neither rich nor of the court painted as nobody rich (Finery, OR-13768). A game begun before that says
  // nothing here, and everyone in it keeps the face they were met in.
  plainFaces?: true;
  outcome: 'active' | 'success' | 'failure';
  modules?: ModuleStatus[];
  outcomes?: Record<string, boolean>; developments?: { id: string; elapsed: number }[];
  pending?: Record<string, PendingAction>;
  // The placements its world holds back until the company nears them, in the world's order, and each taken up since,
  // with the watch it was taken up at (see PendingPlacements): kept with the game, as its world is.
  held?: readonly import('./pending-placements').PendingPlacement[]; neared?: { id: string; at: number }[];
  // The placements that may wait, whether held back or not, by id and their modules (PendingPlacements.mayWait).
  // last: its people painted after everyone else's.
  waits?: { id: string; modules: string[]; last?: true }[];
  // The stories staged and not begun, each until what brings it into the world is so (AwaitedStagings).
  awaited?: readonly import('./module-bundle').BundleRequest[];
  // What was drawn from a table for each that asked one as it came in, and why each other row was not (TableDraws).
  drawn?: readonly import('./table-draws').Drawn[];
  // Who found no way to a goal after a long look, and the watch they try again at (see Agency.plan).
  waiting?: Record<string, number>;
  // The aim the player follows, by its id, and whether they chose it; and the aims they set aside for it, the latest
  // last, to be followed again when it is done (see Undertakings).
  following?: { id: string; chosen?: boolean } & SetAside;
  // The aims set aside for one ended since, to be gone back to as the command ends, or as soon after as one of them has
  // a step (see Pursuit.resume); within: not while the company is in that adventure, whose door the one ended led to.
  resume?: SetAside & { within?: string };
  // The troubles brought up unasked and put off, each by its fact, and the errand it was put off for, by its id:
  // brought up once more when that has ended (Pursuit.errand).
  putOff?: Record<string, string>;
}
// Aims set aside, the latest last; and of each that waited then on more than the company was, where that was reckoned
// from, how many the company were, whether whoever would go along asked more than they had, and the room whose keeper
// held it, where one did; or the act of its own that had failed there until it was worth no other try, by its id and
// its row's words (AimAgain).
export interface Waited { from: string; hands: number; dear?: true; room?: string;
  tried?: { act: string; label: string } }
export interface SetAside { aside?: string[]; waited?: Record<string, Waited> }
export interface CampaignSave {
  actionFormat?: 'schemas';
  // Where the definition's schemas are the module's actions, and written once, there (see SavedSchemas).
  schemas?: 'actions';
  version: 1; module: import('./saved-declarations').SavedModule; definition?: CampaignDefinition; state: Omit<CampaignState, 'party' | 'creatures'>;
  looseItems?: import('../loose-items').LooseItem[];
  creatures: Creature[]; events: CampaignEvent[]; encounter: number;
  observations: Record<string, number>;
  // Where each module it holds back joins when it is taken up (JoinOrder, KeptJoins), while it holds one.
  joins?: import('./kept-joins').KeptJoinOrder;
}
// A save being resumed: copied unless handed over (owned); its module checked unless this engine kept it (trusted);
// and its creature facts checked against its creatures unless it was kept whole by this very engine, its facts kept
// before it was written (settled: a world made ahead, StartSnapshots). A game kept in the browser is kept in two parts,
// its state and its world (KeptGame), and is trusted but not settled: the parts may not be one game's.
// facts: its facts, where it was written with them apart (KeptFacts), read back into it as it is taken up.
// projected: of a settled save, the actors its projection had read (a country kept: OR-8418), where not all of them.
export interface Restored { save: CampaignSave; owned?: boolean; trusted?: boolean; settled?: boolean;
  facts?: WrittenFacts | undefined; projected?: readonly string[] }
// Whether an install projects everyone once it is in; or asked before each long part of doing so (Campaign.install).
export type Everyone = boolean | (() => Promise<void>);
