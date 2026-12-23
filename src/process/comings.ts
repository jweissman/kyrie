import { type Module, type Predicate, EntityIndex } from 'kyr-lang';
import { FictionalTime } from '../campaign/fictional-time';
import { ProcessMemo } from './process-memo';
import { ProcessNeeds } from './process-needs';
import type { ProcessSource } from './process-view';

// Someone who will come in somewhere at the next first light, and where they wait until then.
export interface Coming { readonly who: string; readonly from: string }

// Who comes in at the next first light (OR-10570): the bands that wait beyond a deep level, and come into the rooms the
// company emptied. Read of the rules that move them, as each is written: one that puts someone who is not the company
// somewhere at the last watch before light, and asks nothing else now but the day and that the company be elsewhere.
// Truth, never knowledge: whether the company has reason to think so is the player's to say.
export class Comings {
  static due(at: Pick<ProcessSource, 'module' | 'world' | 'playerActor'>): readonly Coming[] {
    const { module, world, playerActor: party = 'party' } = at, moves = this.moves(module, party);
    return !moves.length ? [] : ProcessMemo.once(at, 'comings', () => moves.flatMap(({ who, asks }) => {
      const from = world.one('at', who);
      return from && world.test(asks) ? [{ who, from }] : [];
    }));
  }
  // Whether a bed taken now is slept in until the next first light: one taken in the morning is eight hours, and up
  // again before dark (the clock's untilMorning).
  static slept({ elapsed }: { elapsed: number }): boolean {
    return FictionalTime.untilHour(elapsed, { hour: FictionalTime.night.lifts }) <= FictionalTime.untilMorning(elapsed);
  }
  // Each rule that moves someone in at first light, with what it asks besides the hour, the day and where the company
  // is.
  private static moves(module: Module, party: string): { who: string; asks: Predicate }[] {
    return ProcessMemo.of(module, `comings|${party}`, () => (module.rules ?? []).flatMap(rule => {
      const parts = ProcessNeeds.conjuncts(rule.when);
      if (!parts.some(p => this.dawn(p))) { return []; }
      // Asked together, for what one part finds (the room the band before it fell in) another reads.
      const asked = parts.filter(p => !this.hour(p) && !this.elsewhere(p, party));
      if (!asked.length) { return []; }
      const asks = asked.reduce((left, right) => ({ kind: 'and', left, right }));
      const byId = EntityIndex.of(module.entities).byId;
      return rule.effects.flatMap(c => c.kind === 'assert' && c.call.name === 'at' ? [c.call.args[0]!] : [])
        .filter(who => who !== party && byId.has(who)).map(who => ({ who, asks }));
    }));
  }
  private static dawn(p: Predicate): boolean {
    return p.kind === 'compare' && ProcessNeeds.reads(p).some(c => c.name === 'untilLight');
  }
  private static hour(p: Predicate): boolean { return ProcessNeeds.reads(p).some(c => c.args[0] === 'clock'); }
  private static elsewhere(p: Predicate, party: string): boolean {
    return p.kind === 'not' && ProcessNeeds.reads(p).some(c => c.name === 'at' && c.args[0] === party);
  }
}
