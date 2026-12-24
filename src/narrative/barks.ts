import type { CombatEvent, Fighter } from '../model';
import { Voice } from './voice';
import { VoiceContext } from './voice-context';
import { Editor } from './editor';
import { SecondPerson } from 'kyr-lang';

type BarkFighter = Pick<Fighter, 'id' | 'name'> & Partial<Pick<Fighter, 'team' | 'classId' | 'maxHp' | 'equipment'>>;

// What a fighter says or does at a turning point of a fight: a blow that tells, a kill, a fall, a flight (Orsino's
// barks, and Kyr's own, in data/voice/combat.json). Said seldom: at most one an exchange, only at a turning point, now
// and then rather than every time, and never the same line twice in one fight. A companion speaks in their manner; a
// foe as what it is (a cultist, a bandit, a beast).
export class Barks {
  static readonly roles = ['novice', 'acolyte', 'cultist', 'gravedigger', 'bandit', 'tombrobber', 'necromancer'];
  // How often a turning point is remarked on, in hundredths: a fall always, a kill or a telling blow often, a miss
  // seldom.
  static readonly chance: Record<string, number> = { fall: 100, kill: 55, crit: 45, flee: 60, engage: 40, miss: 12,
    hurt: 70 };
  // How many of the lines said last, in the fights before this one, are not said again in it.
  static readonly interval = 12;
  private readonly used: Set<string>;
  // said: the words each fighter is spoken of in, where known; else they ("swears under their breath" of a dwarf
  // woman: round 9, P). before: the lines said in the fights before this one, oldest first (see Barks.before).
  // bout: a fight in which no one is killed (Morale.yielded): one who falls in it falls, and is no kill (OR-10021:
  // "Gytha stands over what is left a moment" of a rat beaten in a bout).
  private readonly bout: boolean;
  // The one who plays, told of as "you".
  private readonly you?: string;
  constructor(private readonly fighters: readonly BarkFighter[], private readonly seed: string,
    private readonly said?: ReadonlyMap<string, string>, at: { before?: readonly string[]; bout?: boolean;
      you?: string } = {}) {
    this.you = at.you;
    this.used = Editor.recency([...at.before ?? []]);
    this.bout = !!at.bout;
  }
  // Of what the campaign has told (CampaignEvent.voiced, in order), the barks said last: within the interval.
  static before(told: readonly { id: string; kind: string }[]): string[] {
    return told.filter(v => v.kind === 'bark').map(v => v.id).slice(-Barks.interval);
  }
  // The bark for one exchange, if it has a turning point worth one.
  of(events: CombatEvent[], n: number): string | undefined { return this.line(events, n)?.text; }
  // The bark for one exchange, with which line it is and who says it.
  line(events: CombatEvent[], n: number): { id: string; actor: string; text: string } | undefined {
    const moment = this.moment(events);
    if (!moment) { return undefined; }
    const [kind, who, slain] = moment, fighter = this.fighters.find(f => f.id === who);
    if (!fighter || this.roll(`${n}:${kind}:${who}`) >= (Barks.chance[kind] ?? 0)) { return undefined; }
    // The telling already says who falls and who runs: of those, only what someone says is added.
    // A kill knows what was killed (a person, a beast), for lines that are for one and not the other: a compassionate
    // fighter looks away from a man dead, not from a rat (the first blind playtest, BP-02).
    const dead = slain && this.fighters.find(f => f.id === slain), context = this.context(fighter);
    if (dead) { context.slain = this.context(dead).kind!; }
    const fit = Voice.fitting(kind, context).filter(l => !['fall', 'flee'].includes(kind) || l.speech);
    const line = Editor.choose(fit, `${this.seed}:${n}:${kind}`, this.used);
    if (!line || this.used.has(line.id)) { return undefined; }
    Editor.said(this.used, line.id);
    // One fighter is one, whatever the pronoun said of them: "'Oh, well struck,' say Haze" (the laboratory).
    if (fighter.id === this.you) { return { id: line.id, actor: fighter.id, text: Barks.yours(line.text) }; }
    return { id: line.id, actor: fighter.id, text: Voice.render(line.text, {
      actor: fighter.name.replace(/^an? /, 'the '), pronoun: this.said?.get(fighter.id) ?? 'they', many: false }) };
  }
  // A line of the one who plays: "You wince, and still look round"; and "you say", where anyone else "says Wenna".
  private static yours(text: string): string {
    const said = text.replace(/\[(\w+)\|\w+\] \{actor\}/g, `${SecondPerson.mark} $1`).replace(/\[(\w+)\|\w+\]/g, '$1');
    return SecondPerson.worded(said.replace(/\{actor\}/gi, SecondPerson.mark).replace(/\{their\}/g, SecondPerson.their),
      true);
  }
  // The turning point of an exchange: someone falling, a kill, a blow that tells, a flight, a miss.
  private moment(events: CombatEvent[]): [string, string, string?] | undefined {
    const death = events.find(e => e.type === 'death');
    const attack = events.find(e => e.type === 'attack');
    if (death && death.type === 'death') {
      const killer = attack && attack.type === 'attack' && attack.target === death.actor ? attack.actor : undefined;
      return killer && !this.bout && this.team(killer) === 'fighters' ? ['kill', killer, death.actor] : ['fall', death.actor];
    }
    const flee = events.find(e => e.type === 'flee' && e.success);
    if (flee && flee.type === 'flee') { return ['flee', flee.actor]; }
    const hurt = this.wounded(events);
    if (hurt) { return ['hurt', hurt]; }
    if (attack && attack.type === 'attack') { return attack.critical ? ['crit', attack.actor] : attack.success ? undefined : ['miss', attack.actor]; }
    return undefined;
  }
  // Whom a blow took past half their strength, or past a quarter, and left standing: the lines for it had been written
  // and never said, and a company could be worn down with nothing said of it (the adventure branch's R82).
  private wounded(events: CombatEvent[]): string | undefined {
    for (const e of events) {
      if (e.type !== 'damage' || !e.amount || !e.hp) { continue; }
      const max = this.fighters.find(f => f.id === e.target)?.maxHp ?? 0, was = e.hp + e.amount;
      if (max && [0.5, 0.25].some(part => was > max * part && e.hp <= max * part)) { return e.target; }
    }
    return undefined;
  }
  private team(id: string): string | undefined { return this.fighters.find(f => f.id === id)?.team; }
  // Who a fighter is, as the barks know them: their side, their manner, and for a foe, what it is.
  private context(f: BarkFighter): Record<string, string> {
    const side = f.team === 'fighters' ? 'company' : 'foe';
    const role = Barks.roles.find(r => f.name.toLowerCase().includes(r) || f.classId === r);
    const kind = f.equipment?.body ? f.equipment.body.kind ?? 'creature' : 'person';
    return { side, kind, manner: VoiceContext.manners[this.hash(f.id) % VoiceContext.manners.length]!,
      ...role ? { role } : {} };
  }
  private roll(key: string): number { return this.hash(`${this.seed}:${key}`) % 100; }
  private hash(key: string): number {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 16777619); }
    return h >>> 0;
  }
}
