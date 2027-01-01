// Who stands in the dive, as the page is told of them: what they are drawn as (Callings, HallFoes), how much life they
// have, whether they stand in the front, whom they stand before, and what they bear (Virtues).
export interface Stands { id: string; name: string; of: string; ours: boolean; hp: number; most: number; front: boolean;
  before?: string; bears: readonly string[] }
// What one turn did to somebody: what it took from them or gave them back, and whether they are down for it.
export interface Came { id: string; lost?: number; mended?: number; missed?: true; falls?: true }
// One turn of a fight: whose, at whom, how, what came of it, and how everybody stands after it. meant: whom a blow was
// meant for, where another stood before them and took it.
export interface Turn { by: string; at?: string; meant?: string; how: 'strikes' | 'casts' | 'guards'; came: readonly Came[];
  says: string; stands: readonly Stands[] }
// What is asked of whoever plays: in a fight, where one of the four could fall; and of a thing that is found. At most
// four answers.
export interface Row { id: string; label: string; aside: string }
export interface Asked { of: 'danger' | 'find'; title: string; says: readonly string[]; rows: readonly Row[];
  // How they stand as it is asked, where that is not how the last turn left them: their wounds have been bound since.
  stands?: readonly Stands[] }
// How a dive ended, as it was lived: a line for each of the four, and whether any came to the stair.
export interface Ended { down: boolean; title: string; says: readonly string[] }
// What the worker tells, a piece at a time and in order: a room come to and who is in it; a turn; a question; the end.
export type Said = { room: { n: number; name: string; says: string; stands: readonly Stands[] } } | { turn: Turn }
  | { asked: Asked } | { ended: Ended } | { ready: true };
// And what it is told: that a dive begins, from its key; and what was answered.
export type Told = { key: string } | { takes: string };
