// The choice grouping's contract (OR-7215): its rules, rows and context, beneath ui's ChoiceGrouping (which groups the
// screen's choices) so that the presentation's readers of them reach no higher.
import type { Knowing } from './knowing';
import type { ItemCatalog } from '../item-catalog';
import type { Operator, World } from 'kyr-lang';
import type { PublicChoice } from './action-presentation';
import type { ExitActs } from './passages';
import type { Act, Passage } from './screen-types';
import type { CastSaid } from './spell-words';
import type { Names } from './known-names';
import type { Odds } from '../rules/checks';
import type { Creature } from '../creature';

export type Slot = 'exit' | 'target' | 'item' | 'member' | 'camp';
export interface Rule {
  slot: Slot; param?: string; path: string[]; passage?: Passage; via?: string; risk?: boolean;
  // What it is offered on, said beside it (Act.terms).
  terms?: string;
  // Those where some of it is paid now, a share of what the week has brought (CompanyChoices).
  now?: string;
  also?: { param: string; path: string[]; yours?: string[] };
  // Whether doing it is going by the way (a walk, a journey), not something done at it.
  moves?: boolean;
  // The binding whose own account (a spell's) is what the choice means, rather than the action's description.
  tells?: string;
  // The path when the subject stands on a way rather than in the place: tries gather under one entry per thing.
  onWay?: string[];
  // What a try is called standing alone, out of its group (see Act.alone): its thing named, and, for one on a way, the
  // way where that is what it is done at (one listens at a door, not at its padlock: the owner, 11 November).
  alone?: string; aloneOnWay?: string;
  // The binding who does it, said beside the choice rather than in it ("using the Abbess's Eye", by Elen).
  doer?: string;
  // Its path where the one who plays stands in it as whom it is done to or by, and where they have come alone
  // (OR-10997): its id is made of the other all the same. {self} is "yourself" of what they do, "you" of what a
  // companion does.
  yours?: string[]; lone?: string[];
  // The binding it is done in place of (a spell prepared in place of another: see Act.instead).
  instead?: string;
}
export type Filling = { choice: string; b: Record<string, string>; context: GroupingContext };
export interface Grouped {
  exits: Map<string, ExitActs>; targets: Map<string, Act[]>; items: Map<string, Act[]>;
  members: Map<string, Act[]>; camp: Act[]; unplaced: Act[];
}
// A legal command, or one the company could make with a skill it lacks (wanting says which), and who it needs.
// cast: the spell cast for it, by whom, and what it spends (SpellWords.cast).
export interface Row { choice: PublicChoice; action: Operator; wanting?: string; by?: string[]; cast?: CastSaid }
export interface GroupingContext {
  names: Names; prices: Map<string, number>; present: Set<string>; passageOf: Map<string, string>;
  // terms: what a hire buys, by whom it is paid to (CompanyTerms.asked).
  fees?: Map<string, number>; terms?: Map<string, string>; several?: Set<string>;
  // Where a night in the open costs something, and what, and whether it is night now (see Exposure).
  exposed?: Map<string, string>; covered?: boolean; night?: boolean;
  // Where a band lies in wait after dark, and who (see Waylaid).
  waylaid?: Map<string, string>;
  // What an act's rule says it tells of (Rule.tells), and whom it is done by or to, where a member (a perk's taker).
  tell?: (id: string, member?: string) => string | undefined;
  // Who takes an item the company picks up or buys; the other hands are not offered.
  carrier?: (item: string) => string | undefined;
  // Whom each thing is offered to, of those the choices offer it to (see Carriers.hands); how whole each of the company
  // is, for who goes first at a hazard asked once (see Leaders).
  hands?: Map<string, string>; bearer?: (member: string) => number;
  // One who has come alone does everything themselves: who would do a thing is not said ("A torch · Ilse").
  solo?: boolean;
  // Who of the company is the one who plays, by their member id (RowPerson.you): "you" in a row, or left out of it.
  you?: string;
  // How high a word of theirs stands, of 1 to 6: which of the lines their words open is most theirs (HeroWord.most).
  graded?: (word: string) => number | undefined;
  // The world as it is, by which a choice is reckoned as long as the clock will reckon it (ActionTime): a step through
  // a door is a minute, not ten.
  world?: World;
  offTrail?: Knowing['offTrail'];
  news?: ReturnType<Knowing['news']>;
  // The kinds of thing its campaign knows (see ItemCatalog): what a ware is beside what is worn.
  catalog: ItemCatalog;
  // How a fight with a group would go, for a choice that begins one (see DangerSense).
  reckon?: (group: string, assault?: boolean) => NonNullable<Act['reckoned']> | undefined;
  // Whether the company would be asked before such a fight, by fewer fights than its words take (DangerSense.asks).
  asks?: (group: string, coming?: boolean) => boolean;
  // A band known to be where a way goes, that the company reckons could end it (WayPast): by name where seen there.
  past?: (place: string) => { band: string; who?: string } | undefined;
  // How a check looks to the one who would make it, the odds its row says (ChoiceWording.chance), for a choice whose
  // failure could come to a fight (ChoiceFight.risky).
  odds?: (action: Operator) => Odds | undefined;
  // What an authored act that can hurt the company is done to (see ChoiceGrouping.hurts).
  struck?: Set<string>;
  // What someone of the company has on or in hand, by the item's id: sold, it is asked about first.
  worn?: Set<string>;
  // Who of the company holds a thing, by its id: a weapon for sale is weighed as they would wield it (PurchaseCompare).
  holder?: (item: string) => Creature | undefined;
  // And one of the company by their id in the world: what their calling may wear.
  member?: (id: string) => Creature | undefined;
  // Whether an act would teach the company something it could foresee (Knowing.teaches: the knowledge boundary's
  // door, OR-527): what it would know after it that it does not now.
  // And whether a telling would move whoever hears it to act (Knowing.sways: CL-31).
  teaches?: (action: Operator) => boolean; sways?: (action: Operator) => boolean;
  // Who of the company waits on this act as an answer to what they asked of it, away from where they asked it
  // (Processes.asked): it is said to them (OR-12933).
  waits?: (action: Operator) => string | undefined;
  // How the company knows enough to put a topic, in a few words (TopicGrounds, OR-1680).
  ground?: (action: Operator) => string | undefined;
  // Grouped for a list of the rows alone (ScreenModel.rows, OR-9570): what a row says beside its words (its time but
  // where its words say it, what it teaches, its grounds, its lesson) is not worked out.
  rows?: true;
}
