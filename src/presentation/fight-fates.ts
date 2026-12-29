import type { BattleState, CombatEvent } from '../model';
import { SecondPerson } from 'kyr-lang';
import { Words } from './words';
import { Narration } from './narration';
import { LineMoments } from './line-moments';
import { FightEnd } from '../fight-end';
import type { Exchange, ExchangeLine } from './narrator';
import type { ActionFeedback } from './action-feedback';

// What became of each of the company in a fight it ran from (OR-11200; impatient-presser-v3-5, P142-P150: the wood
// golem felled Laucian and Tam fled, and "You get away. You are clear of the fight." was all that any page said of
// either). The company goes whole, whoever can stand carrying whoever cannot; one who follows it and does not come is
// said to be left behind, and where (ActConsequences.behind). Read from how each stands, never from the fight's words.
// Each: the company, the one who plays first and called "you"; lay: already down as the fight began.
export interface Fated { name: string; down: boolean; lay?: true }
interface Company { party: readonly { id: string; name: string; hp: number }[] }
export class FightFates {
  // How a fight ended, and who in the company fell in it: of several in one command, the last (OR-8701: a first fight
  // won had said so of a command whose next was lost).
  // state: its fighters, as they were called in it.
  static ended(events: readonly CombatEvent[], before: Company, after: Company, state: BattleState):
    string | undefined {
    const ended = events.findLast(e => e.type === 'end');
    if (ended?.type !== 'end') { return undefined; }
    const down = this.downed(events, before, after).downed;
    const said = this.told(events, before, after).fates?.told ?? (down ? Narration.downed(down) : '');
    return `${ended.outcome === 'fighters' ? FightEnd.won(FightEnd.over(ended, state)) : ended.outcome === 'escaped' ? ended.fled?.team === 'goblins'
      ? 'Your opponent flees, and the ground is yours.' : 'You are clear of the fight.'
      : ended.outcome === 'goblins' ? ended.reason === 'yielded' ? 'You are beaten, and yield.' : 'The fight is lost.'
        : 'The fight ends with neither side the better.'}${said ? ` ${said}` : ''}`;
  }
  // Who in the company a fight left down, by name.
  static downed(events: readonly CombatEvent[], before: Company, after: Company): { downed?: string[] } {
    if (!events.some(e => e.type === 'end')) { return {}; }
    const fallen = after.party.filter(p => p.hp === 0 && before.party.some(b => b.id === p.id && b.hp > 0));
    return fallen.length ? { downed: fallen.map(p => LineMoments.fell(after, p)) } : {};
  }
  static told(events: readonly CombatEvent[], before: Company, after: Company):
    { fates?: { told?: string; after?: string } } {
    const lay = new Set(before.party.filter(p => p.hp <= 0).map(p => p.id));
    const fates = this.left(events, this.led(after.party, after.party[0]?.id, lay));
    return Object.keys(fates).length ? { fates } : {};
  }
  // On the fight's own page, and in the telling of one that had none: everyone in it, by name. One who fights alone is
  // told by their getting away.
  static fled(each: readonly Fated[]): string | undefined {
    const { up, down } = this.apart(each);
    if (each.length < 2 || !up.length) { return undefined; }
    if (down.length && !up.includes('you')) { return this.carried(each); }
    const feet = `${Words.upper(Words.listed(up))} are ${down.length || up.length < 2 ? '' : up.length > 2 ? 'all ' : 'both '}on your feet`;
    return down.length ? `${feet}, and carry ${Words.listed(down)}, who ${this.are(down)} down.` : `${feet}.`;
  }
  // On the first page after: whoever is down and who carries them, and no one else.
  static carried(each: readonly Fated[]): string | undefined {
    const { up, down } = this.apart(each);
    if (!up.length || !down.length) { return undefined; }
    const [all, who] = [Words.listed(up), Words.listed(down)], carry = up.length > 1 || up[0] === 'you' ? 'carry' : 'carries';
    if (!down.includes('you')) { return `${Words.upper(all)} ${carry} ${who}, who ${this.are(down)} down.`; }
    return `${Words.upper(who)} are down, and ${all} ${carry} you${down.length > 2 ? ' all' : down.length > 1 ? ' both' : ''}.`;
  }
  // What a command's last fight left to be told of the company: as it is told with its end (told), and on the first
  // page after (after), where a fight won or lost leaves someone down too, and the company stands where it fought: who
  // fell in it, for "Alma Wade is down." had been told as new after each of three fights she lay through (OR-12914).
  static left(events: readonly CombatEvent[], each: readonly Fated[]): { told?: string; after?: string } {
    if (!events.some(e => e.type === 'end')) { return {}; }
    const ran = this.ran(events), { up } = this.apart(each), told = ran ? this.fled(each) : undefined;
    const fell = this.apart(each.filter(f => !f.lay)).down;
    const after = ran ? this.carried(each) : up.length && fell.length ? Narration.downed(fell) : undefined;
    return { ...told ? { told } : {}, ...after ? { after } : {} };
  }
  // The act's telling where it is how a fight ended, each line the fight's, with who it left down and what became of
  // each; of several fights, the last's (bout), said once with its own end (OR-8701).
  static concluded(telling: readonly ExchangeLine[], { ended, downed, fates, bout }: ActionFeedback): ExchangeLine[] {
    return ended ? telling.map(l => ({ ...l, kind: 'fight', concluded: true, ...downed ? { down: downed } : {},
      ...fates?.told ? { fates: fates.told } : {}, ...bout === undefined ? {} : { bout } })) : [];
  }
  // An exchange whose fight had a page of its own, as the place's page tells it: its blows and its end left to that
  // page (held), and whoever is down named here, for their fall was told there and no page after spoke of them.
  static held(exchange: Exchange): Exchange {
    return { ...exchange, held: true, ...exchange.down
      ? { lines: [...exchange.lines.filter(l => !l.down?.length), { kind: 'event', text: exchange.down }] } : {} };
  }
  // Whether the fight that ended last was one the company ran from: by its end, as it is recorded.
  static ran(events: readonly CombatEvent[]): boolean {
    const end = events.findLast(e => e.type === 'end');
    return end?.type === 'end' && end.outcome === 'escaped' && end.fled?.team !== 'goblins';
  }
  // The company as the fight left it (whoever was called into it is not of it, and goes back whence it came).
  static of(state: BattleState): Fated[] {
    const ours = state.combatants.filter(f => f.team === 'fighters' && !f.summoner);
    return this.led(ours, state.you);
  }
  static led(ours: readonly { id: string; name: string; hp: number }[], you?: string,
    lay?: ReadonlySet<string>): Fated[] {
    return [...ours].sort((a, b) => Number(b.id === you) - Number(a.id === you))
      .map(f => ({ name: SecondPerson.who(SecondPerson.called(f.name, f.id === you)), down: f.hp <= 0,
        ...lay?.has(f.id) ? { lay: true as const } : {} }));
  }
  private static are(names: readonly string[]): string { return names.length > 1 || names[0] === 'you' ? 'are' : 'is'; }
  private static apart(each: readonly Fated[]): { up: string[]; down: string[] } {
    return { up: each.filter(f => !f.down).map(f => f.name), down: each.filter(f => f.down).map(f => f.name) };
  }
}
