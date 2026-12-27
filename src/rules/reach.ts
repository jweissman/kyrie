import type { Target } from 'kyr-lang';
import type { Fighter } from '../model';
import { Targeting } from './targeting';

// Whom each kind of target comes to for one actor as the fight stands (Targeting.candidates), each worked out once for
// whoever asks of ability after ability (FightOptions).
export class Reach {
  private readonly known = new Map<Target, Fighter[]>();
  readonly divided: boolean;
  constructor(readonly actor: Fighter, readonly fighters: Fighter[]) {
    this.divided = fighters.some(f => Targeting.ethereal(f) || Targeting.confined(f));
  }
  of(target: Target): Fighter[] {
    let whom = this.known.get(target);
    if (!whom) { this.known.set(target, whom = Targeting.candidates(target, this.actor, this.fighters)); }
    return whom;
  }
}
