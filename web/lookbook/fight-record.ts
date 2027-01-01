import type { Frame } from '../../src/creation/protocol';
import type { CombatScreen } from '../../src/presentation/screen-types';

// A fight that goes on by itself, as the engine played it (OR-14114; scripts/fight-goes-on.ts): what the page is
// drawn with at each blow, and where it stops, each answer with the fight as it went on from it.
// combat: of its exchanges, those new to this blow alone. slow: it is a moment.
export interface Blow { combat: CombatScreen; slow?: true }
// What an answer does, and what becomes of whoever could fall: how often they do, over the same dice for each.
export interface Answer { id: string; label: string; note: string; falls: number; on: Stretch }
export interface Asked { who: string; said: string; answers: Answer[] }
export interface Stretch { blows: Blow[]; asked?: Asked }
export interface FightRecord { id: string; title: string; opening: string; frame: Frame; on: Stretch }
