import type { CalendarStart } from '../time/calendar';
import type { Night } from '../time/fictional-time';
import type { CommandResolution } from './command-resolution';
import type { CampaignDefinition } from './definition';
import type { Creature } from '../creature';
import type { Fighter, CombatEvent } from '../model';
import type { ActionIdentity, Entity, WorldState } from 'kyr-lang';
import type { PendingAction } from './campaign-tick';

// What a campaign is and leaves behind: its state, its save, and the record of each command.
export interface ModuleStatus {
  id: string; name: string; installedAt: number; deadline?: number;
  outcome: 'active' | 'success' | 'failure'; outcomes: Record<string, boolean>;
  developments: { id: string; elapsed: number }[];
}
// What a campaign's state takes from its manifest as it begins (see CanonInstall.dated).
export type Dated = Pick<CampaignState, 'calendar' | 'night' | 'canonless'>;
export interface CampaignState {
  seed: string; world: WorldState; party: Fighter[]; creatures: Creature[];
  partyIds: string[]; inhabitants: Record<string, string[]>; elapsed: number; deadline: number;
  // Minutes spent since the last whole watch (less than ten): small actions take minutes, not watches.
  minutes?: number;
  // What rules with words for again the company has heard once (see CampaignTick.telling).
  told?: string[];
  // Who has joined the company, and which company: their own group is empty from then on.
  enlisted?: Record<string, string>;
  // Companions laid to rest, who have left the company for good.
  released?: string[];
  // What each who joined the company had of their own, put by until they leave it (see Membership.enlist).
  purses?: Record<string, number>;
  // The date the campaign began on, when its manifest gives one (see Calendar), and the hours its night keeps, when
  // they are its own (see FictionalTime.dark).
  calendar?: CalendarStart; night?: Night;
  // A world of its own setting, into which the canon (data/imbar) is never installed (its manifest's "canon": false).
  canonless?: true;
  outcome: 'active' | 'success' | 'failure';
  modules?: ModuleStatus[];
  outcomes?: Record<string, boolean>; developments?: { id: string; elapsed: number }[];
  pending?: Record<string, PendingAction>;
  // The placements its world holds back until the company nears them, in the world's order, and each taken up since,
  // with the watch it was taken up at (see PendingPlacements): kept with the game, as its world is.
  held?: import('./pending-placements').PendingPlacement[]; neared?: { id: string; at: number }[];
  // The placements that may wait, whether held back or not, by id and their modules (PendingPlacements.mayWait).
  waits?: { id: string; modules: string[] }[];
  // The stories staged and not begun, each until what brings it into the world is so (AwaitedStagings).
  awaited?: import('./module-bundle').BundleRequest[];
  // Who found no way to a goal after a long look, and the watch they try again at (see Agency.plan).
  waiting?: Record<string, number>;
  // The aim the player follows, by its id, and whether they chose it; and the aims they set aside for it, the latest
  // last, to be followed again when it is done (see Undertakings).
  following?: { id: string; chosen?: boolean; aside?: string[] };
  // The aims set aside for one ended in the command under way, to be gone back to as it ends (see Undertakings).
  resume?: string[];
}
export interface NpcDecision {
  actor: string; goal: string; action: string; plan: string[]; elapsed?: number; changes?: string[];
  // Whether the company perceived it as it happened (see CampaignTick.seen); a game kept before says nothing.
  seen?: boolean;
}
export interface CampaignSave {
  actionFormat?: 'schemas';
  // Where the definition's schemas are the module's actions, and written once, there (see SavedSchemas).
  schemas?: 'actions';
  version: 1; module: import('./saved-declarations').SavedModule; definition?: CampaignDefinition; state: Omit<CampaignState, 'party' | 'creatures'>;
  creatures: Creature[]; events: CampaignEvent[]; encounter: number;
  observations: Record<string, number>;
  // Where each module it holds back joins when it is taken up (JoinOrder, KeptJoins), while it holds one.
  joins?: import('./kept-joins').KeptJoinOrder;
}
// A save being resumed: copied unless handed over (owned); its module checked unless this engine kept it (trusted);
// and its creature facts checked against its creatures unless it was kept whole by this very engine, its facts kept
// before it was written (settled: a world made ahead, StartSnapshots). A game kept in the browser is kept in two parts,
// its state and its world (KeptGame), and is trusted but not settled: the parts may not be one game's.
// projected: of a settled save, the actors its projection had read (a country kept: OR-8418), where not all of them.
export interface Restored { save: CampaignSave; owned?: boolean; trusted?: boolean; settled?: boolean;
  projected?: readonly string[] }
