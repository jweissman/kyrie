import type { Arena } from './arena-types';
import type { HallStage } from './hall/hall-stage';

// A run that is played where an arena is, on the arenas' own stage (DR-730). escapes: whether it had a use of its own
// for the key that leaves. ends: it is over and off the page; what it came to, in a line.
export interface Run { escapes(): boolean; ends(): string }
// What is told to one as it begins: the arena, the way that was come in by and that leads out again, how many points of
// the page there are to a square, how it is left, and what whoever goes down is, by the name of their class.
export interface Asked { arena: Arena; way: string; near: number; of: string; leaves(): void }
// Whoever begins them, and in which arena, by which way of it one comes down. warms: whatever it needs is got ready
// for one of a class, while nobody waits for it.
export interface Runs { readonly within: string; readonly by: string; warms(arena: Arena, of: string): void;
  begins(stage: HallStage, asked: Asked): Promise<Run> }
