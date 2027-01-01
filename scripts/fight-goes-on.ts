import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import type { EngineHost } from '../web/engine/engine-host';
import { EngineRehearsal } from '../web/engine/engine-rehearsal';
import { FightFrame } from '../web/engine/fight-frame';
import type { Answer, Asked, Blow, FightRecord, Stretch } from '../web/lookbook/fight-record';
import type { Battle } from '../src/battle';
import { CompanyCommand } from '../src/campaign/company-command';
import type { Command, Fighter } from '../src/model';
import type { CombatScreen } from '../src/presentation/screen-types';
import { Peril } from '../src/peril';
import { Fought } from '../src/presentation/fought';
import { ChoiceList } from '../src/presentation/choice-list';
import { Odds } from '../src/presentation/odds';
import { ReadyClock } from '../src/ready-clock';
import { Expressions } from '../src/rules/expressions';
import { FightAsks } from './fight-asks';
import { FightsAsked } from './fights-asked';
import { NoviceFights, type Setup } from './novice-fights';

// A fight written down as it goes on by itself (OR-14114, DR-684; the owner, 31 December: "The normal condition of
// combat should be forward progression"), for a page of the lookbook to play. The company fights by the game's own
// tactics, in active time (ReadyClock, DR-378), and the fight stops only on a turn of the company's where one of them
// could fall before the next (Peril, a chance of one in ten at the least) and some act changes what becomes of them:
// each act of the hand is tried from that moment over the same dice, and how often they fall is counted. At most three
// answers are offered, which differ in that by a tenth at the least; each is then played on with the fight's own dice.
//   bun scripts/fight-goes-on.ts <save.json>=<band> --id=bats --title="…" [--seeds=12] [--dice=32] --to=<file>
//     [--never]      (never: it does not stop, whatever comes)
interface Play { seed: string; line: Command[] }
interface Tried { command: Command; falls: number }
interface Put extends Tried { who: string; name: string; stops: number }
export class FightGoesOn {
  // How often it may stop: past that the fight goes on to its end, or the record would grow without end.
  static readonly stops = 2;
  static readonly most = 3;
  static readonly apart = 0.1;
  private readonly called: ReadonlyMap<string, string>;
  private constructor(private readonly host: EngineHost, private readonly setup: Setup,
    private readonly how: { dice: number; never: boolean }) {
    this.called = Fought.called(host.played!.campaign);
  }
  static async of(save: string, band: string, how: { dice: number; never: boolean }): Promise<FightGoesOn> {
    const { host, setup } = await FightsAsked.table(save, band);
    return new FightGoesOn(host, setup, how);
  }
  // The fight by one throw of the dice, from its beginning.
  from(seed: string): Stretch { return this.on({ seed, line: [] }, FightGoesOn.stops); }
  // The place's own page, for the fight to be drawn over.
  place(title: string, id: string, on: Stretch): FightRecord {
    const back = this.host.back(), combat = on.blows[0]!.combat;
    const frame = EngineRehearsal.frame({ ...back, combat }, { kind: 'place' });
    // The fight's own page reads the place alone: its question is made anew at each turn (FightGoesOnPage).
    delete frame.combat; delete frame.question;
    frame.chronicle = []; frame.transcript = { ...frame.transcript, steps: [] };
    return { id, title, opening: `You meet ${title[0]!.toLowerCase()}${title.slice(1)}.`, frame, on };
  }
  private battle({ seed, line }: Play): Battle {
    const battle = NoviceFights.battle(this.setup, seed), { campaign } = this.host.played!;
    battle.you = campaign.partyIds[0]; battle.offerTime = true; battle.rights = CompanyCommand.of(campaign);
    for (const c of line) { battle.step(c); }
    return battle;
  }
  private on(play: Play, stops: number, was?: Battle): Stretch {
    const battle = was ?? this.battle(play), blows: Blow[] = [];
    while (!battle.view.outcome) {
      const actor = battle.view.actor;
      // Active time taken up, both sides mean their next blows anew: the turn last told stands as it then is.
      if (battle.offerTime && battle.playerControls(actor)) {
        this.step(battle, play, ReadyClock.engaging(actor));
        if (blows.length) { blows.push({ ...blows.pop()!, combat: this.blow(battle).combat }); }
      }
      const asked = stops && !this.how.never ? this.asked(battle, play, stops) : undefined;
      if (!blows.length) { blows.push(this.blow(battle)); }
      if (asked) { return { blows, asked }; }
      blows.push(...this.next(battle, play, battle.chosen()));
    }
    return { blows };
  }
  private step(battle: Battle, play: Play, command: Command): void { play.line.push(command); battle.step(command); }
  // A turn of the fight, where it has something to show.
  private next(battle: Battle, play: Play, command: Command): Blow[] {
    const from = battle.events.length, before = new Map(battle.view.combatants.map(f => [f.id, f.hp]));
    this.step(battle, play, command);
    const came = battle.events.slice(from);
    const moment = came.some(e => e.type === 'death' || e.type === 'windup' || e.type === 'interrupt'
      || (e.type === 'damage' && e.hp > 0 && e.amount * 3 >= (before.get(e.target) ?? 0) * 2
        && battle.playerControls(e.target)));
    const told = came.some(e => ['action', 'skip', 'end', 'death'].includes(e.type));
    return told || moment ? [this.blow(battle, moment)] : [];
  }
  private blow(battle: Battle, slow = false): Blow {
    const { campaign } = this.host.played!, { party } = this.host.back().screen;
    const combat = battle.view.outcome
      ? FightFrame.ended(battle, battle.events, { campaign, party, called: this.called }) : this.screen(battle);
    return { combat: { ...combat, abilities: [], unavailable: [], log: [] }, ...slow ? { slow } : {} };
  }
  // Each blow with what it alone told (the page keeps the rest).
  static lean(on: Stretch, seen = -1): Stretch {
    let last = seen;
    const blows = on.blows.map(b => {
      const exchanges = b.combat.exchanges.filter(e => e.n > last);
      last = exchanges.at(-1)?.n ?? last;
      return { ...b, combat: { ...b.combat, exchanges } };
    });
    return { blows, ...on.asked ? { asked: { ...on.asked,
      answers: on.asked.answers.map(a => ({ ...a, on: this.lean(a.on, last) })) } } : {} };
  }
  // The one of the company likeliest to fall before its next turn, where the chance is worth saying.
  private static threatened(battle: Battle): Fighter | undefined {
    return battle.view.combatants.filter(f => f.team === 'fighters' && f.hp > 0)
      .map(f => ({ f, chance: Peril.chance(battle, f, Peril.aimed(battle, f)) }))
      .filter(x => x.chance >= Peril.worth).sort((a, b) => b.chance - a.chance)[0]?.f as Fighter | undefined;
  }
  private asked(battle: Battle, play: Play, stops: number): Asked | undefined {
    const who = battle.playerControls(battle.view.actor) ? FightGoesOn.threatened(battle) : undefined;
    if (!who) { return undefined; }
    const tried = FightAsks.offered(battle).map(({ command }) => ({ command, falls: this.falls(play, command, who) }))
      .sort((a, b) => a.falls - b.falls), best = tried[0]!;
    console.log(`${play.seed} turn ${play.line.length}, ${who.name} at ${who.hp}:`,
      tried.map(t => `${this.label(battle, t.command, who.id)} ${t.falls.toFixed(2)}`).join('; '));
    // An act at one target alone: at which of two bats is no answer of its own.
    const acts = tried.filter((t, i) => tried.findIndex(o => o.command.ability === t.command.ability) === i);
    const answers = acts.reduce((kept: Tried[], t) => kept.length < FightGoesOn.most
      && (!kept.length || t.falls - kept.at(-1)!.falls >= FightGoesOn.apart) ? [...kept, t] : kept, []);
    if (best.falls > 0.9 || answers.length < 2) { return undefined; }
    const name = this.called.get(who.id) ?? who.name, by = this.screen(battle).foes
      .filter(f => !f.down && f.intent?.endsWith(name));
    return { who: who.id, said: FightGoesOn.danger(name, by.length),
      answers: answers.map(t => this.answer(battle, play, { ...t, who: who.id, name, stops })) };
  }
  // As many as the page shows aimed at them, those who have struck already this round left out.
  private static danger(name: string, n: number): string {
    const many = ['', 'One means', 'Two mean', 'Three mean', 'Four mean', 'Five mean'][n] ?? `${n} mean`;
    return n ? `${many} to strike ${name}, who could fall.` : `${name} could fall.`;
  }
  private screen(battle: Battle): CombatScreen {
    const { campaign } = this.host.played!, { party } = this.host.back().screen;
    return this.host.fights.waits(battle, { campaign, party, called: this.called });
  }
  private answer(battle: Battle, play: Play, { command, falls, who, name, stops }: Put): Answer {
    const line = { seed: play.seed, line: [...play.line] }, on = this.battle(line);
    const [first] = name.split(' '), came = this.next(on, line, command), rest = this.on(line, stops - 1, on);
    return { id: `${command.ability}>${command.target}`, label: this.label(battle, command, who),
      note: falls ? `${first} falls, ${Odds.said(falls)}` : `${first} does not fall`, falls,
      on: { ...rest, blows: [...came, ...rest.blows.slice(1)] } };
  }
  // How often they fall, over so many throws of the dice from here.
  private falls(play: Play, command: Command, who: Fighter): number {
    const { dice } = this.how;
    return Array.from({ length: dice }, (_, d) => {
      const battle = this.battle(play);
      Reflect.set(battle, 'expressions', new Expressions(`${play.seed}:${play.line.length}:${d}`));
      battle.step(command);
      while (!battle.view.outcome) { battle.step(battle.chosen()); }
      return Number((battle.view.combatants.find(f => f.id === who.id)?.hp ?? 0) <= 0);
    }).reduce((a, b) => a + b, 0) / dice;
  }
  // An act as the hand's own row has it, and at whom, but where that is the one who
  // could fall, whom the question has named.
  private label(battle: Battle, { ability, target }: Command, who: string): string {
    const combat = this.screen(battle), rows = ChoiceList.combat(combat).flatMap(s => s.choices);
    const act = rows.find(r => r.children?.some(c => c.command?.startsWith(`${ability}>`)))
      ?? rows.find(r => r.command?.startsWith(`${ability}>`));
    const at = act?.children?.length
      ? combat.abilities.find(a => a.id === ability)?.targets.find(t => t.id === target) : undefined;
    return [act?.label.replace(/ with the .*/, '') ?? ability, ...at && at.id !== who ? [at.name] : []].join(': ');
  }
  // How the fight ends for one of them, over every answer there is: on their feet, fallen, or the one and the other.
  private static ends(on: Stretch, who: string): Set<boolean> {
    if (on.asked) { return new Set(on.asked.answers.flatMap(a => [...this.ends(a.on, who)])); }
    return new Set([(on.blows.at(-1)!.combat.allies.find(f => f.id === who)?.hp ?? 0) > 0]);
  }
  static async main(args: string[]): Promise<void> {
    const option = new Map<string, string>(args.filter(a => a.startsWith('--'))
      .map(a => { const [name, value] = a.slice(2).split('='); return [name!, value ?? '']; }));
    const [save, band] = args.find(a => !a.startsWith('--'))!.split('=') as [string, string];
    const fight = await this.of(save, band, { dice: Number(option.get('dice') ?? 32), never: option.has('never') });
    for (let n = 0; n < Number(option.get('seeds') ?? 12); n++) {
      const on = fight.from(`${fight.setup.seed}:${n}`);
      console.log(`${n}: ${on.blows.length} blows, ${on.asked ? `stops: ${on.asked.said}` : 'never stops'}`);
      if (!option.has('never') && (!on.asked || this.ends(on, on.asked.who).size < 2)) { continue; }
      const record = fight.place(option.get('title')!, option.get('id')!, this.lean(on));
      writeFileSync(option.get('to')!, `${JSON.stringify(record)}\n`);
      return;
    }
  }
}
if (import.meta.main) { await FightGoesOn.main(process.argv.slice(2)); }