export interface CampaignEvent {
  resolution?: CommandResolution;
  action: string; elapsed: number; changes: string[];
  // What came into the world by it, by its installation (OR-10483): who and what each holds is the module's to say.
  installed?: string[];
  // And who and what came by it as itself, that no installation brought (World.introduce; OR-10482): as it was then.
  introduced?: Entity[];
  // The act committed, by its one identity (OR-7968): read off the act carried out, never looked up by its name; the
  // same act under whatever name its installation stores it by (action).
  act?: ActionIdentity;
  // What it was within what its authors wrote, by stable identities: who it bound, the incidents it served and
  // resolved, the declarations whose phase it moved (CommandLineage, OR-9742).
  lineage?: import('./command-lineage').Lineage;
  // What it did to the company, typed from its committed writes (ActConsequences, OR-8131): the narration's to tell.
  consequences?: import('./act-consequences').ActConsequence[];
  result: 'success' | 'failure'; combat: CombatEvent[]; npc?: NpcDecision[];
  response?: string;
  // The perception whose words its response ends with, what broke it off or fell on the company (BrokenBy), by its id:
  // told in the response, it is not told again (Engagement.after).
  quotes?: string;
  // Who said the words after it: its transition's (Transitions.speaker), kept with what was told so that every
  // client reads it from the record (OR-2501's durable telling), never from the act looked up again.
  speaker?: string;
  // An activity broken off before it had run its course (a wait, a rest, a search), by what came: the response says
  // what broke it off.
  cut?: true;
  // What the company perceived of the command; an ending among it carries the others that held as it was reached
  // (rivals: see EndingOrder.rivals).
  perceptions?: { id: string; text: string; kind: 'observation' | 'discovery' | 'event';
  warningSpent?: string; directions?: import('./happening').Direction[]; lines?: import('kyr-lang').EventLine[]; assailants?: string[]; rivals?: string[] }[];
  // A fight the company was drawn into: what it had been doing when it was fallen on, and where it ran to, if it ran.
  // What the company did before it was set upon, and how many of the combat's events were that first fight's.
  // And each fight met after the first in the same command (OR-8700): where its combat begins, what is told before it.
  // And what the parts before it came to (their consequences), which the command's telling tells with its own: every
  // client tells a command by its last part (impatient-presser-v3-3, P107: a level earned at the slump's fall, told
  // in the part the blasting charge's fight then followed, was on no page; OR-10300).
  prelude?: { action: string; response?: string; perceptions?: CampaignEvent['perceptions']; fought?: number;
    onsets?: { fought: number; told: string[] }[]; consequences?: import('./act-consequences').ActConsequence[] };
  fledTo?: string;
  // What the company was told of what happened, in the voice tables' words (see Telling), and what fighters said in
  // its fights (kind bark: see Barks): which line, of what.
  voiced?: { id: string; kind: string; actor?: string; text: string; delivery?: 'speech' | 'prose' }[];
  // The world's words heard and held back, as told lately: which perceptions (see RuleWords).
  unsaid?: string[];
  // The places its telling named (ToldNames, OR-10202): the leads it gave, kept as told.
  places?: string[];
  // Of a journey's last leg as the journey returns it, never kept: what its legs before brought (see Travel.way);
  // kept: what a leg did to the company, never held for a look.
  way?: { text: string; kept?: true; consequences?: import('./act-consequences').ActConsequence[] }[];
}
