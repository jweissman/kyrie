import { CompanyOrders } from './company-orders';
import type { Battle } from './battle';
import { BattleAbilities } from './battle-abilities';
import { CompanyTactics } from './company-tactics';
import type { Command, CompanyOrder } from './model';
import { ReadyClock } from './ready-clock';
import { PressOn } from './press-on';

// A live company with independent hands. An order commits this turn and remains in force until the next order.
export class CompanyFight {
  readonly tactics: CompanyTactics;
  readonly watch: PressOn;
  private opened = false;
  private asking = false;
  private kept = false;
  halted?: string;
  order: CompanyOrder = 'strike';
  private constructor(private readonly battle: Battle, private readonly rights: ReadonlySet<string>) {
    this.tactics = new CompanyTactics(new BattleAbilities(battle.repertoire));
    this.watch = PressOn.from(battle.view, battle.events);
  }
  static join(battle: Battle, rights: ReadonlySet<string>): Battle {
    if (battle.view.combatants.filter(f => f.team === 'fighters').length > 1) {
      battle.company = new CompanyFight(battle, rights);
    }
    return battle;
  }
  // The active hand starts at the recorded choice to engage, so an older chooser sees every fighter's usual moves.
  static async play(b: Battle, control: (battle: Battle) => Promise<Command>, kept = false): Promise<Command> {
    if (b.activeTime && b.rights && !b.company) { this.join(b, b.rights); }
    if (b.company) { return b.company.advance(control, kept); }
    const command = await control(b);
    if (kept && b.rights && CompanyOrders.read(command)) {
      const prior = this.join(b, b.rights).company;
      if (prior) { return prior.advance(() => Promise.resolve(command), true); }
    }
    if (!b.legalCommands().some(c => c.actor === command.actor && c.ability === command.ability
      && c.target === command.target)) { throw new Error('Illegal combat command'); }
    b.step(command);
    return command;
  }
  // A fight fought to its end, whoever asked for it (a command of the campaign's, a rehearsal): one who plays is asked
  // at each turn of theirs, and everyone else does as they would. given: what was chosen, in order, for the transcript.
  static async through(b: Battle, control: (battle: Battle) => Promise<Command>, kept = false, given: Command[] = []) {
    while (!b.view.outcome) {
      if (b.playerControls(b.acting)) { given.push(await this.play(b, control, kept)); } else { b.step(b.chosen()); }
    }
  }
  get direct(): boolean {
    const { actor, combatants } = this.battle.view;
    // A dominated foe obeys the directing spell for as long as control holds (Battle.playerControls).
    return this.rights.has(actor) || combatants.some(f => f.id === actor && f.team !== 'fighters');
  }
  // The order whoever acts now would fight by, left to it: a hireling's the one given; of one's own turn left to be
  // fought, to strike, so that a fight fought on by a company told to hold is fought, and no turn after turn of guard.
  get standing(): CompanyOrder { return this.direct ? 'strike' : this.order; }
  hand(legal: readonly Command[]): readonly Command[] {
    if (!this.asking) { return legal; }
    const own = this.direct || this.kept ? legal : legal.filter(c => c.ability === 'flee');
    const words = CompanyOrders.words(this.standing).map(a => this.word(a.id));
    return [...words, ...own];
  }
  private word(ability: string): Command { return { actor: this.battle.acting, ability, target: this.battle.acting }; }
  using(order?: CompanyOrder): CompanyTactics | undefined { return order || !this.direct ? this.tactics : undefined; }
  get automatic(): Command | undefined {
    return this.asking && !this.direct ? this.word(`company_${this.order}`) : undefined;
  }
  async advance(controller: (battle: Battle) => Promise<Command>, kept = false): Promise<Command> {
    const b = this.battle;
    this.kept = kept;
    this.halted = this.direct || kept ? undefined : this.watch.halt(b);
    this.asking = kept || this.direct || !this.opened || !!this.halted;
    let command: Command;
    try {
      command = this.asking ? await controller(b) : b.chosen(this.order);
      if (!b.legalCommands().some(c => c.actor === command.actor && c.ability === command.ability
        && c.target === command.target)) { throw new Error('Illegal combat command'); }
    } finally { this.asking = false; this.halted = undefined; this.kept = false; }
    this.opened ||= command.ability !== ReadyClock.engage.id;
    const order = CompanyOrders.read(command);
    if (order) { this.order = order; }
    b.step(order ? b.chosen(order) : command);
    return command;
  }
}
