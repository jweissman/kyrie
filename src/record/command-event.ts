import type { ActionIdentity, Change, Entity, EventLine } from 'kyr-lang';
import type { Creature } from '../creature';
import type { CombatEvent, RememberedFighter } from '../model';
import type { ActConsequence } from './act-consequence';

// The record of a command, as it is kept and as everyone after it reads it: an entry of the campaign's history, and
// what it is made of. The campaign writes it and the player tells it; it knows neither.
export interface CampaignEvent {
  // Opponents met in person, as they stood when the fight began.
  foeGroup?: string;
  foes?: RememberedFighter[];
  // Fought by copies of the company (a straw man, a glass's doubles): nobody bears its wounds after it.
  rehearsed?: true;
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
  lineage?: Lineage;
  // What it did to the company, typed from its committed writes (ActConsequences, OR-8131): the narration's to tell.
  consequences?: ActConsequence[];
  result: 'success' | 'failure'; combat: CombatEvent[]; npc?: NpcDecision[];
  response?: string;
  // The perception whose words its response ends with, what broke it off or fell on the company (BrokenBy), by its id:
  // told in the response, it is not told again (Engagement.after).
  quotes?: string;
  // Who said the words after it: its transition's (Transitions.speaker), kept with what was told so that every
  // client reads it from the record (OR-2501's durable telling), never from the act looked up again.
  speaker?: string;
  // Whose talk with the company was over with it, by no leave taken of them (TalkOver, OR-13285).
  parted?: string[];
  // An activity broken off before it had run its course (a wait, a rest, a search), by what came: the response says
  // what broke it off.
  cut?: true;
  // What the company perceived of the command; an ending among it carries the others that held as it was reached
  // (rivals: see EndingOrder.rivals).
  perceptions?: { id: string; text: string; kind: 'observation' | 'discovery' | 'event';
  warningSpent?: string; directions?: Direction[]; lines?: EventLine[]; assailants?: string[]; rivals?: string[] }[];
  // A fight the company was drawn into: what it had been doing when it was fallen on, and where it ran to, if it ran.
  // What the company did before it was set upon, and how many of the combat's events were that first fight's.
  // And each fight met after the first in the same command (OR-8700): where its combat begins, what is told before it.
  // And what the parts before it came to (their consequences), which the command's telling tells with its own: every
  // client tells a command by its last part (impatient-presser-v3-3, P107: a level earned at the slump's fall, told
  // in the part the blasting charge's fight then followed, was on no page; OR-10300).
  prelude?: { action: string; response?: string; perceptions?: CampaignEvent['perceptions']; fought?: number;
    onsets?: { fought: number; told: string[] }[]; consequences?: ActConsequence[] };
  fledTo?: string;
  // What the company was told of what happened, in the voice tables' words (see Telling), and what fighters said in
  // its fights (kind bark: see Barks): which line, of what.
  voiced?: { id: string; kind: string; actor?: string; text: string; delivery?: 'speech' | 'prose' }[];
  // The world's words heard and held back, as told lately: which perceptions (see RuleWords).
  unsaid?: string[];
  // The places its telling named (ToldNames, ToldPlaces, OR-10202): the leads it gave, kept as told.
  places?: string[];
  // Of a journey's last leg as the journey returns it, never kept: what its legs before brought (see Travel.way);
  // kept: what a leg did to the company, never held for a look. taught: words that taught the company something it did
  // not know, by what they were made from (TaughtInPassing), told whatever the room.
  way?: { text: string; kept?: true; taught?: string; consequences?: ActConsequence[] }[];
  // Of a word said as its talk opened, at one press (FourAsks), as the session returns it, never kept: what the talk's
  // opening told, a greeting, or the question the one spoken with put (OR-10820; see Spoken.greeted).
  greeted?: Pick<CampaignEvent, 'voiced' | 'perceptions' | 'unsaid'>;
}
// What one of the world's people did meanwhile.
export interface NpcDecision {
  actor: string; goal: string; action: string; plan: string[]; elapsed?: number; changes?: string[];
  // Whether the company perceived it as it happened (see CampaignTick.seen); a game kept before says nothing.
  seen?: boolean;
}
// Somewhere its words named, and who said them.
export interface Direction { place: string; by?: string }
// What it did to the bodies in it and to the world, and in which events: a receipt (CommandResolutions writes it).
export interface CommandResolution {
  version: 1; id: string; actor?: string; source: string;
  bindings: Record<string, string>; elapsed: { start: number; end: number };
  outcome: 'success' | 'failure' | 'partial' | 'interrupted';
  bodies: { id: string; before: Creature['state']; after: Creature['state'] }[];
  world: Change[]; events: CombatEvent[];
}
// What a command was within what its authors wrote (OR-9742; the owner's architecture review of 24 December,
// asks/2026-12-17-arch-review.md): who it bound; the incidents of a Situation it was found to serve (Phase.serves: it
// writes what their resolution reads, OR-9506); those it resolved; and each declaration whose phase it moved, from and
// to. Kept in the history by stable identities alone (a record's id, its phases' and incidents' authored ids), so that
// one causal spine runs from the Kyr to the command and on into the history; where each was written is resolved against
// the installed module and its sources by whoever asks (inspect --why command), never kept.
export interface Lineage {
  bound?: Record<string, string>;
  served?: { record: string; incident: string }[];
  resolved?: { record: string; incident: string }[];
  advanced?: { record: string; from: string; to: string }[];
}
