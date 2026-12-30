import { Journey } from '../../src/session/journey';
import { DangerSense } from '../../src/presentation/danger-sense';
import type { PlaySession } from '../../src/session/play-session';
import type { CombatEvent, Fighter } from '../../src/model';
import type { Battle } from '../../src/battle';
import { FightTurn } from '../../src/fight-turn';
import { Content } from '../../src/content';
import { QuantityCare } from './care';
import { QuantityStaging } from './staging';

// The careful company of the five expeditions (OR-1860): what a player who reads the page does with what it says of a
// danger, by the same reckoning the page shows (DangerSense, the fight's mark), never by what the world holds unseen.
// The reference seeds had lost a company on every life by lingering where it was told it could die: on s0's fourth
// trip the mouther was said coming along the passage, then stood in the fissure, reckoned more than the company could
// take, and the company went on into the great cave, where it followed, and gathered coins under it (it fell on them
// as they did); on s4's first, the cave spiders were seen waiting in the air shaft and the coins there gathered under
// them; on s7's first, the long passage's dead were heard from the forecourt (a breath let out, feet that drag) and
// walked in on, though the page offered to draw them out and meet them ready.
// - A band here that could end a life and has not let the company be, which came to it where it stood or is coming at
//   it (it says so: "comes at you"), is not stayed beside: the company steps back toward the way out and keeps out of
//   that room on this trip; met so a second time (it followed, or another), it goes home.
// - One that warns the company off (it will not have it there long, or is seen lying in wait) is left at once, by the
//   way on or back, and nothing done there that takes the time it gives (gathering coins under the spiders).
// - One that does neither (a keeper at its post, a band that keeps to itself) is let be, as before: never fought.
// - What is heard in a way is drawn out to be met at the threshold, before the way is gone into.
// - A fight going badly is broken off: anyone down to a third, or anyone down to half while the foes keep more than
//   half their strength and the page no longer says it should be won with no one falling.
// - One of the company fallen, the rest go home.
export type Away = 'back' | 'leave' | 'home' | undefined;
export class QuantityCaution {
  // What the company does about the bands here that could end its life (by the attacks the page offers on them, never
  // fought: beyond): step back (one came, or is coming at it), go home (the second such), leave by any way (one warns
  // it off), or nothing. arrival: the room the company is in and who was there as it came in.
  static away(s: PlaySession, beyond: string[], at: { shunned: Set<string>; met: { n: number };
    arrival: { room: string; bands: Set<string> } }): Away {
    const here = s.campaign.world.one('at', 'party') ?? '';
    const bands = beyond.map(id => this.band(id)).filter(b => !this.holds(s, 'tolerates', b));
    if (at.arrival.room !== here) { at.arrival = { room: here, bands: new Set(bands) }; }
    if (bands.some(b => this.holds(s, 'assails', b) || !at.arrival.bands.has(b))) {
      at.shunned.add(here);
      return ++at.met.n > 1 ? 'home' : 'back';
    }
    if (bands.some(b => this.holds(s, 'warned', b))) { at.shunned.add(here); return 'leave'; }
    return undefined;
  }
  // What a band holds toward the company (it lets it be, comes at it, warns it off), as the page says it.
  private static holds(s: PlaySession, name: string, band: string): boolean {
    return s.campaign.world.test({ kind: 'call', name, args: [band, 'party'] });
  }
  static band(attack: string): string { return /^attack\(([^,)]+)/.exec(attack)?.[1] ?? ''; }
  static mortal(s: PlaySession, group: string): boolean {
    const r = DangerSense.reckon(s.campaign, group);
    return !!r && (r.mortal === true || r.danger === 'grave' || r.danger === 'deadly');
  }
  // The first leg back toward the way out (the stair the company came down), as the page offers it.
  static back(s: PlaySession, ids: string[], out: string): string | undefined {
    const here = s.campaign.world.one('at', 'party') ?? '';
    try {
      const [leg] = Journey.way(s.campaign.world, here, out);
      const id = leg ? `go(${leg[0]},${leg[1]})` : undefined;
      return id && ids.includes(id) ? id : undefined;
    } catch { return undefined; }
  }
  // A way into a room where something is heard (the page offers to draw it out, and wait for it here): what is there
  // drawn out to the threshold first, once, and met ready; any other act as it is.
  // Hurt (anyone below three quarters), what is heard is not drawn out at all, nor gone in on: the trip ends there
  // (OR-1890: on s7's fifth, with Devlin at 5 of 8, the embalmers' mummy drawn out unseen felled both in two rounds).
  static ahead(ids: string[], tried: Set<string>, act: string | undefined, whole = true): string | undefined {
    const to = act?.startsWith('go(') ? /,([^,)]+)\)$/.exec(act)?.[1] : undefined, draw = `draw_out(${to})`;
    if (to && ids.includes(draw) && !whole) { return undefined; }
    return to && ids.includes(draw) && !tried.has(draw) ? draw : act;
  }
  // The rooms whose way in offers to draw out what is heard there, where the page reckons the fight that would bring
  // could end a life (ChoiceFight: "By the sound of it, …"): neither drawn out nor gone into, but gone round, as a way
  // the page calls grave is (OR-2092: a lone mage of four hit points had drawn the forecourt's dead out of the robbers'
  // camp, and died to them on the first expedition; a thief, brought to 2 of 7 by them, had been held at the mouth).
  static dreaded(s: PlaySession, ids: readonly string[]): Set<string> {
    const w = s.campaign.world, rooms = ids.flatMap(id => /^draw_out\(([^,)]+)\)$/.exec(id)?.[1] ?? []);
    return new Set(rooms.filter(room => w.related('drawable').map(r => r.args[0]!).some(g => w.one('at', g) === room
      && w.test({ kind: 'call', name: 'able', args: [g] }) && this.mortal(s, g))));
  }
  // A trap risked carries the company across it into the room beyond (passages.kyr's risk): a crossing into a room
  // whose dwellers could end a life and do not let the company be is gone round, as a way into one is (OR-6803:
  // s0's lone warrior and Lambert, on their fifth expedition, risked the cavern's snare into the pool, whose dwellers
  // Lambert reckoned more than the company could take, and both fell there).
  static crossesInto(s: PlaySession, id: string): boolean {
    const w = s.campaign.world, trap = /^risk\(([^,)]+)/.exec(id)?.[1], here = w.one('at', 'party');
    const way = trap ? w.one('on', trap) : undefined;
    const ends = way ? w.related('connects').find(r => r.args[0] === way)?.args.slice(1) ?? [] : [];
    const to = ends.find(p => p !== here);
    return !!to && w.related('at').some(r => r.args[1] === to && w.test({ kind: 'call', name: 'able', args: [r.args[0]!] })
      && !w.test({ kind: 'call', name: 'tolerates', args: [r.args[0]!, 'party'] }) && this.mortal(s, r.args[0]!));
  }
  // What the page offers to see by where it is dark: a torch or a candle, or a lantern to be filled. On s0's fourth
  // trip the last torch burnt out in the antechamber, and the page's gold was the lantern in the pack; a company that
  // knew of torches alone went on down four rooms in the dark, and fell in the pit of bones (29 December).
  static light(s: PlaySession, ids: readonly string[]): string | undefined {
    return this.dark(s) ? ids.find(id => /^light_(item|lamp)\(/.test(id)) : undefined;
  }
  // Whether it has nothing left to see by: no careful company goes on down so. It goes home.
  static blind(s: PlaySession, ids: readonly string[]): boolean { return this.dark(s) && !this.light(s, ids); }
  private static dark(s: PlaySession): boolean {
    return s.campaign.world.test({ kind: 'call', name: 'benighted', args: ['party'] });
  }
  // Whether a fight is broken off: anyone of the company down to a third; or down to half, the foes still more than
  // half their strength.
  // And a fight the page says the company's blows barely bite (FightTurn, OR-1858), once it is costing the company
  // (anyone below three quarters): the way out it offers beside the blow, taken.
  // (Not by the page's reckoning of the fight as it stands alone, OR-1921: broken off only once it says the fight
  // could be lost, s4's first fight in the adit was fought on through fifteen rounds to Wenna's fall, and s7's dead
  // at the barrow's mouth felled her and ended the life; "you could fall" is said of nearly every fight once hurt.)
  // steady: whether the page's reckoning of the fight as it stands still says the company should win it with no one
  // falling (slight or fair), asked only at half. A player reading the page fights on at half where it says so, and
  // breaks off at a third whatever it says (OR-9060: s4's hound and two rats, reckoned fair and won 60 times in 60
  // fought through, were run from by Old Tolley at ten of twenty one fight in four, and the fifth expedition walked
  // known rooms to its last step).
  static flees(fighters: readonly Pick<Fighter, 'team' | 'hp' | 'maxHp'>[], events?: readonly CombatEvent[],
    steady?: () => boolean): boolean {
    const ours = fighters.filter(f => f.team === 'fighters' && f.hp > 0), foes = fighters.filter(f => f.team !== 'fighters');
    const strength = foes.reduce((t, f) => t + Math.max(0, f.hp), 0), whole = foes.reduce((t, f) => t + f.maxHp, 0);
    return ours.some(f => f.hp < f.maxHp / 3)
      || (ours.some(f => f.hp <= f.maxHp / 2) && strength > whole / 2 && !steady?.())
      || (!!events && ours.some(f => f.hp < f.maxHp * 0.75) && !!FightTurn.grind(events, fighters as Fighter[]));
  }
  // What the page says of a fight as it stands: one the company should win with no one falling.
  static steady(b: Battle): boolean { return ['slight', 'fair'].includes(DangerSense.alone(b).danger); }
  // Hurt below, the company tends itself with what it has before it turns back, as a player reading the page's "Tend
  // the company" does (OR-1890): the cure its cleric has ready, on whoever is worst hurt. The careful company had come
  // home from every fight below at three fifths with Cure Light Wounds unspent (s0's third: Thea at 13 of 22).
  // Without a cure ready, what it carries to bind a hurt with (QuantityStaging.dose, OR-1920: s0's company, without a
  // healer, had come home from the first fight below on three expeditions running).
  static tend(s: PlaySession): string | undefined {
    const worst = QuantityCare.standing(s).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    const member = worst && worst.id.replace(/^(region|origin)__/, '');
    if (!member) { return undefined; }
    const ids = Journey.of(s).choices().map(x => x.command);
    return this.cure(ids, member) ?? QuantityStaging.dose(ids, member);
  }
  // A cure ready for one of the company, among the rows offered (field_spell(caster, spell, target)): a spell that
  // heals, and no other cast on them. Any spell had done, until Light could be cast on a companion: s10's company, its
  // cleric hurt, lit her 1,327 times over and went no further, and the world gate had been stopped at half an hour with
  // nothing read (OR-11683).
  static cure(ids: readonly string[], member: string): string | undefined {
    return ids.find(id => id.startsWith('field_spell(') && id.endsWith(`member_${member})`)
      && this.heals(id.split(/[(,]/)[2]!));
  }
  // The SRD's cures harm the undead by a touch, and its inflicting spells mend them: which of the two a spell is for the
  // living is said by whom its healing is for.
  private static heals(spell: string): boolean {
    return !!Content.abilities.find(a => a.id === spell)?.effects.some(e => e.kind === 'heal' && e.targetTrait !== 'undead');
  }
  // What strength the company has, all told.
  private static strength({ campaign: { readout } }: PlaySession): number {
    return readout.creatures.reduce((n, k) => n + (readout.partyIds.includes(k.id) ? k.state.hp : 0), 0);
  }
  // Tended until no one is below three fifths, or there is nothing more to tend with, or a tending mends nothing:
  // whether it is mended.
  static async mend(s: PlaySession, act: (id?: string) => Promise<unknown>): Promise<boolean> {
    for (let tend = this.tend(s); tend && !QuantityCare.whole(s, 0.6); tend = this.tend(s)) {
      const before = this.strength(s);
      if (!await act(tend) || this.strength(s) <= before) { break; }
    }
    return QuantityCare.whole(s, 0.6);
  }
  // Whoever of the company stands now, by id.
  static standing(s: PlaySession): Set<string> {
    const c = s.campaign;
    return new Set(c.readout.creatures.filter(k => c.readout.partyIds.includes(k.id) && k.state.hp > 0).map(k => k.id));
  }
  // Whether any who stood when the company went down has fallen since.
  static fallen(s: PlaySession, stood: Set<string>): boolean {
    const now = this.standing(s);
    return [...stood].some(id => !now.has(id));
  }
}
