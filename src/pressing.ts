import type { Battle } from './battle';
import { CompanyOrders } from './company-orders';
import type { Command } from './model';
import { SparedUses } from './spared-uses';
import { Tactics } from './tactics';
import { PressOn } from './press-on';
import { ReadyClock } from './ready-clock';

// A client's pressing on through its fights: each fight's rule kept from when it was first pressed on, so that what it
// has said it does not say again when pressed on once more.
export class Pressing {
  private readonly rules = new WeakMap<Battle, PressOn>();
  // The fights left to it whole from their first turn, which are told as one act (next's whole).
  private readonly whole = new WeakSet<Battle>();
  // Why the last turn asked of it was handed back, if it was.
  halted?: string;
  // Whether that was the fight's turn, whose words are the fight's as it stands (FightTurn.grind by its danger).
  turned = false;
  halt(battle: Battle, called?: ReadonlyMap<string, string>): string | undefined {
    const rule = battle.company?.watch ?? this.rules.get(battle) ?? PressOn.from(battle.view, battle.events);
    this.rules.set(battle, rule);
    this.halted = battle.company?.halted ?? rule.halt(battle, called);
    this.turned = !!this.halted && rule.turn;
    return this.halted;
  }
  // This turn of the company's, pressing on: fought for it (turn), or handed back with why. Not pressing on, it is the
  // player's. whole: of a fight left to it from the first, till it is handed back: no page is drawn between its turns.
  next(battle: Battle, pressing: boolean, called?: ReadonlyMap<string, string>):
    { command?: Command; halted?: string; whole?: true } {
    const halted = pressing || battle.company?.halted ? this.halt(battle, called) : undefined;
    this.halted = halted;
    if (!pressing || halted) { this.whole.delete(battle); return halted ? { halted } : {}; }
    if (battle.offerTime) { this.whole.add(battle); }
    return { command: Pressing.turn(battle), ...this.whole.has(battle) ? { whole: true } : {} };
  }
  // A turn of the company's fought for it, by its own tactics, with what costs nothing (SparedUses: a reckoning spends
  // it, as the player may). One left whole from its first is engaged in active time, as the page's first row engages it
  // and as its reckoning played it: said to be no match, and then fought by rounds, an old wolf struck a cleric of
  // eleven dead with the blow it had gathered, in a fight she wins three hundred times in three hundred
  // (OR-13048, OR-13287). There the rest fight by the company's order (CompanyFight), and whoever plays by what they
  // could do themselves, as the reckoning fights them (PlainBlows.fight), never by a word to the company: told only to
  // strike, a warrior of pufopude turned no blow of eels said to be no match for her and her friend, and both fell, in
  // a fight won a thousand times in a thousand.
  static turn(battle: Battle): Command {
    if (battle.offerTime && battle.playerControls(battle.acting)) { return ReadyClock.engaging(battle.acting); }
    return battle.company && !battle.company.direct ? battle.chosen()
      : Tactics.choose(battle.state, SparedUses.by(battle, battle.legalCommands().filter(c => !CompanyOrders.read(c))));
  }
}
