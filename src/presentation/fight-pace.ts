import { ChoiceList, type Choice, type Section } from './choice-list';
import type { Spared } from './spared-reading';
import type { CombatScreen } from './screen-types';
import { FightThreshold } from './fight-threshold';

export class FightPace {
  static readonly hold = 'hold_time';
  static interrupt(rows: Choice[]): Section[] {
    const cast = rows.find(r => r.id === 'ability:celerity')!, pass = rows.find(r => r.id === 'ability:wait')!;
    return [{ id: 'answer', title: 'Before the blow lands', tone: 'spell', glyph: '✦', choices: [
      { ...cast, label: 'Cast Celerity', note: 'Act before the blow. Lose your next turn.',
        about: 'Spend a spell slot to act once now. You will be dazed through your next turn.' },
      { ...pass, label: 'Let the blow land', note: 'Keep the spell ready.', about: 'Face the attack as it stands.' }
    ] }];
  }
  static held(): Section[] {
    return [{ id: 'clock', title: '', tone: 'ability', glyph: 'Ⅱ',
      choices: [{ id: this.hold, command: this.hold, label: 'Pause combat', tone: 'ability' }] }];
  }
  // The fight's pace, as acts like any other (CN-04, CN-06: they had been the page's own buttons): the one whose turn
  // it is left to fight it by the company's own tactics, and the fight fought on, each turn so, until something changes
  // (on). Their commands are the fight's own (fight:auto, fight:through).
  static of(c: CombatScreen): Section[] {
    if (c.company && !c.company.direct) { return []; }
    const choices: Choice[] = [{ id: 'fight:auto', label: this.turn(c.actorName, !!c.you && c.you === c.actor), tone: 'ability',
      command: 'fight:auto', note: this.again(c, 'by your own tactics') },
    ...this.on(c, !!c.time || FightThreshold.acted(c)).map(o => ({ ...o, note: this.again(c, o.note!) }))];
    return [{ id: 'pace', title: 'The fight\'s pace', tone: 'ability', glyph: '⚔', choices }];
  }
  // What the fight's pace and the company's orders come to, said on the row: a player had pressed "Engage in active
  // time" for being lit, seen nothing move, and had "Company, strike" spend a blow of their own they had not chosen
  // (impatient-presser-v3-7, P48 to P51; OR-11889). An order given as a companion's turn comes is fought until the
  // player's own, and spends none of theirs: "you too" was said of it, and one companion struck in one fight and three
  // in the next before "Your turn" (impatient-presser-v3-11, P13, P63, P91; OR-12259).
  static plain(id: string, { company, spared }: Pick<CombatScreen, 'company' | 'spared'>): string {
    const till = company && !company.direct, kept = spared && !till && id === 'company_strike' ? ` · ${this.kept(spared)}` : '';
    return (({ engage_time: 'turns come by speed; time waits for your order',
      company_strike: till ? 'each strikes as they judge best, until it is your turn'
        : 'you too, this turn: each strikes as they judge best',
      company_hold: `${till ? 'no one strikes until it is your turn' : 'you too, this turn: no one strikes'}; `
        + 'each covers the threatened, tends the hurt or stands on guard' } as Record<string, string>)[id] ?? '') + kept;
  }
  // What an order keeps back of the player's, and how the fight would go without it, where that is clearly graver than
  // the outlook said (SparedReading): "your spells kept · could be lost", the last drawn beside the row (RowDepth).
  private static kept({ danger, kept }: Spared): string { return `your ${kept} kept · ${ChoiceList.chances[danger]}`; }
  // A company told to hold strikes again where the fight is fought on (CompanyFight.standing), and the row says so.
  private static again(c: CombatScreen, note: string): string {
    return c.company?.order === 'hold' ? `the company strikes again · ${note}` : note;
  }
  // The turn left to the one it is, as the page and the runner say it.
  static turn(name: string, yours: boolean): string { return yours ? 'Fight this turn' : `Let ${name} fight this turn`; }
  // The fight fought on, offered once the company has made its opening choice (opened): OR-10893, the owner's B03 of 21
  // December ("after a meaningful opening decision, commit to letting a fight play out"), and both blind runs of 28
  // December (sixteen turns a press each at Morrow, twelve at a bear). It had been offered only of a fight as good as
  // won (REV-16), since pressed on from the first round it took a cleric of ten hit points to her death (CL-59); it
  // stops now before any blow that could bring one of the company down, and at whatever else is new (PressOn, OR-830).
  // As good as won, it is said so. One rule for the page and the runner. How far each goes is in its own words, for the
  // note is read only of the row lit: "Fight on" had been pressed for a round and run the whole fight (returner-v3-3,
  // P174: "nor how it differs from 'Press on to the end'"; OR-12267).
  static readonly until = 'Fight on until something changes';
  static on(c: Record<'foes' | 'allies', readonly { hp: number; maxHp: number }[]> & { spared?: Spared | undefined },
    opened: boolean): Choice[] {
    const won = this.decided(c);
    return won || opened ? [{ id: 'fight:through', label: won ? 'Press on to the end' : this.until, tone: 'ability',
      command: 'fight:through', note: c.spared ? this.kept(c.spared)
        : won ? 'as good as won' : 'everyone by their own tactics, you too' }] : [];
  }
  // As good as won: every foe standing at half or less, every one of the company at more than half.
  static decided(c: Record<'foes' | 'allies', readonly { hp: number; maxHp: number }[]>): boolean {
    const standing = c.foes.filter(f => f.hp > 0);
    return standing.length > 0 && standing.every(f => f.hp <= f.maxHp / 2) && c.allies.every(f => f.hp > f.maxHp / 2);
  }
}
